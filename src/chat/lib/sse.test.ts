import { afterEach, describe, expect, it, vi } from "vitest";

import { consumeSSE, type AGUIEvent } from "@chat/lib/sse";

/** A response whose body is the given chunks, in order. */
function streamOf(chunks: string[]): Response {
  const encoder = new TextEncoder();
  return new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
        controller.close();
      },
    }),
  );
}

/** A response whose body stays open until the test closes it. */
function stalledStream(): { response: Response; close: () => void } {
  let controller: ReadableStreamDefaultController<Uint8Array> | null = null;
  const response = new Response(
    new ReadableStream<Uint8Array>({
      start(c) {
        controller = c;
      },
    }),
  );
  return {
    response,
    close: () => controller?.close(),
  };
}

describe("consumeSSE", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("parses one JSON event per data line, across chunk boundaries", async () => {
    const events: AGUIEvent[] = [];
    // A frame split mid-line and mid-frame: the parser must wait for both the
    // newline and the blank line, exactly as a real SSE stream delivers them.
    const response = streamOf([
      'data: {"type":"RUN_STARTED","runId":"r1"}\n\ndata: {"type":"TEXT_',
      'MESSAGE_CONTENT","delta":"Hel',
      'lo"}\n\n',
    ]);
    await consumeSSE(response, (event) => events.push(event));

    expect(events).toEqual([
      { type: "RUN_STARTED", runId: "r1" },
      { type: "TEXT_MESSAGE_CONTENT", delta: "Hello" },
    ]);
  });

  it("delivers a final frame that closes without its blank line", async () => {
    const events: AGUIEvent[] = [];
    const response = streamOf(['data: {"type":"RUN_FINISHED","runId":"r1"}']);
    await consumeSSE(response, (event) => events.push(event));

    expect(events).toEqual([{ type: "RUN_FINISHED", runId: "r1" }]);
  });

  it("normalises CRLF frames and ignores comments and malformed payloads", async () => {
    const events: AGUIEvent[] = [];
    const response = streamOf([
      ": heartbeat\r\n\r\n",
      'data: {"type":"RUN_FINISHED","runId":"r1"}\r\n\r\n',
      "data: not json\n\n",
      "event: ignored\n\n",
    ]);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await consumeSSE(response, (event) => events.push(event));
    warn.mockRestore();

    expect(events).toEqual([{ type: "RUN_FINISHED", runId: "r1" }]);
  });

  it("reports silence for a stream that sends no bytes, and stops once bytes arrive", async () => {
    vi.useFakeTimers();
    const onSilence = vi.fn();
    const stalled = stalledStream();

    const done = consumeSSE(stalled.response, () => {}, {
      silenceLimitMs: 60_000,
      onSilence,
    });

    await vi.advanceTimersByTimeAsync(59_000);
    expect(onSilence).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1_000);
    expect(onSilence).toHaveBeenCalledTimes(1);

    stalled.close();
    await done;
  });

  it("does not arm the watchdog when the limit is zero", async () => {
    vi.useFakeTimers();
    const onSilence = vi.fn();
    const stalled = stalledStream();
    const done = consumeSSE(stalled.response, () => {}, { silenceLimitMs: 0, onSilence });

    await vi.advanceTimersByTimeAsync(120_000);
    expect(onSilence).not.toHaveBeenCalled();

    stalled.close();
    await done;
  });
});
