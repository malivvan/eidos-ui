/**
 * The canonical Markdown transcript, as the client-side fallback.
 *
 * The server-side Go formatter (`server/chat/transcript.go`) is the source of
 * truth; this follows its title, header and filename so the document a reader
 * gets from the route and the one a page builds when that route is unavailable
 * do not disagree.
 */

/** One exported turn: the reader's text, or the companion's. */
export type TranscriptMessage = { role: "user" | "assistant"; content: string };

export function slugify(value: string): string {
  return (
    String(value)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "companion"
  );
}

/**
 * transcriptFilename follows the server's rule: the release tag when there is
 * one (v0.2.1.md), and the companion's slug otherwise.
 */
export function transcriptFilename(input: { companion: string; release: string }): string {
  if (input.release && input.release !== "unknown") {
    return `${input.release}.md`;
  }
  return `${slugify(input.companion)}-conversation.md`;
}

export function buildTranscript(input: {
  companion: string;
  release: string;
  threadId: string;
  model: string;
  exportedAt: string;
  messages: TranscriptMessage[];
}): string {
  const lines = [
    `# ${input.companion} — conversation`,
    "",
    `- **Companion:** ${input.companion}`,
    `- **Release:** ${input.release}`,
    `- **Thread:** ${input.threadId}`,
    `- **Model:** ${input.model}`,
    `- **Exported:** ${input.exportedAt}`,
    `- **Turns:** ${input.messages.length}`,
    "",
    "---",
    "",
  ];
  for (const message of input.messages) {
    const speaker = message.role === "user" ? "You" : input.companion;
    lines.push(`## ${speaker}`, "", message.content, "");
  }
  return lines.join("\n");
}
