// Reading one memory by id, from the surfaces the host actually exposes.
//
// The shipped host declares `memory.get {id}`: a read-only operation that
// answers one whole `memory.Memory` and rejects an unknown id with a 400 (the
// host calls it "no memory with id"). That operation is the authoritative read,
// so the Destructive Actions delete form asks it first and stops there.
//
// The older path stays as the fallback for a host that does not expose
// `memory.get`: the classification review queue and the pending extraction
// queue are the only listable reads, and the only other id-shaped question the
// cortex API answers is the ask surface. The queues carry the whole record;
// the ask surface carries content only, and the popup says so rather than
// inventing a type, tags or a confidentiality level.
//
// Nothing here writes. A lookup that resolves nothing is a refusal to guess,
// never a reason to delete blind.

import { ApiError } from "@/lib/client";
import type { AskAnswer, AskText } from "@/lib/cortex-types";
import { asMemoryRecord, asMemoryRecords, type MemoryRecord } from "@/lib/memory";
import { resultOf, type ConsoleSchema, type OperationRunner } from "@/lib/manage";

/** The read-by-id operation the popup prefers. */
export const GET_OPERATION = "memory.get";

export interface LookupOffers {
  /** The whole record, read directly by id. */
  get: boolean;
  review: boolean;
  pending: boolean;
}

export interface LookupResult {
  /** The whole record, when `memory.get` or a queue answered. */
  memory?: MemoryRecord;
  /** The content alone, when only the ask surface answered. */
  content?: string;
  /**
   * The host answered the lookup and has no such memory. Distinct from a
   * fallback miss (`reason`) and from a host with no readable surface at all.
   */
  notFound?: boolean;
  /** Why nothing resolved the id; absent when something did. */
  reason?: string;
  /** The surfaces asked, in the order they were tried. */
  asked: string[];
}

export interface LookupDeps {
  run: OperationRunner;
  offer: LookupOffers;
  ask: (q: string, signal?: AbortSignal) => Promise<AskAnswer>;
  signal?: AbortSignal;
}

/** Which reads the host's schema offers. */
export function lookupOffers(schema: ConsoleSchema | null | undefined): LookupOffers {
  const offered = (id: string) =>
    !!schema?.available && schema.operations.some((operation) => operation.id === id);
  return {
    get: offered(GET_OPERATION),
    review: offered("confidentiality.review"),
    pending: offered("memory.pending"),
  };
}

/**
 * Whether a failed read is the host saying "no memory with that id" rather than
 * a store or transport failure. `memory.get` answers an unknown id as a
 * rejected lookup, which the console maps to HTTP 400; a missing id is also
 * 400, but this page never sends one (the form refuses an empty id first).
 */
export function isUnknownMemory(err: unknown): boolean {
  return err instanceof ApiError && err.status === 400;
}

/** Ids are compared case-insensitively after trimming; the host's spelling wins. */
function sameId(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/** The id's row in either queue, review first. */
export function queuedMemory(
  id: string,
  review: readonly MemoryRecord[],
  pending: readonly MemoryRecord[],
): MemoryRecord | null {
  return review.find((row) => sameId(row.id, id)) ?? pending.find((row) => sameId(row.id, id)) ?? null;
}

/** The id's memory in an ask answer, if the answer names it. */
export function askedMemory(id: string, answer: AskAnswer | null | undefined): AskText | null {
  const rows = answer?.memories;
  if (!Array.isArray(rows)) return null;
  return rows.find((row) => typeof row?.id === "string" && sameId(row.id, id)) ?? null;
}

/**
 * Resolve one memory id. `memory.get` is preferred when the host offers it: it
 * returns the whole record whatever queues the memory happens to sit in, and
 * its 400 is the host's own "no such memory" answer, which is reported as such
 * rather than retried against weaker surfaces. Only when that read is not
 * offered — or fails for a reason other than the id — does the lookup fall
 * back to the queues and then the ask surface. A failing surface never blocks
 * the next one, and the refusal names what was asked so the popup can tell the
 * operator why nothing was found.
 */
export async function lookupMemory(id: string, deps: LookupDeps): Promise<LookupResult> {
  const typed = id.trim();
  const asked: string[] = [];
  const failures: string[] = [];

  if (deps.offer.get) {
    asked.push(GET_OPERATION);
    try {
      const answer = await deps.run(GET_OPERATION, { id: typed }, { signal: deps.signal });
      const record = asMemoryRecord(resultOf(answer));
      if (record) return { memory: record, asked };
      failures.push(`${GET_OPERATION}: the host returned no memory record`);
    } catch (err) {
      if (isUnknownMemory(err)) return { notFound: true, asked };
      failures.push(`${GET_OPERATION}: ${err instanceof Error ? err.message : String(err)}`);
    }
    if (deps.signal?.aborted) return { reason: "", asked };
  }

  const readQueue = async (operation: string, offered: boolean): Promise<MemoryRecord[]> => {
    if (!offered) return [];
    asked.push(operation);
    try {
      const answer = await deps.run(operation, {}, { signal: deps.signal });
      return asMemoryRecords(resultOf(answer));
    } catch (err) {
      failures.push(`${operation}: ${err instanceof Error ? err.message : String(err)}`);
      return [];
    }
  };

  const [review, pending] = await Promise.all([
    readQueue("confidentiality.review", deps.offer.review),
    readQueue("memory.pending", deps.offer.pending),
  ]);
  if (deps.signal?.aborted) return { reason: "", asked };

  const queued = queuedMemory(typed, review, pending);
  if (queued) return { memory: queued, asked };

  asked.push("/cortex/api/ask");
  try {
    const answer = await deps.ask(typed, deps.signal);
    const hit = askedMemory(typed, answer);
    if (hit) return { content: hit.text ?? "", asked, reason: undefined };
  } catch (err) {
    failures.push(`/cortex/api/ask: ${err instanceof Error ? err.message : String(err)}`);
  }

  const reason = failures.length > 0 ? failures.join(" · ") : `no surface lists ${typed}`;
  return { reason, asked };
}
