/**
 * Plan approval from the chat page.
 *
 * A `plan` tool call (or a planner `spawn_subagent`) returns a stored plan
 * record; only the operator may accept or reject it, through the console's
 * admin-token-gated codex.plan.accept / codex.plan.reject operations. This
 * module parses that result for the tool card and performs the decision call.
 */

import { adminToken, askAdminToken } from "@chat/lib/agui";

export type PlanToolInfo = {
  id: string;
  objective?: string;
  status?: string;
  steps?: number;
};

export type PlanDecision = "accept" | "reject";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function parseMaybeDoubleEncoded(raw: string): unknown {
  let value: unknown = raw;
  for (let i = 0; i < 2; i++) {
    if (typeof value !== "string") break;
    const text = value.trim();
    if (!text) return null;
    try {
      value = JSON.parse(text);
    } catch {
      const start = text.indexOf("{");
      const end = text.lastIndexOf("}");
      if (start < 0 || end <= start) return null;
      try {
        return JSON.parse(text.slice(start, end + 1));
      } catch {
        return null;
      }
    }
  }
  return value;
}

/** Extract the plan id/objective/status from a plan or spawn tool result. */
export function planFromToolOutput(toolName: string, output: string): PlanToolInfo | null {
  const name = toolName.trim().toLowerCase();
  if (name !== "plan" && name !== "spawn_subagent") return null;
  if (!output || !output.trim()) return null;
  const parsed = parseMaybeDoubleEncoded(output);
  if (!isRecord(parsed)) return null;
  const plan = isRecord(parsed.plan) ? parsed.plan : undefined;
  const id = [parsed.id, parsed.planId, parsed.plan_id, plan?.id]
    .find((candidate): candidate is string => typeof candidate === "string" && candidate.trim().length > 0);
  if (!id) return null;
  const objective = [plan?.objective, parsed.objective]
    .find((candidate): candidate is string => typeof candidate === "string" && candidate.trim().length > 0);
  const status = [plan?.status, parsed.status, parsed.planStatus]
    .find((candidate): candidate is string => typeof candidate === "string" && candidate.trim().length > 0);
  const steps = Array.isArray(plan?.steps) ? plan.steps.length : undefined;
  return { id: id.trim(), objective: objective?.trim(), status, steps };
}

/** The console operation id for a plan decision. */
export function planOperation(decision: PlanDecision): string {
  return decision === "accept" ? "codex.plan.accept" : "codex.plan.reject";
}

/** Accept or reject one stored plan through the settings console API. */
export async function decidePlan(id: string, decision: PlanDecision): Promise<unknown> {
  const send = (token: string) =>
    fetch("/settings/api/manage", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { "X-Eidos-Token": token } : {}),
      },
      body: JSON.stringify({ id: planOperation(decision), args: { id } }),
    });

  let response = await send(adminToken());
  if (response.status === 401) {
    const token = askAdminToken().trim();
    if (token) response = await send(token);
  }
  const text = await response.text();
  let payload: unknown = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const message =
      isRecord(payload) && typeof payload.error === "string"
        ? payload.error
        : text || `HTTP ${response.status}`;
    throw new Error(message);
  }
  if (isRecord(payload) && typeof payload.error === "string" && payload.error) {
    throw new Error(payload.error);
  }
  return isRecord(payload) && "result" in payload ? payload.result : payload;
}
