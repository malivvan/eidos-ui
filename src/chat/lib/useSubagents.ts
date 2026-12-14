import { useEffect, useState } from "react";

import { parseSubagents, SUBAGENTS_PATH, type SubagentSnapshot } from "@chat/lib/subagents";

/**
 * Polls GET /api/subagents for the shared planner/executor view. A failed read
 * keeps the last known snapshot: activity telemetry is an accessory, never an
 * error the conversation reports. Polling runs once a second while a turn is
 * running and slowly while idle.
 */
export function useSubagents(active: boolean): SubagentSnapshot | null {
  const [snapshot, setSnapshot] = useState<SubagentSnapshot | null>(null);
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch(SUBAGENTS_PATH, { headers: { Accept: "application/json" } });
        if (!response.ok) return;
        const parsed = parseSubagents(await response.json());
        if (!cancelled && parsed) setSnapshot(parsed);
      } catch {
        /* keep the previous snapshot */
      }
    };
    void load();
    const timer = globalThis.setInterval(() => void load(), active ? 1000 : 5000);
    return () => {
      cancelled = true;
      globalThis.clearInterval(timer);
    };
  }, [active]);
  return snapshot;
}
