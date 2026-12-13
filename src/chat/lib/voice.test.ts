/**
 * The voice session's rules (Brief C): the switch gates the network, the token
 * travels only when the host needs one, a replay never pays twice, and every
 * refusal is quiet. The audio element and the DOM are the hook's business; this
 * suite is exactly the part that decides whether and what to fetch.
 */
import { describe, expect, it } from "vitest";

import { VOICE_PATH, VoiceSession, voiceCacheKey } from "./voice";

/** A response the host would send for audio, in the order the player sees it. */
function audioResponse(chunks: Uint8Array[], contentType = "audio/mpeg"): Response {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
  return new Response(body, { headers: { "content-type": contentType } });
}

/** A stream that ends early: one chunk, then the connection resets. */
function truncatedResponse(): Response {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new Uint8Array([1, 2, 3]));
      controller.error(new Error("connection reset"));
    },
  });
  return new Response(body, { headers: { "content-type": "audio/mpeg" } });
}

type Call = { url: string; init: RequestInit };

/** A fetch stub that records each call and answers with the given response. */
function stubFetch(response: () => Response, calls: Call[]) {
  return async (input: string, init?: RequestInit) => {
    calls.push({ url: input, init: init ?? {} });
    return response();
  };
}

const settings = { model: "speech-1.5", voiceId: "voice-42" };

describe("voiceCacheKey", () => {
  it("is stable and changes with any part of the triple", () => {
    const base = voiceCacheKey("hello", "speech-1.5", "voice-42");
    expect(voiceCacheKey("hello", "speech-1.5", "voice-42")).toBe(base);
    expect(voiceCacheKey("hello!", "speech-1.5", "voice-42")).not.toBe(base);
    expect(voiceCacheKey("hello", "other-model", "voice-42")).not.toBe(base);
    expect(voiceCacheKey("hello", "speech-1.5", "other-voice")).not.toBe(base);
  });
});

describe("VoiceSession", () => {
  it("fires no request at all while the toggle is off", async () => {
    const calls: Call[] = [];
    const session = new VoiceSession(settings, { fetch: stubFetch(() => audioResponse([new Uint8Array([1])]), calls) });

    const outcome = await session.speak("m1", "hello");
    expect(outcome).toEqual({ state: "idle" });
    expect(calls).toHaveLength(0);
    expect(session.stateFor("m1")).toBe("idle");
  });

  it("plays the audio the host streams and caches it for a replay", async () => {
    const calls: Call[] = [];
    const session = new VoiceSession(settings, {
      fetch: stubFetch(() => audioResponse([new Uint8Array([1, 2]), new Uint8Array([3])]), calls),
    });
    session.setEnabled(true);

    const first = await session.speak("m1", "hello");
    expect(first.state).toBe("audio");
    if (first.state !== "audio") return;
    expect(first.cached).toBe(false);
    expect(first.contentType).toBe("audio/mpeg");
    expect(new Uint8Array(await first.blob.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));

    // The controls remember what happened, for the page to draw.
    expect(session.stateFor("m1")).toBe("playing");

    // A replay is a cache hit: no second request, no second quota spend.
    const second = await session.speak("m1", "hello");
    expect(second.state).toBe("audio");
    if (second.state !== "audio") return;
    expect(second.cached).toBe(true);
    expect(calls).toHaveLength(1);
    const firstCall = calls[0]!;
    expect(firstCall.url).toBe(VOICE_PATH);
    expect(JSON.parse(String(firstCall.init.body))).toEqual({ text: "hello" });
  });

  it("sends the operator token only when one is configured", async () => {
    const calls: Call[] = [];
    const session = new VoiceSession(settings, {
      fetch: stubFetch(() => audioResponse([new Uint8Array([1])]), calls),
      token: () => "op-token",
    });
    session.setEnabled(true);
    await session.speak("m1", "hello");
    expect(headerOf(calls[0]!, "X-Eidos-Token")).toBe("op-token");

    const withoutToken: Call[] = [];
    const plain = new VoiceSession(settings, {
      fetch: stubFetch(() => audioResponse([new Uint8Array([1])]), withoutToken),
      token: () => "",
    });
    plain.setEnabled(true);
    await plain.speak("m2", "hello");
    expect(headerOf(withoutToken[0]!, "X-Eidos-Token")).toBeUndefined();
  });

  it("asks once for the token and retries when the host answers 401", async () => {
    const calls: Call[] = [];
    let asked = 0;
    const session = new VoiceSession(settings, {
      fetch: stubFetch(
        () => (calls.length === 1 ? new Response("unauthorized", { status: 401 }) : audioResponse([new Uint8Array([9])])),
        calls,
      ),
      token: () => "",
      askToken: () => {
        asked++;
        return "entered-token";
      },
    });
    session.setEnabled(true);

    const outcome = await session.speak("m1", "hello");
    expect(outcome.state).toBe("audio");
    expect(asked).toBe(1);
    expect(calls).toHaveLength(2);
    expect(headerOf(calls[1]!, "X-Eidos-Token")).toBe("entered-token");
  });

  it("mutes every refusal the endpoint can name, and never throws", async () => {
    const codes = [
      "voice_disabled",
      "voice_not_configured",
      "voice_unsupported_provider",
      "voice_invalid_request",
      "voice_rate_limited",
      "voice_auth_failed",
      "voice_upstream_error",
      "voice_timeout",
      "voice_unreachable",
    ];
    for (const code of codes) {
      const session = new VoiceSession(settings, {
        fetch: async () =>
          new Response(JSON.stringify({ error: "nope", code }), {
            status: code === "voice_rate_limited" ? 429 : 503,
            headers: { "content-type": "application/json" },
          }),
      });
      session.setEnabled(true);
      const outcome = await session.speak("m1", "hello");
      expect(outcome).toEqual({ state: "muted" });
      expect(session.stateFor("m1")).toBe("muted");
    }
  });

  it("stops silently when the stream ends early, and caches nothing", async () => {
    let calls = 0;
    const session = new VoiceSession(settings, {
      fetch: async () => {
        calls++;
        return truncatedResponse();
      },
    });
    session.setEnabled(true);

    const outcome = await session.speak("m1", "hello");
    expect(outcome).toEqual({ state: "stopped" });
    expect(session.stateFor("m1")).toBe("idle");

    // The partial audio was not kept: asking again fetches it whole.
    await session.speak("m1", "hello");
    expect(calls).toBe(2);
  });

  it("hands each chunk to the player as it arrives", async () => {
    const seen: number[] = [];
    const session = new VoiceSession(settings, {
      fetch: async () => audioResponse([new Uint8Array([1]), new Uint8Array([2])]),
      onChunk: (_contentType, chunk) => seen.push(chunk[0] ?? -1),
    });
    session.setEnabled(true);
    await session.speak("m1", "hello");
    expect(seen).toEqual([1, 2]);
  });

  it("mutes an answer that carries no audio at all", async () => {
    const session = new VoiceSession(settings, { fetch: async () => audioResponse([]) });
    session.setEnabled(true);
    const outcome = await session.speak("m1", "hello");
    expect(outcome).toEqual({ state: "muted" });
    expect(session.stateFor("m1")).toBe("muted");
  });

  it("keys the cache by the pair in force at the time, and keeps it across a change", async () => {
    let calls = 0;
    const session = new VoiceSession(settings, {
      fetch: async () => {
        calls++;
        return audioResponse([new Uint8Array([1])]);
      },
    });
    session.setEnabled(true);
    await session.speak("m1", "hello");
    expect(calls).toBe(1);

    // /api/info landing changes the model: a different pair is a different key,
    // so the same text is fetched again rather than replaying the wrong key.
    session.setSettings({ model: "other-model", voiceId: settings.voiceId });
    await session.speak("m1", "hello");
    expect(calls).toBe(2);

    // Back to the first pair: its audio is still cached.
    session.setSettings(settings);
    const again = await session.speak("m1", "hello");
    expect(again).toMatchObject({ state: "audio", cached: true });
    expect(calls).toBe(2);
  });

  it("asks for nothing when the reply has no text", async () => {
    const calls: Call[] = [];
    const session = new VoiceSession(settings, { fetch: stubFetch(() => audioResponse([new Uint8Array([1])]), calls) });
    session.setEnabled(true);
    expect(await session.speak("m1", "   ")).toEqual({ state: "idle" });
    expect(calls).toHaveLength(0);
  });

  it("keeps the cache across a toggle but forgets the controls", async () => {
    const calls: Call[] = [];
    const session = new VoiceSession(settings, { fetch: stubFetch(() => audioResponse([new Uint8Array([1])]), calls) });
    session.setEnabled(true);
    await session.speak("m1", "hello");
    session.setEnabled(false);
    expect(session.stateFor("m1")).toBe("idle");

    session.setEnabled(true);
    const replay = await session.speak("m1", "hello");
    expect(replay.state).toBe("audio");
    expect(calls).toHaveLength(1);
  });
});

/** One header from a recorded call, as a plain string or undefined. */
function headerOf(call: Call, name: string): string | undefined {
  const headers = call.init.headers as Record<string, string> | undefined;
  return headers?.[name];
}
