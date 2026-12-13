import type { TurnStatus } from "@chat/lib/useEidosChat";

/** The status word for a turn. */
export function statusLabel(status: TurnStatus): string {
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
 * the toolbar above the composer. An idle page reads "ready" rather than going
 * blank, because the toolbar is a row of controls and a hole in it reads as a
 * missing control.
 */
export function TurnStatus({ status }: { status: TurnStatus }) {
  const busy = status === "sending" || status === "thinking" || status === "waiting";
  const failed = status === "error";
  return (
    <span className="chat-status" role="status" aria-live="polite">
      <span
        className={`chat-status__dot${busy ? " chat-status__dot--busy" : ""}${failed ? " chat-status__dot--error" : ""}`}
        aria-hidden="true"
      />
      {statusLabel(status)}
    </span>
  );
}
