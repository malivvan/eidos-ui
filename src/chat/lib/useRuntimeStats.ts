import { useEffect, useState } from "react";

import { parseStats, STATS_PATH, type RuntimeStats } from "@chat/lib/stats";

/**
 * Polls GET /api/stats for the chat page's live readouts. A failed read keeps
 * the last known values: telemetry is an accessory, never an error the
 * conversation reports. Polling runs once a second while a turn is running and
 * slowly while idle so a completed turn's usage lands promptly.
 */
export function useRuntimeStats(active: boolean): RuntimeStats | null {
  const [stats, setStats] = useState<RuntimeStats | null>(null);
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch(STATS_PATH, { headers: { Accept: "application/json" } });
        if (!response.ok) return;
        const parsed = parseStats(await response.json());
        if (!cancelled && parsed) setStats(parsed);
      } catch {
        /* keep the previous readout */
      }
    };
    void load();
    const timer = globalThis.setInterval(() => void load(), active ? 1000 : 5000);
    return () => {
      cancelled = true;
      globalThis.clearInterval(timer);
    };
  }, [active]);
  return stats;
}
