// What the memory page reads: the host's operation schema, the classification
// review queue and the pending extraction queue. There is no general memory
// listing route; these two queues are the whole listable surface, and the page
// says so rather than inventing rows.

import { useCallback, useEffect, useMemo, useState } from "react";
import { asMemoryRecords, memoryOperations, mergeMemorySources, type MemoryHit, type MemoryRecord } from "@/lib/memory";
import {
  consoleApi,
  makeRunner,
  resultOf,
  type ConsoleOperation,
  type ConsoleSchema,
  type OperationRunner,
} from "@/lib/manage";

export interface MemorySources {
  schema?: string;
  review?: string;
  pending?: string;
}

export interface MemoryData {
  loading: boolean;
  schema: ConsoleSchema | null;
  /** The memory operations the host declares, in the host's order. */
  operations: ConsoleOperation[];
  /** The classification operation, which stays a separate explicit step. */
  classify: ConsoleOperation | null;
  /** Review and pending rows merged by id, review winning. */
  memories: MemoryHit[];
  review: MemoryRecord[];
  pending: MemoryRecord[];
  errors: MemorySources;
  runner: OperationRunner;
  reload: () => void;
}

function message(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/** One read's value or its error, so one failing surface cannot blank the page. */
async function attempt<T>(work: Promise<T>): Promise<{ value?: T; error?: string }> {
  try {
    return { value: await work };
  } catch (err) {
    return { error: message(err) };
  }
}

/**
 * Whether the host's schema offers one operation. A missing or read-only schema
 * offers none. This is the gate a page must use before calling a feature-gated
 * operation: the host hides `memory.pending` (and its accept/reject) unless
 * `memoryExtraction` is on, and calling a hidden operation answers
 * "no operation named ...", which is a configuration, not a fault.
 */
export function offersOperation(
  schema: ConsoleSchema | null | undefined,
  id: string,
): boolean {
  return !!schema?.available && schema.operations.some((operation) => operation.id === id);
}

/** Which of the page's two queue reads the host's schema actually offers. */
export function memoryReads(schema: ConsoleSchema | null | undefined): {
  review: boolean;
  pending: boolean;
} {
  return {
    review: offersOperation(schema, "confidentiality.review"),
    pending: offersOperation(schema, "memory.pending"),
  };
}

async function read(run: OperationRunner, id: string, signal: AbortSignal): Promise<MemoryRecord[]> {
  const answer = await run(id, {}, { signal });
  return asMemoryRecords(resultOf(answer));
}

export function useMemoryData(): MemoryData {
  const [state, setState] = useState<{
    loading: boolean;
    schema: ConsoleSchema | null;
    review: MemoryRecord[];
    pending: MemoryRecord[];
    errors: MemorySources;
  }>({
    loading: true,
    schema: null,
    review: [],
    pending: [],
    errors: {},
  });
  const [token, setToken] = useState(0);
  const runner = useMemo(() => makeRunner("memory"), []);

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    setState((current) => ({ ...current, loading: true }));

    void (async () => {
      // The schema is the contract. Read it first, then ask only for the queues
      // the host actually offers: `memory.pending` is hidden while extraction is
      // off, and a hidden operation is not a failed read.
      const schema = await attempt(consoleApi.operations({ signal }, "memory"));
      if (signal.aborted) return;
      const reads = memoryReads(schema.value);
      const [review, pending] = await Promise.all([
        reads.review
          ? attempt(read(runner, "confidentiality.review", signal))
          : Promise.resolve({ value: [] as MemoryRecord[], error: undefined }),
        reads.pending
          ? attempt(read(runner, "memory.pending", signal))
          : Promise.resolve({ value: [] as MemoryRecord[], error: undefined }),
      ]);
      if (signal.aborted) return;
      setState({
        loading: false,
        schema: schema.value ?? null,
        review: review.value ?? [],
        pending: pending.value ?? [],
        errors: { schema: schema.error, review: review.error, pending: pending.error },
      });
    })();

    return () => controller.abort();
  }, [runner, token]);

  const reload = useCallback(() => setToken((n) => n + 1), []);
  const operations = state.schema ? memoryOperations(state.schema.operations) : [];
  const classify =
    state.schema?.operations.find((operation) => operation.id === "confidentiality.classify") ?? null;
  const memories = useMemo(
    () => mergeMemorySources(state.review, state.pending),
    [state.review, state.pending],
  );

  return { ...state, operations, classify, memories, runner, reload };
}
