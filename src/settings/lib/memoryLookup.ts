// Reading one memory by id, from the surfaces the host actually exposes.
//
// There is no memory-get route and no general memory list: the only listable
// reads are the classification review queue and the pending extraction queue,
// and the only id-shaped question the cortex API answers is the ask surface.
// So the Destructive Actions delete form resolves an id in this order — review,
// pending, then ask — and says which surface answered. The first two carry the
// whole record the popup shows; the ask surface carries content only, and the
// popup says so rather than inventing a type, tags or a confidentiality level.
//
// Nothing here writes. A lookup that resolves nothing is a refusal to guess,
// never a reason to delete blind.

import type { AskAnswer, AskText } from "@/lib/cortex-types";
import { asMemoryRecords, type MemoryRecord } from "@/lib/memory";
import { resultOf, type ConsoleSchema, type OperationRunner } from "@/lib/manage";

export interface LookupOffers {
  review: boolean;
  pending: boolean;
}

export interface LookupResult {
  /** The whole record, when a queue answered. */
  memory?: MemoryRecord;
  /** The content alone, when only the ask surface answered. */
  content?: string;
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

/** Which of the two queue reads the host's schema offers. */
export function lookupOffers(schema: ConsoleSchema | null | undefined): LookupOffers {
  const offered = (id: string) =>
    !!schema?.available && schema.operations.some((operation) => operation.id === id);
  return { review: offered("confidentiality.review"), pending: offered("memory.pending") };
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
 * Resolve one memory id. The queues are asked first because they carry the whole
 * record; the ask surface is the fallback for a memory neither queue lists. A
 * failing surface never blocks the next one, and the refusal names what was
 * asked so the popup can tell the operator why nothing was found.
 */
export async function lookupMemory(id: string, deps: LookupDeps): Promise<LookupResult> {
  const typed = id.trim();
  const asked: string[] = [];
  const failures: string[] = [];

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
