// Everything the people view reads, fetched together.
//
// Each surface is optional on its own: a host may mount the cortex view's graph
// but not the console's operations, or the other way round. A failed read is
// kept beside the data rather than allowed to blank the page, and the roster is
// still built from whatever did answer (the graph's people, or the interpersonal
// edges' profile ids).

import { useCallback, useEffect, useMemo, useState } from "react";
import { reviewQueue, type ReviewMemory } from "@/lib/classification";
import { getJSON } from "@/lib/client";
import type { Payload } from "@/lib/cortex-types";
import { consoleApi, makeRunner, type ConsoleSchema, type OperationRunner } from "@/lib/manage";
import {
  buildRoster,
  listConsents,
  listInterpersonal,
  personNodes,
  readSharing,
  type ConsentRecord,
  type InterpersonalEdge,
  type PersonRow,
  type SharingView,
} from "@/lib/people";

/** Which reads failed, so the page can say what it is missing and why. */
export interface PeopleSources {
  graph?: string;
  schema?: string;
  interpersonal?: string;
  consents?: string;
  memories?: string;
  sharing?: string;
}

export interface PeopleData {
  loading: boolean;
  rows: PersonRow[];
  graph: Payload | null;
  /** The console schema the moved profile operations are read from. */
  schema: ConsoleSchema | null;
  interpersonal: InterpersonalEdge[];
  consents: ConsentRecord[];
  memories: ReviewMemory[];
  sharing: SharingView | null;
  errors: PeopleSources;
  /** The operation runner bound to the people mount for a later write. */
  runner: OperationRunner;
  /** Re-read every surface; a write calls this after it succeeds. */
  reload: () => void;
}

function message(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function settled<T>(result: PromiseSettledResult<T>): { value?: T; error?: string } {
  if (result.status === "fulfilled") return { value: result.value };
  return { error: message(result.reason) };
}

/** The number of graph edges touching each node, for the roster's degree. */
function degrees(payload: Payload | null): Map<string, number> {
  const out = new Map<string, number>();
  for (const edge of payload?.edges ?? []) {
    out.set(edge.source, (out.get(edge.source) ?? 0) + 1);
    if (edge.target !== edge.source) out.set(edge.target, (out.get(edge.target) ?? 0) + 1);
  }
  return out;
}

export function usePeopleData(): PeopleData {
  const [state, setState] = useState<{
    loading: boolean;
    graph: Payload | null;
    schema: ConsoleSchema | null;
    interpersonal: InterpersonalEdge[];
    consents: ConsentRecord[];
    memories: ReviewMemory[];
    sharing: SharingView | null;
    errors: PeopleSources;
  }>({
    loading: true,
    graph: null,
    schema: null,
    interpersonal: [],
    consents: [],
    memories: [],
    sharing: null,
    errors: {},
  });
  const [token, setToken] = useState(0);
  const runner = useMemo(() => makeRunner("people"), []);

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    setState((current) => ({ ...current, loading: true }));

    const graph = getJSON<Payload>("../cortex/api/graph", undefined, signal);
    void Promise.allSettled([
      graph,
      consoleApi.operations({ signal }, "people"),
      listInterpersonal(runner, { signal }),
      listConsents(runner, { signal }),
      reviewQueue({ signal }, runner),
      readSharing(runner, { signal }),
    ]).then(([graphResult, schemaResult, interpersonalResult, consentsResult, memoriesResult, sharingResult]) => {
      if (signal.aborted) return;
      const g = settled(graphResult);
      const sc = settled(schemaResult);
      const i = settled(interpersonalResult);
      const c = settled(consentsResult);
      const m = settled(memoriesResult);
      const s = settled(sharingResult);
      setState({
        loading: false,
        graph: g.value ?? null,
        schema: sc.value ?? null,
        interpersonal: i.value ?? [],
        consents: c.value ?? [],
        memories: m.value ?? [],
        sharing: s.value ?? null,
        errors: {
          graph: g.error,
          schema: sc.error,
          interpersonal: i.error,
          consents: c.error,
          memories: m.error,
          sharing: s.error,
        },
      });
    });

    return () => controller.abort();
  }, [runner, token]);

  const reload = useCallback(() => setToken((n) => n + 1), []);
  const rows = useMemo(() => {
    const degree = degrees(state.graph);
    const nodes = state.graph ? personNodes(state.graph.nodes) : [];
    return buildRoster(
      nodes.map((node) => ({ id: node.id, label: node.label, type: node.type })),
      state.interpersonal,
      (id) => degree.get(id) ?? 0,
    );
  }, [state.graph, state.interpersonal]);

  return { ...state, rows, runner, reload };
}
