// A person's relations in the graph, read from the cortex view's existing
// entity endpoint. The people view uses it only to summarise what the graph
// already knows and to offer a jump into the full entity page; the trust edges
// between people are a separate surface (lib/people).

import { useEffect, useState } from "react";
import { getJSON, isAbort } from "@/lib/client";
import type { EntityView } from "@/lib/cortex-types";

export interface PersonGraph {
  entity: EntityView | null;
  loading: boolean;
  error: string;
}

export function usePersonGraph(nodeId: string | null): PersonGraph {
  const [state, setState] = useState<PersonGraph>({ entity: null, loading: !!nodeId, error: "" });

  useEffect(() => {
    if (!nodeId) {
      setState({ entity: null, loading: false, error: "" });
      return;
    }
    const controller = new AbortController();
    setState({ entity: null, loading: true, error: "" });
    getJSON<EntityView>("../cortex/api/entity", { id: nodeId }, controller.signal)
      .then((entity) => setState({ entity, loading: false, error: "" }))
      .catch((err: unknown) => {
        if (isAbort(err)) return;
        setState({ entity: null, loading: false, error: err instanceof Error ? err.message : String(err) });
      });
    return () => controller.abort();
  }, [nodeId]);

  return state;
}
