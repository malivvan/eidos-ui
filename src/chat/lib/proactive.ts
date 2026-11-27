import { useEffect, useState } from "react";

import { loadPersonId } from "@chat/lib/identity";

/**
 * The proactive queue: messages the companion queued on its own initiative and
 * that the next turn will open with.
 *
 * Delivery is in-band, so the page has nothing to receive: it polls the count
 * and shows a badge while something is waiting. The badge is a hint, not the
 * message itself — the message arrives in the transcript when the person next
 * speaks.
 */

export const PROACTIVE_PATH = "/api/proactive";

/** How often the page asks whether anything is waiting. */
export const POLL_INTERVAL_MS = 30_000;

export type ProactiveInfo = {
  pending?: number;
  messages?: { id?: string; content?: string }[];
};

/** The badge's text: empty when nothing is queued. */
export function pendingBadge(count: number): string {
  if (!Number.isFinite(count) || count <= 0) return "";
  return count === 1 ? "1 queued message" : `${Math.trunc(count)} queued messages`;
}

/** The badge's tooltip. */
export function pendingTitle(count: number): string {
  if (!Number.isFinite(count) || count <= 0) return "";
  return count === 1
    ? "The companion reached out; it will say so when you write"
    : `${Math.trunc(count)} messages are waiting for your next turn`;
}

/**
 * fetchProactivePending reads one person's queue length. A failed read is not an
 * error the page shows: the badge simply stays absent.
 */
export async function fetchProactivePending(
  personId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<number> {
  const response = await fetchImpl(
    `${PROACTIVE_PATH}?userId=${encodeURIComponent(personId)}`,
    { headers: { Accept: "application/json" } },
  );
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const body = (await response.json()) as ProactiveInfo;
  const count = typeof body.pending === "number" ? body.pending : 0;
  return Number.isFinite(count) && count > 0 ? Math.trunc(count) : 0;
}

/**
 * useProactivePending polls the queue for this browser's person. It runs once
 * immediately and then every POLL_INTERVAL_MS; a failure clears the badge rather
 * than showing a stale count.
 */
export function useProactivePending(intervalMs: number = POLL_INTERVAL_MS): number {
  const [pending, setPending] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const count = await fetchProactivePending(loadPersonId());
        if (!cancelled) setPending(count);
      } catch {
        if (!cancelled) setPending(0);
      }
    };
    void load();
    const timer = globalThis.setInterval(() => void load(), intervalMs);
    return () => {
      cancelled = true;
      globalThis.clearInterval(timer);
    };
  }, [intervalMs]);

  return pending;
}
