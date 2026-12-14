/**
 * The live readouts the chat page shows above the composer.
 *
 * The host answers GET /api/stats with the cache counters, the newest completed
 * model call and the declared context window. Throughput is estimated from the
 * streamed text while a turn is running (the provider reports usage only at the
 * end), and the settled value comes from the host's last model call.
 */

export const STATS_PATH = "/api/stats";

export type CacheStats = {
  calls: number;
  promptTokens: number;
  cachedTokens: number;
  completionTokens: number;
  hitRate: number;
};

export type ModelCallStats = {
  at?: string;
  promptTokens: number;
  cachedTokens: number;
  completionTokens: number;
  cacheHitRate: number;
  durationMs?: number;
  tokensPerSecond?: number;
};

export type RuntimeStats = {
  model?: string;
  contextWindow?: number;
  cache?: CacheStats;
  lastCall?: ModelCallStats | null;
};

/** Per-turn counters kept in the chat hook for the live readouts. */
export type TurnMetrics = {
  startedAt: number | null;
  firstTokenAt: number | null;
  lastTokenAt: number | null;
  endedAt: number | null;
  /** Estimated output tokens streamed in this turn (raw float). */
  outputTokens: number;
  /** Visible output characters streamed in this turn. */
  outputChars: number;
};

export const EMPTY_TURN_METRICS: TurnMetrics = {
  startedAt: null,
  firstTokenAt: null,
  lastTokenAt: null,
  endedAt: null,
  outputTokens: 0,
  outputChars: 0,
};

/**
 * A dual-density raw token estimate: CJK and full-width characters are about
 * one token per 1.5 runes, Latin text about four runes per token. The host
 * reports exact usage; this only bridges the gap while text is streaming.
 */
export function rawTokenEstimate(text: string): number {
  if (!text) return 0;
  let cjk = 0;
  let other = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    const wide =
      (cp >= 0x2e80 && cp <= 0xa4cf) ||
      (cp >= 0xac00 && cp <= 0xd7a3) ||
      (cp >= 0xf900 && cp <= 0xfaff) ||
      (cp >= 0xfe30 && cp <= 0xfe4f) ||
      (cp >= 0xff00 && cp <= 0xffef);
    if (wide) cjk++;
    else other++;
  }
  return cjk / 1.5 + other / 4;
}

export function estimateTokens(text: string): number {
  const raw = rawTokenEstimate(text);
  return raw <= 0 ? 0 : Math.max(1, Math.round(raw));
}

/** Add one streamed delta to the turn's token estimate. */
export function addStreamedText(metrics: TurnMetrics, delta: string, at: number): TurnMetrics {
  if (!delta) return metrics;
  return {
    ...metrics,
    firstTokenAt: metrics.firstTokenAt ?? at,
    lastTokenAt: at,
    outputTokens: metrics.outputTokens + rawTokenEstimate(delta),
    outputChars: metrics.outputChars + delta.length,
  };
}

/** Seconds a turn has been (or was) running, rounded down. */
export function turnElapsedSeconds(
  metrics: Pick<TurnMetrics, "startedAt" | "endedAt">,
  now: number,
): number {
  if (!metrics.startedAt) return 0;
  const end = metrics.endedAt ?? now;
  return Math.max(0, Math.floor((end - metrics.startedAt) / 1000));
}

/** Seconds a tool call has been (or was) running, rounded down. */
export function toolElapsedSeconds(
  call: { startedAt?: number; endedAt?: number },
  now: number,
): number {
  if (!call.startedAt) return 0;
  const end = call.endedAt ?? now;
  return Math.max(0, Math.floor((end - call.startedAt) / 1000));
}

export function formatDurationSeconds(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  if (total < 60) return `${total}s`;
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  if (minutes < 60) return `${minutes}m ${rest}s`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}

export function formatTokenCount(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "0";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(Math.round(value));
}

/**
 * Live throughput estimated from the streamed answer. It uses the time from
 * the first token (not the model's silent prefill) to the newest token, or to
 * now while the turn is still running.
 */
export function liveTokensPerSecond(
  metrics: TurnMetrics,
  now: number,
): number | null {
  if (!metrics.startedAt || metrics.outputTokens <= 0) return null;
  const from = metrics.firstTokenAt ?? metrics.startedAt;
  const to = metrics.endedAt ? (metrics.lastTokenAt ?? metrics.endedAt) : now;
  const seconds = (to - from) / 1000;
  if (seconds < 0.25) return null;
  return metrics.outputTokens / seconds;
}

export function formatTps(value: number | null): string {
  if (value === null || !Number.isFinite(value) || value <= 0) return "—";
  if (value >= 100) return String(Math.round(value));
  return value.toFixed(1).replace(/\.0$/, "");
}

/** The newest cache hit percentage, from the last call or the cumulative counters. */
export function cachePercent(stats: RuntimeStats | null): number | null {
  if (!stats) return null;
  const call = stats.lastCall;
  if (call && call.promptTokens > 0) {
    return Math.max(0, Math.min(100, call.cacheHitRate * 100));
  }
  const cache = stats.cache;
  if (cache && cache.promptTokens > 0) {
    return Math.max(0, Math.min(100, cache.hitRate * 100));
  }
  return null;
}

/** Context occupancy from the newest model call's prompt against the window. */
export function contextPercent(stats: RuntimeStats | null): number | null {
  if (!stats || !stats.contextWindow || stats.contextWindow <= 0) return null;
  const used = stats.lastCall?.promptTokens ?? 0;
  if (used <= 0) return null;
  return Math.max(0, Math.min(100, (used / stats.contextWindow) * 100));
}

export function formatPercent(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  if (value > 0 && value < 1) return "<1%";
  return `${Math.round(value)}%`;
}

export function parseStats(value: unknown): RuntimeStats | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const number = (input: unknown) => (typeof input === "number" && Number.isFinite(input) ? input : 0);
  const optionalNumber = (input: unknown) =>
    typeof input === "number" && Number.isFinite(input) ? input : undefined;
  const result: RuntimeStats = {};
  if (typeof raw.model === "string") result.model = raw.model;
  const window = optionalNumber(raw.contextWindow);
  if (window !== undefined) result.contextWindow = window;
  if (raw.cache && typeof raw.cache === "object") {
    const cache = raw.cache as Record<string, unknown>;
    result.cache = {
      calls: number(cache.calls),
      promptTokens: number(cache.promptTokens),
      cachedTokens: number(cache.cachedTokens),
      completionTokens: number(cache.completionTokens),
      hitRate: number(cache.hitRate),
    };
  }
  if (raw.lastCall && typeof raw.lastCall === "object") {
    const call = raw.lastCall as Record<string, unknown>;
    result.lastCall = {
      at: typeof call.at === "string" ? call.at : undefined,
      promptTokens: number(call.promptTokens),
      cachedTokens: number(call.cachedTokens),
      completionTokens: number(call.completionTokens),
      cacheHitRate: number(call.cacheHitRate),
      durationMs: optionalNumber(call.durationMs),
      tokensPerSecond: optionalNumber(call.tokensPerSecond),
    };
  }
  return result;
}
