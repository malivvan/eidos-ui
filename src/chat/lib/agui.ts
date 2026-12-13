/**
 * The AG-UI request: one run per turn, over POST /agui.
 *
 * Two server behaviours are handled here rather than in the UI, because they are
 * about the connection, not about what the reader sees:
 *
 *   - The chat endpoint drives the model with the state-changing tools, so the
 *     server guards it with the operator token when one is configured. The token
 *     is remembered locally, and a 401 asks for it once and retries the request.
 *   - AG-UI allows one active run per thread. A previous turn can still be
 *     finalizing when the next message arrives, which answers 409 "run already
 *     exists"; the call waits briefly for it to clear instead of surfacing a
 *     transient race.
 */

export const AGUI_PATH = "/agui";
/** Where a reader's mid-turn guidance is delivered to the run in flight. */
export const STEER_PATH = "/api/steer";
export const ADMIN_TOKEN_KEY = "eidos.adminToken";

/** One content part of an AG-UI message. */
export type ContentPart =
  | { type: "text"; text: string }
  | { type: "image"; source: { type: "data"; value: string; mimeType: string } };

/** The AG-UI RunAgentInput this page sends. */
export type RunPayload = {
  threadId: string;
  runId: string;
  messages: { id: string; role: "user"; content: string | ContentPart[] }[];
  tools: unknown[];
  context: unknown[];
  state: Record<string, unknown>;
  /** The opaque client key; the companion resolves who is speaking (Decision 82). */
  forwardedProps: { userId: string };
};

export function adminToken(): string {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

/** Ask for the operator token once; an empty answer means "do not retry". */
export function askAdminToken(prompt = window.prompt): string {
  let entered = "";
  try {
    entered = prompt("Operator token (X-Eidos-Token) for this action:", adminToken()) || "";
  } catch {
    return "";
  }
  const token = entered.trim();
  if (!token) return "";
  try {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
  } catch {
    /* private-mode storage failures must not block the retry */
  }
  return token;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export type PostRunOptions = {
  signal?: AbortSignal;
  /** Called when the thread is busy and the call is about to wait and retry. */
  onWaiting?: () => void;
  /** Injected in tests; defaults to the browser prompt. */
  askToken?: (message: string, current: string) => string | null;
};

const MAX_ATTEMPTS = 10;

/** POST one run and resolve with the streaming response. */
export async function postRun(payload: RunPayload, options: PostRunOptions = {}): Promise<Response> {
  const send = (token: string) =>
    fetch(AGUI_PATH, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        ...(token ? { "X-Eidos-Token": token } : {}),
      },
      body: JSON.stringify(payload),
      signal: options.signal,
    });

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    let response = await send(adminToken());
    if (response.status === 401) {
      const token = options.askToken
        ? options.askToken("Operator token (X-Eidos-Token) for this action:", adminToken())
        : askAdminToken();
      const trimmed = (token || "").trim();
      if (trimmed) response = await send(trimmed);
    }
    if (response.ok) return response;

    const text = await response.text();
    const busy = response.status === 409 || /run already exists/i.test(text);
    if (busy && attempt < MAX_ATTEMPTS - 1) {
      options.onWaiting?.();
      await sleep(200 + attempt * 150);
      continue;
    }
    throw new Error(text || `HTTP ${response.status}`);
  }
  throw new Error("could not start the turn");
}

/**
 * Steer the turn that is running.
 *
 * The host hands the text to the run's queue, and the framework appends it as a
 * user message at the next safe boundary — after a tool round finishes and
 * before the next model request. Nothing is interrupted: the companion finishes
 * the call it was making and then reads the guidance.
 *
 * A run that has already ended cannot be steered; the host says so with a 404,
 * and the page tells the reader to send it again rather than pretending the
 * guidance landed.
 */
export async function postSteer(runId: string, text: string): Promise<void> {
  const send = (token: string) =>
    fetch(STEER_PATH, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { "X-Eidos-Token": token } : {}),
      },
      body: JSON.stringify({ runId, text }),
    });

  let response = await send(adminToken());
  if (response.status === 401) {
    const token = askAdminToken().trim();
    if (token) response = await send(token);
  }
  if (response.ok) return;
  const body = await response.text();
  if (response.status === 404) {
    throw new Error("that turn had already finished, so this was not delivered — send it again.");
  }
  throw new Error(body || `HTTP ${response.status}`);
}
