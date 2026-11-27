/**
 * The AI Elements components are typed against the Vercel AI SDK's wire types,
 * and eidos does not speak that protocol: the page talks AG-UI to `/agui` and
 * keeps its own message list. Only these three shapes are needed to compile the
 * vendored components, so they are declared here rather than pulling the SDK in
 * (no `@ai-sdk/*` dependency).
 */

/** The status of a turn, as the composer renders it. */
export type ChatStatus = "submitted" | "streaming" | "ready" | "error";

/** One file attached to a prompt: an image, in this page's case. */
export type FileUIPart = {
  type: "file";
  mediaType: string;
  url: string;
  filename?: string;
};

/** One conversation turn, in the shape the message list renders. */
export type UIMessage = {
  id: string;
  role: "system" | "user" | "assistant";
  parts: unknown[];
};

/** One tool call, in the shape the tool card renders it. */
export type ToolUIPart = {
  type: `tool-${string}`;
  state:
    | "input-streaming"
    | "input-available"
    | "approval-requested"
    | "approval-responded"
    | "output-available"
    | "output-error"
    | "output-denied";
  input?: unknown;
  output?: unknown;
  errorText?: string;
};
