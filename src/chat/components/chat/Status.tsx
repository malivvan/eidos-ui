import type { TurnStatus } from "@chat/lib/useEidosChat";
import { cn } from "@/lib/utils";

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
      return "idle";
  }
}

export type TurnStatusLineProps = {
  status: TurnStatus;
  className?: string;
};

/**
 * The turn's state, at the foot of the conversation: a quiet line under the
 * newest message, drawn only while something is happening or right after it went
 * wrong. An idle page says nothing at all — the conversation is the page, and a
 * status that always reads "idle" is furniture.
 */
export function TurnStatusLine({ status, className }: TurnStatusLineProps) {
  if (status === "idle") return null;
  const failed = status === "error";
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex items-center gap-2 px-1 pt-1 text-xs",
        failed ? "text-destructive" : "text-ink-dim",
        className,
      )}
    >
      {!failed && (
        <span
          aria-hidden="true"
          className="size-2 shrink-0 rounded-full bg-primary"
          style={{ animation: "breathe 3.2s ease-in-out infinite" }}
        />
      )}
      {statusLabel(status)}
    </div>
  );
}
