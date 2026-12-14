import { describe, expect, it } from "vitest";

import { planFromToolOutput, planOperation } from "@chat/lib/plan";

describe("plan tool output", () => {
  it("parses a plan record with an id and nested plan objective", () => {
    const info = planFromToolOutput(
      "plan",
      JSON.stringify({
        id: "plan-3",
        status: "pending",
        plan: { objective: "ship the fix", steps: [{ title: "one" }, { title: "two" }] },
      }),
    );
    expect(info).toEqual({ id: "plan-3", status: "pending", objective: "ship the fix", steps: 2 });
  });

  it("parses a planner spawn_subagent result's planId", () => {
    const info = planFromToolOutput(
      "spawn_subagent",
      JSON.stringify({ ref: "sa_1", planId: "plan-4", plan: { status: "pending", objective: "investigate" } }),
    );
    expect(info?.id).toBe("plan-4");
    expect(info?.objective).toBe("investigate");
  });

  it("handles JSON wrapped in prose and ignores other tools", () => {
    expect(planFromToolOutput("plan", 'here: {"id":"plan-5","objective":"x"} done')?.id).toBe("plan-5");
    expect(planFromToolOutput("read_file", '{"id":"plan-5"}')).toBeNull();
    expect(planFromToolOutput("plan", "no json here")).toBeNull();
  });

  it("maps decisions to the operator-only console operations", () => {
    expect(planOperation("accept")).toBe("codex.plan.accept");
    expect(planOperation("reject")).toBe("codex.plan.reject");
  });
});
