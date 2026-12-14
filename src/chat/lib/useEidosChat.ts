/**
 * The chat hook: the one adapter between what eidos speaks and what the AI
 * Elements render.
 *
 * The server streams AG-UI events; the page draws a message list of parts
 * (reasoning, text, tool calls). This hook keeps that list, applies the event
 * stream to it, and hands the result to the components. No AI SDK, no client
 * state machine of its own: the transport is `agui.ts` + `sse.ts`, and the
 * event names are the ones `app.js` always handled.
 */

import { useCallback, useRef, useState } from "react";

import { postRun, postSteer, type ContentPart, type RunPayload } from "@chat/lib/agui";
import { loadPersonId, loadThreadId, newThreadId, personProps, uuid } from "@chat/lib/identity";
import {
  turnErrorFromMessage,
  turnErrorFromSilence,
  type TurnError,
} from "@chat/lib/errors";
import { consumeSSE, type AGUIEvent } from "@chat/lib/sse";
import { addStreamedText, EMPTY_TURN_METRICS, type TurnMetrics } from "@chat/lib/stats";

/**
 * How long the stream may be completely silent before the turn is cancelled.
 * It must stay above the server's clamped stall bound: eidos's
 * config.DefaultClientWatchdog is 60s and cmd/serve.go narrows any
 * modelStallTimeout at or above it to DefaultClientWatchdog - 5s = 55s, so the
 * server's stall diagnosis reaches this page before the client watchdog gives
 * up. The server's 15s heartbeat (config.DefaultHeartbeatInterval) keeps a live
 * but slow prefill from tripping this watchdog at all.
 */
export const SILENCE_LIMIT_MS = 60_000;

export type TurnStatus = "idle" | "sending" | "thinking" | "waiting" | "error";

export type ToolCall = {
  id: string;
  name: string;
  args: string;
  done: boolean;
  result?: string;
  /** Wall-clock instants, for the live seconds counter on the action row. */
  startedAt?: number;
  endedAt?: number;
};

export type ChatPart =
  | { kind: "reasoning"; text: string; done?: boolean }
  | { kind: "text"; text: string }
  | { kind: "tool"; call: ToolCall };

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  parts: ChatPart[];
  /** The attached image, when the reader sent one. */
  image?: { url: string; name: string };
  /** Guidance sent into a turn that was already running, not a new turn. */
  steering?: boolean;
};

/** One exported turn: what the transcript keeps, tool traffic excluded. */
export type TranscriptTurn = { role: "user" | "assistant"; content: string };

export type PendingImage = {
  dataURL: string;
  base64: string;
  mimeType: string;
  name: string;
};

export type SendInput = {
  text?: string;
  image?: PendingImage | null;
};

export type UseEidosChat = {
  threadId: string;
  messages: ChatMessage[];
  transcript: TranscriptTurn[];
  events: AGUIEvent[];
  status: TurnStatus;
  /** The last turn's failure, classified for the recovery hint (if any). */
  error: TurnError | null;
  running: boolean;
  /** Counters for the current (or last) turn: timing and streamed output. */
  turnMetrics: TurnMetrics;
  send: (input: SendInput) => Promise<void>;
  /** Guide the turn that is running; the run is not interrupted. */
  steer: (text: string) => Promise<void>;
  /** Give up on the turn that is running: the page stops waiting for it. */
  stop: () => void;
  /** Start a new conversation: a new thread, an empty page. */
  reset: () => void;
  /** Record a failure the transport surfaced, as a message in the list. */
  noteError: (message: string) => void;
};

const MAX_EVENTS = 200;

function summarizeEvent(event: AGUIEvent): string {
  const type = event.type || "UNKNOWN";
  const text = (value: unknown) => (typeof value === "string" ? value : "");
  switch (type) {
    case "TEXT_MESSAGE_CONTENT":
    case "REASONING_MESSAGE_CONTENT":
      return JSON.stringify(text(event.delta));
    case "TEXT_MESSAGE_START":
    case "TEXT_MESSAGE_END":
      return text(event.messageId);
    case "TOOL_CALL_START":
      return text(event.toolCallName) || text(event.toolCallId);
    case "TOOL_CALL_ARGS":
      return `${text(event.toolCallId)} ${JSON.stringify(text(event.delta))}`;
    case "TOOL_CALL_RESULT":
      return text(event.toolCallName) || text(event.toolCallId);
    case "RUN_ERROR":
      return text(event.message);
    case "RUN_STARTED":
    case "RUN_FINISHED":
      return text(event.runId);
    default:
      return "";
  }
}

/** The one-line description the debug panel shows for an event. */
export function describeEvent(event: AGUIEvent): string {
  return summarizeEvent(event);
}

export function useEidosChat(): UseEidosChat {
  const [threadId, setThreadId] = useState<string>(() => loadThreadId());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [transcript, setTranscript] = useState<TranscriptTurn[]>([]);
  const [events, setEvents] = useState<AGUIEvent[]>([]);
  const [status, setStatus] = useState<TurnStatus>("idle");
  const [error, setError] = useState<TurnError | null>(null);
  const [turnMetrics, setTurnMetrics] = useState<TurnMetrics>(EMPTY_TURN_METRICS);

  const runningRef = useRef(false);
  // Whether the current abort came from the page's silence watchdog rather
  // than the reader's stop button.
  const silenceRef = useRef(false);
  // A non-assistant TEXT_MESSAGE stream (the AG-UI echo of a mid-turn steer)
  // belongs to the reader, not to the companion: the page already shows the
  // steering bubble it sent, so the echo is ignored while it is in flight.
  const foreignMessageRef = useRef<string | null>(null);
  // The turn in flight, so the composer's stop button can end it; and whether
  // the end was the reader's own doing, which is not a failure to report.
  const controllerRef = useRef<AbortController | null>(null);
  // The run id the turn was started with: the host keys steering by it.
  const runRef = useRef<string>("");
  const stoppedRef = useRef(false);
  // The assistant message being streamed into, and the tool call being filled.
  const assistantRef = useRef<string | null>(null);
  const toolRef = useRef<string | null>(null);
  // The text streamed into that message. Kept outside state because closing a
  // message appends it to the transcript: a `setMessages` updater must stay
  // pure, or StrictMode's double invocation records the turn twice.
  const streamedText = useRef("");

  const appendEvent = useCallback((event: AGUIEvent) => {
    setEvents((previous) => [event, ...previous].slice(0, MAX_EVENTS));
  }, []);

  const updateAssistant = useCallback((update: (message: ChatMessage) => ChatMessage) => {
    const id = assistantRef.current;
    if (!id) return;
    setMessages((previous) =>
      previous.map((message) => (message.id === id ? update(message) : message)),
    );
  }, []);

  const closeAssistant = useCallback(() => {
    const id = assistantRef.current;
    const text = streamedText.current.trim();
    assistantRef.current = null;
    toolRef.current = null;
    streamedText.current = "";
    if (!id) return;
    // The message is final: a reasoning block that never saw its end event must
    // not keep saying "thinking" in the list.
    setMessages((previous) =>
      previous.map((message) => {
        if (message.id !== id) return message;
        let changed = false;
        const parts = message.parts.map((part) => {
          if (part.kind !== "reasoning" || part.done) return part;
          changed = true;
          return { ...part, done: true };
        });
        return changed ? { ...message, parts } : message;
      }),
    );
    if (text) setTranscript((turns) => [...turns, { role: "assistant", content: text }]);
  }, []);

  const ensureAssistant = useCallback((): string => {
    if (assistantRef.current) return assistantRef.current;
    const id = uuid();
    assistantRef.current = id;
    toolRef.current = null;
    setMessages((previous) => [...previous, { id, role: "assistant", parts: [] }]);
    return id;
  }, []);

  const appendText = useCallback(
    (delta: string) => {
      if (!delta) return;
      ensureAssistant();
      streamedText.current += delta;
      const at = Date.now();
      setTurnMetrics((previous) => addStreamedText(previous, delta, at));
      updateAssistant((message) => {
        const parts = [...message.parts];
        const last = parts[parts.length - 1];
        if (last && last.kind === "text") {
          parts[parts.length - 1] = { kind: "text", text: last.text + delta };
        } else {
          parts.push({ kind: "text", text: delta });
        }
        return { ...message, parts };
      });
    },
    [ensureAssistant, updateAssistant],
  );

  const appendReasoning = useCallback(
    (delta: string) => {
      if (!delta) return;
      ensureAssistant();
      updateAssistant((message) => {
        const parts = [...message.parts];
        const first = parts[0];
        if (first && first.kind === "reasoning") {
          parts[0] = { ...first, text: first.text + delta };
        } else {
          parts.unshift({ kind: "reasoning", text: delta });
        }
        return { ...message, parts };
      });
    },
    [ensureAssistant, updateAssistant],
  );

  /** The reasoning block is over: stop the "thinking" treatment for good. */
  const markReasoningDone = useCallback(() => {
    updateAssistant((message) => {
      const index = message.parts.findIndex((part) => part.kind === "reasoning");
      const part = message.parts[index];
      if (!part || part.kind !== "reasoning" || part.done) return message;
      const parts = [...message.parts];
      parts[index] = { ...part, done: true };
      return { ...message, parts };
    });
  }, [updateAssistant]);

  const updateTool = useCallback((update: (call: ToolCall) => ToolCall) => {
    const id = toolRef.current;
    if (!id) return;
    setMessages((previous) =>
      previous.map((message) => ({
        ...message,
        parts: message.parts.map((part) =>
          part.kind === "tool" && part.call.id === id ? { kind: "tool", call: update(part.call) } : part,
        ),
      })),
    );
  }, []);

  const markTurnEnded = useCallback(() => {
    setTurnMetrics((previous) => (previous.endedAt ? previous : { ...previous, endedAt: Date.now() }));
  }, []);

  const handleEvent = useCallback(
    (event: AGUIEvent) => {
      appendEvent(event);
      const text = (value: unknown) => (typeof value === "string" ? value : "");
      switch (event.type) {
        case "RUN_STARTED":
          setStatus("thinking");
          break;
        case "TEXT_MESSAGE_START": {
          const role = text(event.role);
          const messageId = text(event.messageId);
          if (role && role !== "assistant") {
            // Steering echo: the host translates a consumed queued user
            // message as a user-role TEXT_MESSAGE stream. It is the reader's
            // own words, already shown locally.
            foreignMessageRef.current = messageId || "__foreign__";
            break;
          }
          foreignMessageRef.current = null;
          markReasoningDone();
          ensureAssistant();
          appendText(text(event.delta));
          break;
        }
        case "TEXT_MESSAGE_CONTENT":
        case "TEXT_MESSAGE_CHUNK": {
          const role = text(event.role);
          const messageId = text(event.messageId);
          if ((role && role !== "assistant") || (foreignMessageRef.current && (!messageId || messageId === foreignMessageRef.current))) {
            break;
          }
          markReasoningDone();
          ensureAssistant();
          appendText(text(event.delta));
          break;
        }
        case "TEXT_MESSAGE_END": {
          const messageId = text(event.messageId);
          if (foreignMessageRef.current && (!messageId || messageId === foreignMessageRef.current)) {
            foreignMessageRef.current = null;
            break;
          }
          if (text(event.role) && text(event.role) !== "assistant") {
            break;
          }
          closeAssistant();
          break;
        }
        case "REASONING_START":
        case "REASONING_MESSAGE_START":
        case "THINKING_TEXT_MESSAGE_START":
          setStatus("thinking");
          break;
        case "REASONING_MESSAGE_CONTENT":
        case "THINKING_TEXT_MESSAGE_CONTENT":
          appendReasoning(text(event.delta));
          break;
        case "REASONING_END":
        case "REASONING_MESSAGE_END":
          markReasoningDone();
          break;
        case "TOOL_CALL_START": {
          // Tool traffic is not part of the transcript, so the text block it
          // interrupts is closed here.
          closeAssistant();
          const id = uuid();
          assistantRef.current = id;
          toolRef.current = text(event.toolCallId) || uuid();
          const call: ToolCall = {
            id: toolRef.current,
            name: text(event.toolCallName) || "tool",
            args: "",
            done: false,
            startedAt: Date.now(),
          };
          setMessages((previous) => [...previous, { id, role: "assistant", parts: [{ kind: "tool", call }] }]);
          break;
        }
        case "TOOL_CALL_ARGS": {
          const delta = text(event.delta);
          if (!delta) break;
          updateTool((call) => ({ ...call, args: call.args + delta }));
          break;
        }
        case "TOOL_CALL_END":
          updateTool((call) => ({ ...call, done: true, endedAt: call.endedAt ?? Date.now() }));
          break;
        case "TOOL_CALL_RESULT":
          updateTool((call) => ({
            ...call,
            done: true,
            endedAt: call.endedAt ?? Date.now(),
            result: text(event.content),
          }));
          break;
        case "RUN_ERROR": {
          const failure = turnErrorFromMessage(text(event.message) || "The run failed.");
          setError(failure);
          ensureAssistant();
          appendText(failure.message);
          setStatus("error");
          markTurnEnded();
          break;
        }
        case "RUN_FINISHED":
          closeAssistant();
          setStatus("idle");
          markTurnEnded();
          break;
        default:
          break;
      }
    },
    [
      appendEvent,
      appendReasoning,
      appendText,
      closeAssistant,
      ensureAssistant,
      markReasoningDone,
      markTurnEnded,
      updateTool,
    ],
  );

  const noteTurnError = useCallback(
    (failure: TurnError) => {
      setError(failure);
      ensureAssistant();
      appendText(failure.message);
      setStatus("error");
      markTurnEnded();
    },
    [appendText, ensureAssistant, markTurnEnded],
  );

  const noteError = useCallback(
    (message: string) => {
      noteTurnError(turnErrorFromMessage(message));
    },
    [noteTurnError],
  );

  const send = useCallback(
    async (input: SendInput) => {
      if (runningRef.current) return;
      const image = input.image ?? null;
      const caption = (input.text || "").trim() || (image ? "Look at this image." : "");
      if (!caption && !image) return;

      runningRef.current = true;
      stoppedRef.current = false;
      silenceRef.current = false;
      setError(null);
      foreignMessageRef.current = null;
      closeAssistant();
      setTurnMetrics({
        ...EMPTY_TURN_METRICS,
        startedAt: Date.now(),
      });
      setStatus("sending");

      setMessages((previous) => [
        ...previous,
        {
          id: uuid(),
          role: "user",
          parts: [{ kind: "text", text: caption }],
          ...(image ? { image: { url: image.dataURL, name: image.name } } : {}),
        },
      ]);
      setTranscript((turns) => [
        ...turns,
        { role: "user", content: image ? `${caption} [image]` : caption },
      ]);

      // AG-UI accepts typed content parts, so an image travels as a data-URI
      // binary part next to the caption; the server maps it to model content
      // parts without a separate upload endpoint.
      const content: string | ContentPart[] = image
        ? [
            { type: "image", source: { type: "data", value: image.base64, mimeType: image.mimeType } },
            { type: "text", text: caption },
          ]
        : caption;
      const runId = uuid();
      runRef.current = runId;
      const payload: RunPayload = {
        threadId,
        runId,
        messages: [{ id: uuid(), role: "user", content }],
        tools: [],
        context: [],
        state: {},
        forwardedProps: personProps(loadPersonId()),
      };

      const controller = new AbortController();
      controllerRef.current = controller;
      try {
        const response = await postRun(payload, {
          signal: controller.signal,
          onWaiting: () => setStatus("waiting"),
        });
        await consumeSSE(response, handleEvent, {
          silenceLimitMs: SILENCE_LIMIT_MS,
          onSilence: () => {
            // Aborting also cancels the run server-side (the AG-UI handler
            // cancels on context done), so the thread is free for a new
            // conversation. No automatic retry: a retry would enter the same
            // stall again.
            silenceRef.current = true;
            setStatus("error");
            controller.abort();
          },
        });
        closeAssistant();
      } catch (err) {
        const aborted = err instanceof Error && err.name === "AbortError";
        if (stoppedRef.current) {
          // The reader stopped it: keep what the companion had already said and
          // say nothing about a failure that was asked for.
          closeAssistant();
          setStatus("idle");
          markTurnEnded();
        } else {
          console.error("eidos:", err);
          if (aborted && silenceRef.current) {
            noteTurnError(turnErrorFromSilence());
          } else {
            noteError(
              aborted
                ? "The connection stopped responding, so the turn was cancelled. Try again."
                : err instanceof Error
                  ? err.message
                  : String(err),
            );
          }
          markTurnEnded();
        }
      } finally {
        runningRef.current = false;
        controllerRef.current = null;
        stoppedRef.current = false;
        silenceRef.current = false;
      }
    },
    [closeAssistant, handleEvent, markTurnEnded, noteError, threadId],
  );

  // Steering: the reader's guidance joins the turn that is running instead of
  // starting a new one. The host queues it and the framework appends it at the
  // next safe boundary, so the companion finishes the call it was making and
  // then reads what was said (Decision 99's runner, trpc-agent-go's steer).
  const steer = useCallback(
    async (text: string) => {
      const message = text.trim();
      if (!message || !runningRef.current) return;
      try {
        await postSteer(runRef.current, message);
        setMessages((previous) => [
          ...previous,
          { id: uuid(), role: "user", parts: [{ kind: "text", text: message }], steering: true },
        ]);
        setTranscript((turns) => [...turns, { role: "user", content: message }]);
      } catch (err) {
        console.error("eidos:", err);
        noteError(err instanceof Error ? err.message : String(err));
      }
    },
    [noteError],
  );

  // Aborting also cancels the run server-side (the AG-UI handler cancels on
  // context done), so the thread is free for the next message.
  const stop = useCallback(() => {
    if (!runningRef.current) return;
    stoppedRef.current = true;
    controllerRef.current?.abort();
  }, []);

  const reset = useCallback(() => {
    if (runningRef.current) return;
    assistantRef.current = null;
    toolRef.current = null;
    setThreadId(newThreadId());
    setMessages([]);
    setTranscript([]);
    setEvents([]);
    setStatus("idle");
    setError(null);
    setTurnMetrics(EMPTY_TURN_METRICS);
    runRef.current = "";
    foreignMessageRef.current = null;
  }, []);

  return {
    threadId,
    messages,
    transcript,
    events,
    status,
    error,
    running: status === "sending" || status === "thinking" || status === "waiting",
    turnMetrics,
    send,
    steer,
    stop,
    reset,
    noteError,
  };
}
