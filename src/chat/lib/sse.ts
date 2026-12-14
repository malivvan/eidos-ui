/**
 * The AG-UI transport: the SSE frame parser and the silence watchdog.
 *
 * Ported from the hand-rolled page so the wire protocol and the liveness
 * behaviour are unchanged: `data:` lines carry one JSON event each, frames end
 * at a blank line, and every read that returns — a chunk or an SSE comment —
 * proves the connection is alive and re-arms the watchdog. A stream with no
 * bytes at all for the limit is dead (a dropped connection the browser has not
 * noticed yet), and the caller cancels the run.
 */

/** One AG-UI event. The protocol's fields vary by type. */
export type AGUIEvent = { type: string } & Record<string, unknown>;

export type SSEOptions = {
  /** How long the stream may stay completely silent before onSilence fires. */
  silenceLimitMs?: number;
  /** Called once when the stream has been silent for silenceLimitMs. */
  onSilence?: () => void;
};

export async function consumeSSE(
  response: Response,
  onEvent: (event: AGUIEvent) => void,
  options: SSEOptions = {},
): Promise<void> {
  if (!response.body) {
    throw new Error("this browser does not support streaming responses");
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();

  let silence: ReturnType<typeof setTimeout> | null = null;
  const disarm = () => {
    if (silence) clearTimeout(silence);
    silence = null;
  };
  const arm = () => {
    disarm();
    const limit = options.silenceLimitMs ?? 0;
    if (limit > 0 && options.onSilence) {
      // Every frame or SSE comment re-arms the watchdog; the server sends a
      // heartbeat comment every 15s (config.DefaultHeartbeatInterval), so a
      // live prefill never trips this limit while the server's own stall bound
      // (55s, below SILENCE_LIMIT_MS) fires first with a diagnosis.
      silence = setTimeout(options.onSilence, limit);
    }
  };

  /** Read the `data:` lines of one frame. */
  const deliver = (frame: string) => {
    for (const line of frame.split("\n")) {
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (!data) continue;
      try {
        onEvent(JSON.parse(data) as AGUIEvent);
      } catch (err) {
        console.warn("eidos: could not parse AG-UI event", data, err);
      }
    }
  };

  let buffer = "";
  try {
    arm();
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      arm();
      buffer += value.replace(/\r\n/g, "\n");
      let split = buffer.indexOf("\n\n");
      while (split !== -1) {
        const frame = buffer.slice(0, split);
        buffer = buffer.slice(split + 2);
        deliver(frame);
        split = buffer.indexOf("\n\n");
      }
    }
    // A stream that closes without its final blank line still sent that event;
    // dropping it would lose the last thing the companion said.
    if (buffer.trim()) deliver(buffer);
  } finally {
    disarm();
  }
}
