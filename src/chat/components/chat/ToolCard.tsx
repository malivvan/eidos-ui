import { useState } from "react";
import { Check, ChevronDown, Copy, Loader2 } from "lucide-react";

import { useNow } from "@chat/lib/useNow";
import { formatDurationSeconds, toolElapsedSeconds } from "@chat/lib/stats";
import { decidePlan, planFromToolOutput, type PlanDecision } from "@chat/lib/plan";
import type { ToolCall } from "@chat/lib/useEidosChat";

/** The argument keys a call is "about", most specific first. */
const SUBJECT_KEYS = ["cmd", "command", "path", "file", "query", "q", "url", "prompt", "input", "topic", "situation", "name", "task", "objective", "role"];

/** Trim a one-line summary of an argument to the width the head has room for. */
export function compactText(text: string, max = 90): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
}

/**
 * What a call is about, in one line: the one argument that names its subject
 * (the command, the path, the query), or the arguments themselves when nothing
 * does. The card keeps the full arguments in its body; this is the glance.
 */
export function toolSubject(args: string): string {
  const raw = (args || "").trim();
  if (!raw) return "";
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown> | null;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const key = SUBJECT_KEYS.find((name) => parsed[name]);
      const value = key ? parsed[key] : undefined;
      if (typeof value === "string" && value.trim()) return compactText(value);
      if (value !== undefined) return compactText(JSON.stringify(value));
    }
  } catch {
    /* arguments still streaming are not JSON yet: show them as they are */
  }
  return compactText(raw);
}

function lineCount(text: string): number {
  if (!text) return 0;
  return text.split("\n").length;
}

type Tone = "running" | "done";

/**
 * A tool call, as one compact action row.
 *
 * The port's card in Reasonix Studio's dense form: one line with the outcome
 * icon, the tool's name, the argument it is about, its line-count (or "args"
 * while running), a live seconds counter, the running/done badge, copy and
 * expand controls. The body opens while the call runs and folds when done
 * unless the reader toggled it themselves.
 */
export function ToolCard({ call }: { call: ToolCall }) {
  const [open, setOpen] = useState(false);
  const [touched, setTouched] = useState(false);
  const [copied, setCopied] = useState(false);
  const [planState, setPlanState] = useState<"idle" | "accept" | "reject" | "error">("idle");
  const [planError, setPlanError] = useState("");
  const now = useNow(!call.done);

  const expanded = touched ? open : !call.done;
  const tone: Tone = call.done ? "done" : "running";
  const subject = toolSubject(call.args);
  const output = call.result ?? "";
  const plan = call.done ? planFromToolOutput(call.name, output) : null;
  const decided =
    planState === "accept" || planState === "reject"
      ? planState
      : plan?.status === "accepted"
        ? "accept"
        : plan?.status === "rejected"
          ? "reject"
          : null;
  const meta = call.done
    ? output
      ? `${lineCount(output)} ${lineCount(output) === 1 ? "line" : "lines"}`
      : "no output"
    : "args";
  const elapsedSeconds = toolElapsedSeconds(call, now);
  const duration =
    call.startedAt && (!call.done || elapsedSeconds > 0)
      ? formatDurationSeconds(elapsedSeconds)
      : "";

  const decide = async (decision: PlanDecision) => {
    if (!plan) return;
    setPlanError("");
    setPlanState(decision);
    try {
      await decidePlan(plan.id, decision);
    } catch (err) {
      setPlanState("error");
      setPlanError(err instanceof Error ? err.message : String(err));
    }
  };

  const copy = async () => {
    const text = output || call.args;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      /* a refused clipboard is not a failure the conversation reports */
    }
  };

  return (
    <div
      className={`tool-card${expanded ? "" : " tool-card--collapsed"}`}
      data-tone={tone}
      data-state={call.done ? "done" : "running"}
    >
      <div
        className="tool-card__head"
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("button")) return;
          setTouched(true);
          setOpen(!expanded);
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          setTouched(true);
          setOpen(!expanded);
        }}
      >
        <span className={`tool-card__ico${tone === "running" ? " tool-card__spin" : ""}`}>
          <ToolIcon tone={tone} />
        </span>
        <span className="tool-card__title">
          <span className="tool-card__name">{call.name}</span>
          {subject ? <span className="tool-card__subject">{subject}</span> : null}
          <span className="tool-card__meta">{meta}</span>
          {duration ? <span className="tool-card__elapsed">{duration}</span> : null}
        </span>
        <span className="tool-card__badge">{tone}</span>
        <div className="tool-card__actions">
          <button
            type="button"
            className="tool-card__action"
            title={copied ? "Copied" : "Copy the call's output"}
            aria-label={copied ? "Copied" : "Copy the call's output"}
            onClick={() => void copy()}
          >
            {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
          </button>
          <span className="tool-card__chev" aria-hidden="true">
            <ChevronDown className="size-3" />
          </span>
        </div>
      </div>
      {expanded ? <div className="tool-card__body">{output || call.args}</div> : null}
      {plan ? (
        <div className="tool-card__plan" data-plan-id={plan.id}>
          <span className="tool-card__plan-objective">
            {plan.steps ? `${plan.steps} steps — ` : ""}
            {plan.objective || plan.id}
          </span>
          {decided ? (
            <span className="tool-card__badge">
              {decided === "accept" ? "accepted" : "rejected"}
            </span>
          ) : (
            <span className="tool-card__plan-actions">
              <button
                type="button"
                className="tool-card__action tool-card__action--text"
                onClick={() => void decide("accept")}
              >
                Accept plan
              </button>
              <button
                type="button"
                className="tool-card__action tool-card__action--text"
                onClick={() => void decide("reject")}
              >
                Reject
              </button>
            </span>
          )}
          {planState === "error" && planError ? <span className="tool-card__plan-error">{planError}</span> : null}
        </div>
      ) : null}
    </div>
  );
}

/** The outcome, in ten pixels: arriving, or arrived. */
function ToolIcon({ tone }: { tone: Tone }) {
  if (tone === "running") return <Loader2 className="size-2.5" aria-hidden="true" />;
  return <Check className="size-2.5" aria-hidden="true" />;
}
