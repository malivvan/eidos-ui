import { useCallback, useEffect, useRef, useState } from "react";

import { adminToken, askAdminToken } from "@chat/lib/agui";
import { VoiceSession, type VoiceState } from "@chat/lib/voice";

/**
 * useVoice is the page's voice: the session-only toggle, the per-reply states
 * and the audio element behind them (Brief C).
 *
 * The rules — off fires nothing, a replay is a cache hit, every refusal is quiet
 * — live in `VoiceSession` and are tested there. This hook adds only the two
 * things a browser owns: the switch's React state, and playback.
 *
 * Playback prefers the stream. When the browser can play the provider's type
 * from a MediaSource, the chunks are fed in as they arrive and the reply starts
 * before it is finished. When it cannot — Safari refuses `audio/mpeg` over MSE
 * and wants an audio/mp4 container — the finished audio is played from the blob
 * instead. Either way the completed blob is what the session caches, so a replay
 * is always immediate. Playback only ever starts from a click; nothing here
 * autoplays.
 */

export type ChatVoice = {
  /** Whether the page's voice switch is on. */
  enabled: boolean;
  /** Flip the switch; off stops what is playing and keeps the cache. */
  toggle: () => void;
  /** What one reply's play control shows. */
  stateFor: (messageId: string) => VoiceState;
  /** Read one reply aloud: starts, or stops it when it is already playing. */
  play: (messageId: string, text: string) => void;
};

export function useVoice(model: string): ChatVoice {
  const [enabled, setEnabled] = useState(false);
  const [, setTick] = useState(0);
  const rerender = useCallback(() => setTick((tick) => tick + 1), []);

  // The progressive player, created by the first chunk and finished by the hook;
  // the buffered player's element and URL, so stopping can reach them.
  const progressiveRef = useRef<ProgressivePlayer | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectURLRef = useRef<string | null>(null);
  // The message whose control is playing; nothing else may claim it.
  const playingRef = useRef<string | null>(null);
  const sessionRef = useRef<VoiceSession | null>(null);
  // What both players call when a reply ends, fails or is stopped. A ref keeps
  // the session's chunk sink — created once — pointing at the current render's
  // cleanup.
  const endedRef = useRef<() => void>(() => {});

  if (!sessionRef.current) {
    sessionRef.current = new VoiceSession(
      // The host applies the voice itself and settings are restart-to-apply, so
      // one page load sees one voice; the id is part of the key for the day the
      // host tells the page which voice it is.
      { model, voiceId: "" },
      {
        token: adminToken,
        askToken: () => askAdminToken(),
        onChunk: (contentType, chunk) => {
          if (!progressiveRef.current) {
            progressiveRef.current = startProgressive(contentType, () => endedRef.current());
          }
          progressiveRef.current?.push(chunk);
        },
      },
    );
  }
  const session = sessionRef.current;

  // The model arrives with /api/info, after the first render. The session
  // outlives that, so a reply already cached is not thrown away when it lands.
  useEffect(() => {
    session.setSettings({ model, voiceId: "" });
  }, [session, model]);

  /** Stop whatever is audible; callers decide which control that was. */
  const stopAudio = useCallback(() => {
    progressiveRef.current?.cancel();
    progressiveRef.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (objectURLRef.current) {
      URL.revokeObjectURL(objectURLRef.current);
      objectURLRef.current = null;
    }
  }, []);

  // ended is what playback calls when it is over (or could not start): the
  // control returns to rest and nothing is left holding the audio.
  endedRef.current = () => {
    const messageId = playingRef.current;
    stopAudio();
    playingRef.current = null;
    if (messageId) session.markIdle(messageId);
    rerender();
  };

  const toggle = useCallback(() => {
    const next = !enabled;
    if (!next) endedRef.current();
    session.setEnabled(next);
    setEnabled(next);
    rerender();
  }, [enabled, session, rerender]);

  const play = useCallback(
    (messageId: string, text: string) => {
      if (playingRef.current === messageId) {
        // The same control clicked again stops what it started.
        endedRef.current();
        return;
      }
      // Starting another reply stops this one and returns its control to rest,
      // so no control is left claiming to play something it is not.
      const previous = playingRef.current;
      stopAudio();
      if (previous) session.markIdle(previous);
      session.markIdle(messageId);
      playingRef.current = messageId;
      rerender();

      void (async () => {
        const pending = session.speak(messageId, text); // "loading" lands synchronously
        rerender(); // show the spinner while the host is being asked
        const outcome = await pending;
        rerender();
        if (outcome.state !== "audio") {
          // muted, stopped or idle: nothing may be left audible — a player that
          // began on the first chunk is stopped rather than left mid-reply.
          if (playingRef.current === messageId) {
            stopAudio();
            playingRef.current = null;
          }
          session.markIdle(messageId);
          rerender();
          return;
        }
        const progressive = progressiveRef.current;
        if (progressive && progressive.started() && !progressive.failed()) {
          progressive.finish();
          return;
        }
        // Not streamable for this browser: play the completed reply instead.
        progressive?.cancel();
        progressiveRef.current = null;
        playBuffered(
          outcome.blob,
          () => endedRef.current(),
          (audio, url) => {
            audioRef.current = audio;
            objectURLRef.current = url;
          },
        );
      })();
    },
    [session, rerender, stopAudio],
  );

  const stateFor = useCallback((messageId: string) => session.stateFor(messageId), [session]);

  // A page that goes away mid-reply leaves nothing playing.
  useEffect(() => () => stopAudio(), [stopAudio]);

  return { enabled, toggle, stateFor, play };
}

// --- playback ---------------------------------------------------------------

type ProgressivePlayer = {
  push: (chunk: Uint8Array) => void;
  finish: () => void;
  cancel: () => void;
  started: () => boolean;
  failed: () => boolean;
};

/**
 * startProgressive streams the reply through a MediaSource, or returns null when
 * this browser cannot play the provider's type that way. Every failure inside
 * (an unsupported container, a source buffer that rejects a chunk, a browser
 * that refuses to start playing) calls onEnded so the control returns to rest
 * instead of waiting for an `ended` that will never come; a failure before
 * playback starts is also `failed()`, and the hook plays the finished blob
 * instead.
 */
function startProgressive(contentType: string, onEnded: () => void): ProgressivePlayer | null {
  if (typeof MediaSource === "undefined" || !MediaSource.isTypeSupported(contentType)) return null;
  try {
    const source = new MediaSource();
    const url = URL.createObjectURL(source);
    const audio = new Audio(url);
    audio.onended = onEnded;
    audio.onerror = onEnded;

    const queue: Uint8Array[] = [];
    let buffer: SourceBuffer | null = null;
    let began = false;
    let broken = false;
    let ended = false;

    const pump = () => {
      if (broken || !buffer) return;
      if (buffer.updating) return;
      const next = queue.shift();
      if (next) {
        try {
          buffer.appendBuffer(next as BufferSource);
        } catch {
          broken = true;
        }
        return;
      }
      if (ended && source.readyState === "open") {
        try {
          source.endOfStream();
        } catch {
          /* already closed */
        }
      }
    };

    source.addEventListener("sourceopen", () => {
      try {
        buffer = source.addSourceBuffer(contentType);
        buffer.addEventListener("updateend", pump);
        began = true;
        pump();
        void audio.play().catch(() => {
          // No gesture left, or the browser cannot play this stream after all:
          // stop here rather than sit at "playing" forever. The finished blob is
          // still cached, so the next click plays it buffered.
          broken = true;
          audio.pause();
          onEnded();
        });
      } catch {
        broken = true;
        onEnded();
      }
    });

    return {
      push: (chunk) => {
        if (broken) return;
        queue.push(chunk);
        pump();
      },
      finish: () => {
        ended = true;
        pump();
      },
      cancel: () => {
        audio.pause();
        URL.revokeObjectURL(url);
      },
      started: () => began && !broken,
      failed: () => broken,
    };
  } catch {
    return null;
  }
}

/**
 * playBuffered plays a completed reply — which is always what a replay is — and
 * reports the element and its object URL so the hook can stop it or revoke it.
 */
function playBuffered(
  blob: Blob,
  onEnded: () => void,
  onStart: (audio: HTMLAudioElement, url: string) => void,
) {
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  audio.onended = onEnded;
  audio.onerror = onEnded;
  onStart(audio, url);
  void audio.play().catch(onEnded);
}
