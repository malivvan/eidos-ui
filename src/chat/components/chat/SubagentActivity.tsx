import { useNow } from "@chat/lib/useNow";
import {
  formatDurationSeconds,
  formatPercent,
  formatTokenCount,
  formatTps,
} from "@chat/lib/stats";
import {
  subagentCachePercent,
  subagentElapsedSeconds,
  visibleSubagentRuns,
  type SubagentRun,
  type SubagentSnapshot,
} from "@chat/lib/subagents";

/**
 * The shared planner/executor activity strip above the composer.
 *
 * It shows the same run view the companion reads through subagent_status: one
 * compact row per active or recent planner/executor run with its status, task,
 * elapsed time, token throughput, cache hit rate and total tokens.
 */
export function SubagentActivity({ snapshot }: { snapshot: SubagentSnapshot | null }) {
  const now = useNow((snapshot?.running ?? 0) > 0);
  const runs = visibleSubagentRuns(snapshot, 4);
  if (!snapshot || runs.length === 0) return null;

  return (
    <div className="chat-subagents" role="region" aria-label="Planner and executor runs">
      <span className="chat-subagents__label">
        {snapshot.running > 0 ? `${snapshot.running} running` : "subagents"}
      </span>
      <div className="chat-subagents__runs">
        {runs.map((run) => (
          <SubagentRow key={run.ref} run={run} now={now} />
        ))}
      </div>
    </div>
  );
}

function SubagentRow({ run, now }: { run: SubagentRun; now: number }) {
  const elapsed = subagentElapsedSeconds(run, now);
  const cache = subagentCachePercent(run);
  const metrics = run.metrics;
  const tps = metrics?.tokensPerSecond ?? null;
  const tokens = metrics ? metrics.promptTokens + metrics.completionTokens : 0;
  const detail = [
    run.metrics ? `${run.metrics.calls} call${run.metrics.calls === 1 ? "" : "s"}` : "",
    run.error ?? "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <span
      className="chat-subagent"
      data-status={run.status}
      title={`${run.role}: ${run.task}${detail ? `\n${detail}` : ""}`}
    >
      <span className="chat-subagent__role">{run.role}</span>
      <span className="chat-subagent__status">
        {run.status === "running" ? "running" : run.status === "error" ? "error" : "done"}
      </span>
      <span className="chat-subagent__task">{run.task}</span>
      {elapsed !== null ? (
        <span className="chat-subagent__metric" title="Elapsed">
          {formatDurationSeconds(elapsed)}
        </span>
      ) : null}
      {metrics && metrics.calls > 0 ? (
        <>
          <span className="chat-subagent__metric" title="Output throughput">
            {formatTps(tps)} tok/s
          </span>
          <span className="chat-subagent__metric" title="Prompt cache hit rate">
            cache {formatPercent(cache)}
          </span>
          <span className="chat-subagent__metric" title="Prompt + completion tokens">
            {formatTokenCount(tokens)} tok
          </span>
        </>
      ) : null}
    </span>
  );
}
