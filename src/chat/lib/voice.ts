/**
 * The companion's voice, from the chat page (Brief C).
 *
 * The page does not own a voice model or a provider: it calls the host's
 * `POST /api/voice/speak` with the text it wants to hear and plays whatever
 * audio comes back. Three rules shape everything here.
 *
 *   - Voice is an enhancement. The toggle lives in the page's own state, so a
 *     reload starts silent again, and with it off this module fires no request
 *     at all — a failure can never make the conversation harder to read.
 *   - A session keeps what it has already heard. The cache is keyed by the
 *     text, the model and the voice, held in memory for the life of the page,
 *     so replaying a reply never spends the operator's quota twice.
 *   - Every refusal is quiet. A disabled or unconfigured host, a rate limit, a
 *     provider failure, a timeout: the control goes muted and nothing else
 *     happens. There are no dialogs, toasts or retry loops.
 *
 * The network and cache logic lives here, without React or audio, so the rules
 * above are tested directly; `useVoice` adds the browser's audio element and
 * the page passes the toggle and the player through.
 */

export const VOICE_PATH = "/api/voice/speak";

/** What one reply's play control shows. */
export type VoiceState = "idle" | "loading" | "playing" | "muted";

/** The server's answer to a speak request. */
export type SpeechOutcome =
  /** Nothing was asked: voice is off, or there is no text. */
  | { state: "idle" }
  /** The endpoint refused, or the provider failed. The control goes muted. */
  | { state: "muted" }
  /** The audio stopped before the provider finished. Silent, nothing cached. */
  | { state: "stopped" }
  /** Audio to play; `cached` means it came from this session's replay cache. */
  | { state: "audio"; blob: Blob; contentType: string; cached: boolean };

/** The two settings the key mixes in; both are the host's, not the page's. */
export type VoiceSettings = {
  model: string;
  voiceId: string;
};

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type VoiceDeps = {
  /** Injected in tests; defaults to the page's `fetch`. */
  fetch?: FetchLike;
  /** The operator token the host may require, read per request. */
  token?: () => string;
  /** Asked once when the host answers 401; an empty answer means "do not retry". */
  askToken?: (message: string, current: string) => string | null;
  /** This session's replay cache. */
  cache?: Map<string, CachedSpeech>;
  /**
   * Progressive sink: every chunk, as it arrives, with the provider's content
   * type. The player uses it to start before the reply is finished; a player
   * that cannot play the type simply does not provide it.
   */
  onChunk?: (contentType: string, chunk: Uint8Array) => void;
};

type CachedSpeech = { blob: Blob; contentType: string };

const TOKEN_PROMPT = "Operator token (X-Eidos-Token) for this action:";

/**
 * voiceCacheKey is the session cache's key: a hash of the exact triple the host
 * would speak — the text, the model and the voice. FNV-1a is enough here: the
 * key only has to be stable within one page's lifetime, not collision-proof
 * across a store.
 */
export function voiceCacheKey(text: string, model: string, voiceId: string): string {
  const input = `${text}\u0000${model}\u0000${voiceId}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

/**
 * VoiceSession is one page's voice: the switch, the per-reply controls and the
 * replay cache. It holds no audio element — the player does — so everything
 * that decides *whether* and *what* to fetch is testable without a browser.
 */
export class VoiceSession {
  private settings: VoiceSettings;
  private readonly deps: Required<Pick<VoiceDeps, "cache">> & VoiceDeps;
  private readonly states = new Map<string, VoiceState>();
  private on = false;

  constructor(settings: VoiceSettings, deps: VoiceDeps = {}) {
    this.settings = settings;
    this.deps = { ...deps, cache: deps.cache ?? new Map() };
  }

  /** Whether the session's reads are audible right now. */
  get enabled(): boolean {
    return this.on;
  }

  /**
   * setEnabled is the toggle. Turning voice off forgets the controls' states
   * (they are hidden with it) but keeps the cache: turning it back on inside
   * the same session should not pay for a reply twice.
   */
  setEnabled(on: boolean): void {
    this.on = on;
    if (!on) this.states.clear();
  }

  /**
   * setSettings updates the pair the cache keys by. The host's model arrives
   * with /api/info, after the page's first render; the session outlives that so
   * the cache and the controls are not thrown away when it lands.
   */
  setSettings(settings: VoiceSettings): void {
    this.settings = { ...settings };
  }

  /** stateFor is what one reply's play control shows. */
  stateFor(messageId: string): VoiceState {
    return this.states.get(messageId) ?? "idle";
  }

  /** markIdle returns a control to rest, after playback ended or was stopped. */
  markIdle(messageId: string): void {
    this.states.set(messageId, "idle");
  }

  /**
   * speak fetches the audio for one reply: from this session's cache when it
   * has been heard, otherwise from the host. With voice off it does nothing and
   * fires no request.
   */
  async speak(messageId: string, text: string): Promise<SpeechOutcome> {
    if (!this.on) return { state: "idle" };
    const spoken = text.trim();
    if (!spoken) return { state: "idle" };

    const key = voiceCacheKey(spoken, this.settings.model, this.settings.voiceId);
    const cached = this.deps.cache.get(key);
    if (cached) {
      this.states.set(messageId, "playing");
      return { state: "audio", blob: cached.blob, contentType: cached.contentType, cached: true };
    }

    this.states.set(messageId, "loading");
    let response: Response;
    try {
      response = await this.request(spoken);
    } catch {
      // The host was not reachable at all: muted, not an error on the page.
      this.states.set(messageId, "muted");
      return { state: "muted" };
    }
    if (!response.ok) {
      // Every refusal — off, unconfigured, rate limited, upstream, timeout,
      // bad key — is the same quiet state. The reader learned what they need
      // from the control, not from a dialog.
      this.states.set(messageId, "muted");
      return { state: "muted" };
    }
    return this.read(messageId, key, response);
  }

  /** request posts one text, retrying once through the token prompt on a 401. */
  private async request(text: string): Promise<Response> {
    const send = (token: string) => {
      const doFetch = this.deps.fetch ?? ((input: string, init?: RequestInit) => fetch(input, init));
      return doFetch(VOICE_PATH, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "audio/*",
          ...(token ? { "X-Eidos-Token": token } : {}),
        },
        body: JSON.stringify({ text }),
      });
    };
    const first = await send(this.deps.token?.() ?? "");
    if (first.status !== 401 || !this.deps.askToken) return first;
    const token = (this.deps.askToken(TOKEN_PROMPT, this.deps.token?.() ?? "") || "").trim();
    if (!token) return first;
    return send(token);
  }

  /**
   * read assembles the audio, handing each chunk to the player as it arrives.
   *
   * A stream that ends early is a silent stop, not a failure: part of an answer
   * is not worth a message, and the completed reply stays in the transcript.
   * Nothing partial is cached, so asking again fetches it whole.
   */
  private async read(messageId: string, key: string, response: Response): Promise<SpeechOutcome> {
    const contentType = response.headers.get("content-type") || "application/octet-stream";
    const chunks: Uint8Array[] = [];
    try {
      const reader = response.body?.getReader();
      if (!reader) throw new Error("empty body");
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        chunks.push(value);
        this.deps.onChunk?.(contentType, value);
      }
    } catch {
      this.states.set(messageId, "idle");
      return { state: "stopped" };
    }
    if (chunks.length === 0) {
      // The host answered 200 and sent nothing. There is no audio to play, and
      // calling it "playing" would be a lie the control could never leave.
      this.states.set(messageId, "muted");
      return { state: "muted" };
    }
    const blob = new Blob(chunks as BlobPart[], { type: contentType });
    this.deps.cache.set(key, { blob, contentType });
    this.states.set(messageId, "playing");
    return { state: "audio", blob, contentType, cached: false };
  }
}
