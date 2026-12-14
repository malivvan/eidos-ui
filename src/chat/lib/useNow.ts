import { useEffect, useState } from "react";

/**
 * A clock that ticks while `active` is true.
 *
 * Durations in the chat page (a running tool call, a turn's thinking time) are
 * wall-clock counters, not sent by the server: one shared hook per surface
 * avoids timers that outlive the thing they are counting.
 */
export function useNow(active: boolean, intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const timer = globalThis.setInterval(() => setNow(Date.now()), intervalMs);
    return () => globalThis.clearInterval(timer);
  }, [active, intervalMs]);
  return now;
}
