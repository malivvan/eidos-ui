import { useCallback, useEffect, useMemo, useRef, useState } from "react";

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
  /** Flip the switch; off forgets the controls and keeps the cache. */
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

  // The progressive player, created by the first chunk and finished by the hook.
  const progressiveRef = useRef<ProgressivePlayer | null>(null);
  // The buffered player, when progressive playback is not used.
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectURLRef = useRef<string | null>(null);
  const playingRef = useRef<string | null>(null);

  const stopPlayback = useCallback(() => {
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
    playingRef.current = null;
  }, []);

  const session = useMemo(() => {
    const voice = new VoiceSession(
      // The host applies the voice itself and settings are restart-to-apply, so
      // one page load sees one voice; the id is part of the key for the day the
      // host tells the page which voice it is.
      { model, voiceId: "" },
      {
        token: adminToken,
        askToken: () => askAdminToken(),
        onChunk: (contentType, chunk) => {
          if (!progressiveRef.current) {
            progressiveRef.current = startProgressive(contentType, () => {
              progressiveRef.current = null;
              playingRef.current = null;
              rerender();
            });
          }
          progressiveRef.current?.push(chunk);
        },
      },
    );
    return voice;
  }, [model, rerender]);

  const toggle = useCallback(() => {
    if (enabled) stopPlayback();
    const next = !enabled;
    session.setEnabled(next);
    setEnabled(next);
    rerender();
  }, [enabled, session, stopPlayback, rerender]);

  const play = useCallback(
    (messageId: string, text: string) => {
      if (playingRef.current === messageId) {
        // The same control clicked again stops what it started.
        stopPlayback();
        session.markIdle(messageId);
        rerender();
        return;
      }
      stopPlayback();
      playingRef.current = messageId;
      progressiveRef.current = null;
      rerender();
      void (async () => {
        const outcome = await session.speak(messageId, text);
        rerender();
        if (outcome.state !== "audio") {
          if (playingRef.current === messageId) playingRef.current = null;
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
        playBuffered(outcome.blob, () => {
          if (playingRef.current !== messageId) return;
          stopPlayback();
          session.markIdle(messageId);
          rerender();
        });
      })();
    },
    [session, stopPlayback, rerender],
  );

  const stateFor = useCallback((messageId: string) => session.stateFor(messageId), [session]);

  // A page that goes away mid-reply leaves nothing playing.
  useEffect(() => stopPlayback, [stopPlayback]);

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
 * (an unsupported container, a source buffer that rejects a chunk) degrades to
 * buffered playback rather than to silence: the hook plays the finished blob when
 * `started()` is false or `failed()` is true.
 */
function startProgressive(contentType: string, onDone: () => void): ProgressivePlayer | null {
  if (typeof MediaSource === "undefined" || !MediaSource.isTypeSupported(contentType)) return null;
  try {
    const source = new MediaSource();
    const url = URL.createObjectURL(source);
    const audio = new Audio(url);
    audio.onended = onDone;
    audio.onerror = onDone;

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
        void audio.play().catch(() => {
          // A browser that refuses to start without another gesture cannot be
          // helped from here; the next click plays the cached reply.
        });
        pump();
      } catch {
        broken = true;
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

/** playBuffered plays a completed reply, which is always what a replay is. */
function playBuffered(blob: Blob, onDone: () => void) {
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  audio.onended = onDone;
  audio.onerror = onDone;
  void audio.play().catch(onDone);
}
