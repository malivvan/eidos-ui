/**
 * Exporting a conversation to Markdown.
 *
 * The server renders the canonical transcript at
 * GET /api/conversations/{threadId}/export, so that route is tried first: it is
 * the same document the docs keep, and its Content-Disposition names the file.
 * When it is unavailable the page builds the same transcript locally from what
 * it has streamed, which is why `transcript.ts` exists at all.
 */

import { companionName, type CompanionInfo } from "@chat/lib/info";
import {
  buildTranscript,
  transcriptFilename,
  type TranscriptMessage,
} from "@chat/lib/transcript";

/** Save text to the reader's disk through a temporary object URL. */
export function downloadMarkdown(filename: string, text: string): void {
  const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function filenameFromDisposition(disposition: string): string {
  const match = /filename="?([^";]+)"?/.exec(disposition);
  return match?.[1] ?? "";
}

export type ExportInput = {
  threadId: string;
  info: CompanionInfo | null;
  messages: TranscriptMessage[];
};

export async function exportConversation(input: ExportInput): Promise<void> {
  const companion = companionName(input.info);
  try {
    const response = await fetch(
      `/api/conversations/${encodeURIComponent(input.threadId)}/export`,
      { headers: { Accept: "text/markdown" } },
    );
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const text = await response.text();
    const filename =
      filenameFromDisposition(response.headers.get("Content-Disposition") || "") ||
      `${companion}-conversation.md`;
    downloadMarkdown(filename, text);
    return;
  } catch (err) {
    console.warn("eidos: server export unavailable; using the local transcript", err);
  }

  // The host's own version string, unmodified: the server route names the
  // release exactly this way, so the fallback must not add a "v".
  const release = (input.info?.version || "").trim() || "unknown";
  const now = new Date();
  const transcript = buildTranscript({
    companion,
    release,
    threadId: input.threadId,
    model: input.info?.model || "unknown",
    exportedAt: now.toISOString(),
    messages: input.messages,
  });
  downloadMarkdown(transcriptFilename({ companion, release }), transcript);
}
