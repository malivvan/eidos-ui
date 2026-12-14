/**
 * Turning a failed turn into something the reader can act on.
 *
 * Two failures mean the same thing to a person: the server's stall guard ends a
 * silent model call with a RUN_ERROR naming the silence (the model sent nothing
 * for 45s / the bound is modelStallTimeout), and the page's own silence
 * watchdog aborts a stream that sent no bytes. Both usually mean the
 * conversation has grown too long for the provider to prefill inside the bound,
 * so the useful hint is the same one line, and the visible escape is a new
 * conversation. Other failures keep their own text and are never retried here.
 */

export type TurnErrorKind = "stall" | "silence" | "other";

export type TurnError = {
  kind: TurnErrorKind;
  /** What the reader sees in the transcript. */
  message: string;
  /** One-line recovery hint, present for a stall or silence. */
  hint?: string;
};

/** The one-line hint a stalled turn carries. */
export const STALL_HINT = "The conversation is very long — start a new conversation to keep going.";

/** The server's stall guard wording: the model sent nothing / the model was silent / modelStallTimeout. */
const STALL_PATTERN = /stall guard|model sent nothing|was silent for|modelStallTimeout|silent for \d/i;

/** Whether a RUN_ERROR message came from the server's model stall guard. */
export function isModelStallError(message: string): boolean {
  return STALL_PATTERN.test(message);
}

/** Build the display error for a RUN_ERROR or other failure message. */
export function turnErrorFromMessage(message: string): TurnError {
  if (isModelStallError(message)) {
    return {
      kind: "stall",
      message: "The model stopped responding before it answered.",
      hint: STALL_HINT,
    };
  }
  return { kind: "other", message };
}

/** Build the display error for the page's own silence watchdog abort. */
export function turnErrorFromSilence(): TurnError {
  return {
    kind: "silence",
    message: "The connection stopped responding, so the turn was cancelled.",
    hint: STALL_HINT,
  };
}
