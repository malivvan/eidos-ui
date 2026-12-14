import { describe, expect, it } from "vitest";

import {
  addStreamedText,
  cachePercent,
  contextPercent,
  EMPTY_TURN_METRICS,
  estimateTokens,
  formatDurationSeconds,
  formatPercent,
  formatTokenCount,
  formatTps,
  liveTokensPerSecond,
  parseStats,
  rawTokenEstimate,
  toolElapsedSeconds,
  turnElapsedSeconds,
  type TurnMetrics,
} from "@chat/lib/stats";

describe("token estimates and throughput", () => {
  it("counts Latin and CJK at their own density", () => {
    expect(rawTokenEstimate("hello world!")).toBeGreaterThan(2);
    expect(rawTokenEstimate("你好世界")).toBeGreaterThan(2);
    expect(estimateTokens("")).toBe(0);
    expect(estimateTokens("hi")).toBeGreaterThanOrEqual(1);
  });

  it("accumulates streamed deltas and computes live tokens/s", () => {
    let metrics: TurnMetrics = { ...EMPTY_TURN_METRICS, startedAt: 1000 };
    metrics = addStreamedText(metrics, "hello", 2000);
    expect(metrics.firstTokenAt).toBe(2000);
    expect(metrics.lastTokenAt).toBe(2000);
    expect(metrics.outputChars).toBe(5);
    expect(metrics.outputTokens).toBeGreaterThan(0);
    const tps = liveTokensPerSecond(metrics, 3000);
    expect(tps).not.toBeNull();
    expect(tps!).toBeGreaterThan(0);
  });

  it("does not invent throughput before a token or under a quarter second", () => {
    expect(liveTokensPerSecond(EMPTY_TURN_METRICS, 5000)).toBeNull();
    const justStarted = addStreamedText(
      { ...EMPTY_TURN_METRICS, startedAt: 1000 },
      "hi",
      1100,
    );
    expect(liveTokensPerSecond(justStarted, 1150)).toBeNull();
  });

  it("freezes elapsed time once the turn ended", () => {
    expect(turnElapsedSeconds({ startedAt: 1000, endedAt: 4200 }, 999999)).toBe(3);
    expect(turnElapsedSeconds({ startedAt: null, endedAt: null }, 999999)).toBe(0);
    expect(toolElapsedSeconds({ startedAt: 1000, endedAt: 3500 }, 999999)).toBe(2);
    expect(toolElapsedSeconds({ startedAt: 1000 }, 3500)).toBe(2);
  });
});

describe("host readouts", () => {
  it("reads cache and context percentages from the newest call", () => {
    const stats = parseStats({
      model: "glm-test",
      contextWindow: 10000,
      cache: { calls: 2, promptTokens: 1000, cachedTokens: 250, completionTokens: 50, hitRate: 0.25 },
      lastCall: {
        promptTokens: 5000,
        cachedTokens: 2000,
        completionTokens: 200,
        cacheHitRate: 0.4,
        durationMs: 2000,
        tokensPerSecond: 100,
      },
    });
    expect(stats).not.toBeNull();
    expect(cachePercent(stats)).toBeCloseTo(40, 5);
    expect(contextPercent(stats)).toBeCloseTo(50, 5);
  });

  it("falls back to cumulative cache counters and hides unknown context", () => {
    const stats = parseStats({
      cache: { calls: 1, promptTokens: 1000, cachedTokens: 250, completionTokens: 10, hitRate: 0.25 },
    });
    expect(cachePercent(stats)).toBeCloseTo(25, 5);
    expect(contextPercent(stats)).toBeNull();
    expect(cachePercent(null)).toBeNull();
    expect(parseStats("not an object")).toBeNull();
  });

  it("formats duration, tokens, percentages and rates compactly", () => {
    expect(formatDurationSeconds(0)).toBe("0s");
    expect(formatDurationSeconds(62)).toBe("1m 2s");
    expect(formatDurationSeconds(3720)).toBe("1h 2m");
    expect(formatTokenCount(1500)).toBe("1.5k");
    expect(formatTokenCount(2_000_000)).toBe("2M");
    expect(formatPercent(0.4)).toBe("<1%");
    expect(formatPercent(42.6)).toBe("43%");
    expect(formatPercent(null)).toBe("—");
    expect(formatTps(42.56)).toBe("42.6");
    expect(formatTps(120.4)).toBe("120");
    expect(formatTps(null)).toBe("—");
  });
});
