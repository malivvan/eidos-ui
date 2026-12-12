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

function settled<T>(result: PromiseSettledResult<T>): { value?: T; error?: string } {
  if (result.status === "fulfilled") return { value: result.value };
  return { error: message(result.reason) };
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
    void Promise.allSettled([
      consoleApi.operations({ signal }, "memory"),
      read(runner, "confidentiality.review", signal),
      read(runner, "memory.pending", signal),
    ]).then(([schemaResult, reviewResult, pendingResult]) => {
      if (signal.aborted) return;
      const schema = settled(schemaResult);
      const review = settled(reviewResult);
      const pending = settled(pendingResult);
      setState({
        loading: false,
        schema: schema.value ?? null,
        review: review.value ?? [],
        pending: pending.value ?? [],
        errors: { schema: schema.error, review: review.error, pending: pending.error },
      });
    });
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
