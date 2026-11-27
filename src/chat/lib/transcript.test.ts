import { describe, expect, it } from "vitest";

import {
  buildTranscript,
  slugify,
  transcriptFilename,
  type TranscriptMessage,
} from "@chat/lib/transcript";

describe("slugify", () => {
  it("lowercases and hyphenates, falling back to companion", () => {
    expect(slugify("Anima #2")).toBe("anima-2");
    expect(slugify("***")).toBe("companion");
  });
});

describe("transcriptFilename", () => {
  it("prefers the release tag, as the server route does", () => {
    expect(transcriptFilename({ companion: "anima", release: "v0.27.0" })).toBe("v0.27.0.md");
  });

  it("falls back to the companion's slug when the release is unknown", () => {
    expect(transcriptFilename({ companion: "Anima #2", release: "unknown" })).toBe(
      "anima-2-conversation.md",
    );
  });
});

describe("buildTranscript", () => {
  it("renders the canonical header and one section per turn", () => {
    const messages: TranscriptMessage[] = [
      { role: "user", content: "Hello there" },
      { role: "assistant", content: "Hello — I remember you." },
    ];
    const transcript = buildTranscript({
      companion: "anima",
      release: "v0.27.0",
      threadId: "t-1",
      model: "z-ai/glm",
      exportedAt: "2026-11-20T09:05:00.000Z",
      messages,
    });
    expect(transcript).toContain("# anima — conversation");
    expect(transcript).toContain("- **Companion:** anima");
    expect(transcript).toContain("- **Release:** v0.27.0");
    expect(transcript).toContain("- **Thread:** t-1");
    expect(transcript).toContain("- **Model:** z-ai/glm");
    expect(transcript).toContain("- **Exported:** 2026-11-20T09:05:00.000Z");
    expect(transcript).toContain("- **Turns:** 2");
    // The reader is "You"; the companion speaks under its own name.
    expect(transcript).toContain("## You\n\nHello there");
    expect(transcript).toContain("## anima\n\nHello — I remember you.");
  });

  it("counts zero turns for an empty conversation", () => {
    const transcript = buildTranscript({
      companion: "anima",
      release: "unknown",
      threadId: "t-2",
      model: "unknown",
      exportedAt: "2026-11-20T09:05:00.000Z",
      messages: [],
    });
    expect(transcript).toContain("- **Turns:** 0");
    expect(transcript).not.toContain("## You");
  });
});
