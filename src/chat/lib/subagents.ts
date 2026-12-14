/**
 * The shared planner/executor view the chat page polls.
 *
 * GET /api/subagents returns the same run snapshot the companion sees through
 * its subagent_status tool: active and recent runs with status, timing and the
 * cache/token metrics of the role model calls. No configured model name is part
 * of this read.
 */

export const SUBAGENTS_PATH = "/api/subagents";

export type SubagentMetrics = {
  calls: number;
  promptTokens: number;
  cachedTokens: number;
  completionTokens: number;
  cacheHitRate: number;
  tokensPerSecond?: number;
  durationMs?: number;
};

export type SubagentRun = {
  ref: string;
  role: string;
  status: string;
  task: string;
  planId?: string;
  startedAt?: string;
  finishedAt?: string;
  error?: string;
  answerChars?: number;
  metrics?: SubagentMetrics;
};

export type SubagentSnapshot = {
  running: number;
  runs: SubagentRun[];
};

function numberOrUndefined(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function stringOrUndefined(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

export function parseSubagentMetrics(value: unknown): SubagentMetrics | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as Record<string, unknown>;
  const number = (input: unknown) => numberOrUndefined(input) ?? 0;
  return {
    calls: number(raw.calls),
    promptTokens: number(raw.promptTokens),
    cachedTokens: number(raw.cachedTokens),
    completionTokens: number(raw.completionTokens),
    cacheHitRate: number(raw.cacheHitRate),
    tokensPerSecond: numberOrUndefined(raw.tokensPerSecond),
    durationMs: numberOrUndefined(raw.durationMs),
  };
}

export function parseSubagents(value: unknown): SubagentSnapshot | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const rawRuns = Array.isArray(raw.runs) ? raw.runs : [];
  const runs: SubagentRun[] = [];
  for (const item of rawRuns) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const ref = stringOrUndefined(row.ref);
    const role = stringOrUndefined(row.role);
    const status = stringOrUndefined(row.status);
    if (!ref || !role || !status) continue;
    runs.push({
      ref,
      role,
      status,
      task: typeof row.task === "string" ? row.task : "",
      planId: stringOrUndefined(row.planId),
      startedAt: stringOrUndefined(row.startedAt),
      finishedAt: stringOrUndefined(row.finishedAt),
      error: stringOrUndefined(row.error),
      answerChars: numberOrUndefined(row.answerChars),
      metrics: parseSubagentMetrics(row.metrics),
    });
  }
  const running = numberOrUndefined(raw.running) ?? runs.filter((run) => run.status === "running").length;
  return { running, runs };
}

/** The run's cache hit percentage, in [0,100]. */
export function subagentCachePercent(run: SubagentRun): number | null {
  const metrics = run.metrics;
  if (!metrics || metrics.promptTokens <= 0) return null;
  return Math.max(0, Math.min(100, metrics.cacheHitRate * 100));
}

/** Seconds a run has been (or was) active, using its ISO timestamps. */
export function subagentElapsedSeconds(run: SubagentRun, now: number): number | null {
  if (!run.startedAt) return null;
  const started = Date.parse(run.startedAt);
  if (!Number.isFinite(started)) return null;
  const finished = run.finishedAt ? Date.parse(run.finishedAt) : Number.NaN;
  const end = Number.isFinite(finished) ? finished : now;
  return Math.max(0, Math.floor((end - started) / 1000));
}

/**
 * The runs the strip shows: active runs first, then the newest finished ones,
 * capped so the footer stays a glance rather than a transcript.
 */
export function visibleSubagentRuns(snapshot: SubagentSnapshot | null, limit = 4): SubagentRun[] {
  if (!snapshot || snapshot.runs.length === 0) return [];
  const active = snapshot.runs.filter((run) => run.status === "running").reverse();
  const finished = snapshot.runs.filter((run) => run.status !== "running").reverse();
  return [...active, ...finished].slice(0, limit);
}
