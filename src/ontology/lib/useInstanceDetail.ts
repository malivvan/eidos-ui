import { useEffect, useState } from "react";
import { getJSON, isAbort } from "@/lib/client";
import type { EntityView, GraphHistory, RecordDetail } from "@/lib/cortex-types";

export interface InstanceDetailData {
  entity: EntityView | null;
  record: RecordDetail | null;
  history: GraphHistory | null;
  loading: boolean;
  error: string;
}

function message(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

async function soft<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise;
  } catch (err) {
    if (isAbort(err)) throw err;
    return null;
  }
}

/** One node's graph relations, record and history, read from the cortex API. */
export function useInstanceDetail(id: string | null): InstanceDetailData {
  const [state, setState] = useState<InstanceDetailData>({
    entity: null,
    record: null,
    history: null,
    loading: !!id,
    error: "",
  });

  useEffect(() => {
    if (!id) {
      setState({ entity: null, record: null, history: null, loading: false, error: "" });
      return;
    }
    const controller = new AbortController();
    setState({ entity: null, record: null, history: null, loading: true, error: "" });
    Promise.all([
      soft(getJSON<EntityView>("../cortex/api/entity", { id }, controller.signal)),
      soft(getJSON<RecordDetail>("../cortex/api/record", { id }, controller.signal)),
      soft(getJSON<GraphHistory>("../cortex/api/history", { entity: id }, controller.signal)),
    ])
      .then(([entity, record, history]) => {
        setState({
          entity,
          record,
          history,
          loading: false,
          error: !entity && !record && !history ? "the host did not answer for this node" : "",
        });
      })
      .catch((err: unknown) => {
        if (isAbort(err)) return;
        setState({ entity: null, record: null, history: null, loading: false, error: message(err) });
      });
    return () => controller.abort();
  }, [id]);

  return state;
}
