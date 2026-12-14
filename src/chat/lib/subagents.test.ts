import { describe, expect, it } from "vitest";
import {
  parseSubagents,
  subagentCachePercent,
  subagentElapsedSeconds,
  visibleSubagentRuns,
  type SubagentSnapshot,
} from "@chat/lib/subagents";

describe("parseSubagents", () => {
  it("reads runs and their metrics, dropping malformed rows", () => {
    const snapshot = parseSubagents({
      running: 1,
      runs: [
        {
          ref: "sa_1",
          role: "planner",
          status: "running",
          task: "draft plan",
          planId: "plan-1",
          startedAt: "2026-12-14T16:00:00Z",
          metrics: {
            calls: 2,
            promptTokens: 1000,
            cachedTokens: 250,
            completionTokens: 80,
            cacheHitRate: 0.25,
            tokensPerSecond: 42.5,
            durationMs: 2000,
          },
        },
        { ref: "", role: "executor", status: "done" },
        { ref: "sa_2", role: "executor", status: "done", task: "edit file", answerChars: 42 },
      ],
    });
    expect(snapshot).not.toBeNull();
    expect(snapshot!.running).toBe(1);
    expect(snapshot!.runs).toHaveLength(2);
    expect(snapshot!.runs[0]?.metrics?.tokensPerSecond).toBe(42.5);
    expect(snapshot!.runs[1]?.metrics).toBeUndefined();
    expect(snapshot!.runs[1]?.answerChars).toBe(42);
  });

  it("counts running rows when the host omits the count and tolerates bad input", () => {
    const snapshot = parseSubagents({
      runs: [{ ref: "a", role: "planner", status: "running", task: "x" }],
    });
    expect(snapshot?.running).toBe(1);
    expect(parseSubagents("nope")).toBeNull();
    expect(parseSubagents({ runs: [] })?.runs).toEqual([]);
  });
});

describe("subagent readouts", () => {
  const base = {
    ref: "sa_1",
    role: "planner",
    status: "running",
    task: "draft plan",
    startedAt: "2026-12-14T16:00:00Z",
  };

  it("computes cache hit percentage and elapsed seconds", () => {
    const run = {
      ...base,
      metrics: {
        calls: 1,
        promptTokens: 1000,
        cachedTokens: 250,
        completionTokens: 50,
        cacheHitRate: 0.25,
      },
    };
    expect(subagentCachePercent(run)).toBeCloseTo(25, 5);
    expect(subagentCachePercent({ ...base, metrics: undefined })).toBeNull();
    const now = Date.parse("2026-12-14T16:00:07Z");
    expect(subagentElapsedSeconds(run, now)).toBe(7);
    expect(subagentElapsedSeconds({ ...run, finishedAt: "2026-12-14T16:00:03Z" }, now)).toBe(3);
    expect(subagentElapsedSeconds({ ...base, startedAt: undefined }, now)).toBeNull();
  });

  it("orders active runs first, then newest finished ones, capped to the requested limit", () => {
    const snapshot: SubagentSnapshot = {
      running: 1,
      runs: [
        { ref: "done-1", role: "executor", status: "done", task: "one" },
        { ref: "done-2", role: "executor", status: "done", task: "two" },
        { ref: "live-1", role: "planner", status: "running", task: "three" },
        { ref: "err-1", role: "executor", status: "error", task: "four" },
      ],
    };
    expect(visibleSubagentRuns(snapshot, 3).map((run) => run.ref)).toEqual(["live-1", "err-1", "done-2"]);
    expect(visibleSubagentRuns(null)).toEqual([]);
  });
});
