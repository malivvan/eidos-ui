import { useNow } from "@chat/lib/useNow";
import {
  cachePercent,
  contextPercent,
  formatDurationSeconds,
  formatPercent,
  formatTokenCount,
  formatTps,
  liveTokensPerSecond,
  turnElapsedSeconds,
  type RuntimeStats,
  type TurnMetrics,
} from "@chat/lib/stats";

export type RuntimeStatsBarProps = {
  stats: RuntimeStats | null;
  metrics: TurnMetrics;
  running: boolean;
};

/**
 * The live readouts above the composer: throughput, prompt-cache hit rate and
 * context occupancy, each with the deeper numbers on hover.
 *
 * While a turn is streaming the rate is an estimate from the streamed text (the
 * provider reports usage only at the end); once the turn settles the host's
 * last model call takes over.
 */
export function RuntimeStatsBar({ stats, metrics, running }: RuntimeStatsBarProps) {
  const now = useNow(running);
  const liveTps = liveTokensPerSecond(metrics, now);
  const lastTps = stats?.lastCall?.tokensPerSecond ?? null;
  const tps = running ? liveTps : lastTps ?? liveTps;
  const tpsEstimated = running || !stats?.lastCall?.tokensPerSecond;
  const elapsed = turnElapsedSeconds(metrics, now);
  const cache = cachePercent(stats);
  const context = contextPercent(stats);

  const cacheCall = stats?.lastCall;
  const cumulative = stats?.cache;
  const windowTokens = stats?.contextWindow ?? 0;
  const usedTokens = cacheCall?.promptTokens ?? 0;
  const remaining = windowTokens > 0 && usedTokens > 0 ? Math.max(0, windowTokens - usedTokens) : null;

  return (
    <div className="chat-stats" role="group" aria-label="Runtime statistics">
      <span className="stat-chip" tabIndex={0}>
        <span className="stat-chip__label">tok/s</span>
        <span className="stat-chip__value">
          {tpsEstimated && tps !== null ? "~" : ""}
          {formatTps(tps)}
        </span>
        <span className="stat-chip__tip" role="tooltip">
          <strong>Throughput</strong>
          <span>
            {running
              ? "Live estimate from the streamed reply"
              : lastTps !== null
                ? "Last model call, from provider usage"
                : "Estimated from the streamed reply"}
          </span>
          {metrics.outputTokens > 0 ? (
            <span>
              This turn: ~{formatTokenCount(metrics.outputTokens)} tokens in{" "}
              {formatDurationSeconds(elapsed)}
            </span>
          ) : null}
          {cacheCall?.durationMs ? (
            <span>
              Last call: {formatTokenCount(cacheCall.completionTokens)} tokens in{" "}
              {formatDurationSeconds(cacheCall.durationMs / 1000)}
            </span>
          ) : null}
          {running ? <span>First token latency and prefill excluded</span> : null}
        </span>
      </span>

      <span className="stat-chip" tabIndex={0}>
        <span className="stat-chip__label">cache</span>
        <span className="stat-chip__value">{formatPercent(cache)}</span>
        <span className="stat-chip__tip" role="tooltip">
          <strong>Prompt cache</strong>
          {cacheCall && cacheCall.promptTokens > 0 ? (
            <>
              <span>
                Last request: {formatTokenCount(cacheCall.cachedTokens)} cached of{" "}
                {formatTokenCount(cacheCall.promptTokens)} prompt tokens
              </span>
              <span>
                Hit rate: {(cacheCall.cacheHitRate * 100).toFixed(1)}%
              </span>
            </>
          ) : (
            <span>No model request recorded yet</span>
          )}
          {cumulative && cumulative.calls > 0 ? (
            <>
              <span>
                Session: {cumulative.calls} call{cumulative.calls === 1 ? "" : "s"},{" "}
                {(cumulative.hitRate * 100).toFixed(1)}% average hit rate
              </span>
              <span>
                Prompt {formatTokenCount(cumulative.promptTokens)} · cached{" "}
                {formatTokenCount(cumulative.cachedTokens)} · completion{" "}
                {formatTokenCount(cumulative.completionTokens)}
              </span>
            </>
          ) : null}
        </span>
      </span>

      <span className="stat-chip" tabIndex={0}>
        <span className="stat-chip__label">ctx</span>
        <span className="stat-chip__value">{formatPercent(context)}</span>
        <span className="stat-chip__tip" role="tooltip">
          <strong>Context window</strong>
          {windowTokens > 0 ? (
            <>
              <span>
                {usedTokens > 0
                  ? `${formatTokenCount(usedTokens)} of ${formatTokenCount(windowTokens)} prompt tokens`
                  : `Window ${formatTokenCount(windowTokens)} tokens; no call recorded yet`}
              </span>
              {context !== null ? (
                <span>
                  Occupancy {context.toFixed(2)}% · {formatTokenCount(windowTokens - usedTokens)}{" "}
                  tokens free
                </span>
              ) : null}
              {remaining !== null && context === null && remaining >= 0 ? (
                <span>{formatTokenCount(remaining)} tokens free</span>
              ) : null}
            </>
          ) : (
            <span>No context window declared in Settings</span>
          )}
          {stats?.model ? <span>Model: {stats.model}</span> : null}
          {cacheCall?.at ? <span>From the last model call at {cacheCall.at}</span> : null}
        </span>
      </span>
    </div>
  );
}
