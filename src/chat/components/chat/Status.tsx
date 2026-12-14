import { useNow } from "@chat/lib/useNow";
import { formatDurationSeconds, turnElapsedSeconds, type TurnMetrics } from "@chat/lib/stats";
import type { TurnStatus as Status } from "@chat/lib/useEidosChat";

/** The status word for a turn. */
export function statusLabel(status: Status): string {
  switch (status) {
    case "sending":
      return "sending…";
    case "thinking":
      return "thinking…";
    case "waiting":
      return "waiting for the previous turn…";
    case "error":
      return "error";
    default:
      return "ready";
  }
}

/**
 * The turn's state, where the port draws it: a dot and a word on the left of
 * the toolbar above the composer. While a turn is running the word is followed
 * by the seconds it has been going, so a slow tool or model call reads as live
 * activity rather than a frozen page.
 */
export function TurnStatus({ status, metrics }: { status: Status; metrics?: TurnMetrics }) {
  const busy = status === "sending" || status === "thinking" || status === "waiting";
  const failed = status === "error";
  const now = useNow(busy);
  const elapsed = metrics ? turnElapsedSeconds(metrics, now) : 0;
  const showElapsed = Boolean(metrics?.startedAt) && (busy || failed);
  return (
    <span className="chat-status" role="status" aria-live="polite">
      <span
        className={`chat-status__dot${busy ? " chat-status__dot--busy" : ""}${failed ? " chat-status__dot--error" : ""}`}
        aria-hidden="true"
      />
      {statusLabel(status)}
      {showElapsed ? <span className="chat-status__elapsed">{formatDurationSeconds(elapsed)}</span> : null}
    </span>
  );
}
