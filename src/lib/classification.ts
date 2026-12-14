// The classification review queue's wire shapes and readings.
//
// The queue is not a new API surface: it is two operations the host already
// declares — `confidentiality.review` and `confidentiality.classify` — run
// through the console's own `api/manage` endpoint (lib/manage). This module
// keeps the contract in one place: the memory JSON a review answers with, the
// five level values the classifier accepts, and the small readings a row needs
// (a readable timestamp, a short id, the review marker among its tags). It lives
// in the shared layer because the people view reads the same queue to show what
// is known about a person.
//
// The JSON below mirrors `memory.Memory` in the eidos repository, whose values
// `confidentiality.review` returns. This repository never reads that source —
// the Go host embeds only the release zip — so the tests pin a local fixture of
// the documented shape instead (lib/classificationFixtures.ts).

import { confidentialityLevel, type ConfidentialityLevel } from "@/lib/confidentiality";
import { localeOf, type Lang } from "@/lib/i18n";
import { makeRunner, resultOf, type OperationRunner } from "@/lib/manage";

/** The operation that lists memories still awaiting classification. */
export const REVIEW_OPERATION = "confidentiality.review";

/** The operation that classifies one memory. Its argument names are the wire contract. */
export const CLASSIFY_OPERATION = "confidentiality.classify";

/** The tag the host puts on a memory that needs review. */
export const CLASSIFICATION_TAG = "needs-classification";

/** The Memory page's tab for the review queue (?tab=classification). */
export const CLASSIFICATION_TAB = "classification";

/**
 * One memory from `confidentiality.review`, normalized: the fields a row draws
 * are always present, even when the host omitted an optional one.
 */
export interface ReviewMemory {
  id: string;
  content: string;
  type: string;
  importance: number;
  tier: string;
  tags: string[];
  timestamp: string;
  salienceScore: number;
  /** The resolved level, or absent when the row carries none. `-1` is unset. */
  confidentiality?: number;
  /** The people this memory is about. */
  subjectRefs: string[];
  explicitConsentRequired: boolean;
}

/**
 * The level a stored value names, or undefined when it is unset or not one of
 * the five classified numbers. The scale itself is shared (lib/confidentiality),
 * so every page names a level the same way.
 */
export function levelOf(value: number | undefined): ConfidentialityLevel | undefined {
  const level = confidentialityLevel(value);
  return level.key === "unset" ? undefined : level;
}

/** The select's starting value: the row's current level, or blank. */
export function currentLevel(memory: Pick<ReviewMemory, "confidentiality">): string {
  const level = levelOf(memory.confidentiality);
  return level ? String(level.value) : "";
}

/** The number a select's value names, or undefined for the blank choice. */
export function levelValue(raw: string): number | undefined {
  if (raw.trim() === "") return undefined;
  const value = Number(raw);
  return levelOf(value) ? value : undefined;
}

/** Split a comma-separated subject list into the array the host expects. */
export function parseSubjects(raw: string): string[] {
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

/** The text a row's subject input starts with. */
export function subjectText(refs: readonly string[] | undefined): string {
  return (refs ?? []).join(", ");
}

/**
 * `confidentiality.classify`'s arguments, with the wire names unchanged. The
 * consent flag is always sent, because unchecking it must clear a stored floor;
 * an empty subject list is left out (the field is optional).
 */
export function classifyArgs(payload: ClassifyPayload): Record<string, unknown> {
  const args: Record<string, unknown> = {
    id: payload.id,
    confidentiality: payload.confidentiality,
    explicit_consent_required: payload.explicitConsentRequired === true,
  };
  const refs = parseSubjects((payload.subjectRefs ?? []).join(","));
  if (refs.length > 0) args.subject_refs = refs;
  return args;
}

/** One memory to classify, in the page's own words. */
export interface ClassifyPayload {
  id: string;
  confidentiality: number;
  /** The people this memory is about; sent as `subject_refs`. */
  subjectRefs?: readonly string[];
  /** The consent floor; sent as `explicit_consent_required`. */
  explicitConsentRequired?: boolean;
}

/**
 * The rows of a `confidentiality.review` answer. A missing result means an empty
 * queue; anything that is not a list is a contract break and is reported rather
 * than shown as "every memory is classified".
 */
export function reviewRows(result: unknown): ReviewMemory[] {
  if (result === null || result === undefined) return [];
  if (!Array.isArray(result)) {
    throw new Error("confidentiality.review returned no list of memories");
  }
  return result.map((row) => reviewRow(row));
}

function reviewRow(row: unknown): ReviewMemory {
  if (!row || typeof row !== "object") {
    throw new Error("confidentiality.review returned a malformed memory");
  }
  const value = row as Record<string, unknown>;
  if (typeof value.id !== "string" || value.id.trim() === "") {
    throw new Error("confidentiality.review returned a memory without an id");
  }
  return {
    id: value.id,
    content: text(value.content),
    type: text(value.type),
    importance: finite(value.importance) ?? 0,
    tier: text(value.tier),
    tags: strings(value.tags),
    timestamp: text(value.timestamp),
    salienceScore: finite(value.salienceScore) ?? 0,
    confidentiality: finite(value.confidentiality),
    subjectRefs: strings(value.subjectRefs),
    explicitConsentRequired: value.explicitConsentRequired === true,
  };
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}

function finite(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

/** Whether a classification level is stored. `0` (public) counts, `-1` does not. */
export function confidentialitySet(value: number | undefined): boolean {
  return value !== undefined && value >= 0;
}

/** The review marker among a row's tags, compared the way the host compares it. */
export function isReviewTag(tag: string): boolean {
  return tag.trim().toLowerCase() === CLASSIFICATION_TAG;
}

/** How many characters a card shows before offering "show full content". */
export const PREVIEW_CHARS = 280;

/** Whether a memory's content is long enough for the preview to need a toggle. */
export function contentNeedsExpansion(content: string, limit: number = PREVIEW_CHARS): boolean {
  return content.length > limit;
}

/** The visible prefix of a memory id: enough to recognize it, not a UUID in every row. */
export function shortId(id: string, length: number = 8): string {
  return id.length <= length ? id : `${id.slice(0, length)}…`;
}

/** A memory's timestamp in the page's language, or the raw value when unreadable. */
export function formatTimestamp(lang: Lang, value: string | undefined): string {
  const raw = (value ?? "").trim();
  if (raw === "") return "";
  const ms = Date.parse(raw);
  if (!Number.isFinite(ms)) return raw;
  return new Date(ms).toLocaleString(localeOf(lang), { dateStyle: "medium", timeStyle: "short" });
}

/** An error's message, verbatim, for the console's inline notices. */
export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/** Whether an operation list offers both halves of the review flow. */
export function hasClassification(operations: readonly { id: string }[]): boolean {
  const ids = new Set(operations.map((operation) => operation.id));
  return ids.has(REVIEW_OPERATION) && ids.has(CLASSIFY_OPERATION);
}

/**
 * The classification review queue through the operation runner. A result that
 * is not a list is an error, not an empty queue. The runner names the page that
 * asks, because settings and the people view are mounted at different paths.
 */
export async function reviewQueue(
  o: { signal?: AbortSignal } = {},
  run: OperationRunner = makeRunner("settings"),
): Promise<ReviewMemory[]> {
  const answer = await run(REVIEW_OPERATION, {}, o);
  return reviewRows(resultOf(answer));
}

/**
 * Classify one memory with `confidentiality.classify`. The argument names are
 * the wire contract (`id`, `confidentiality`, `subject_refs`,
 * `explicit_consent_required`) and are never renamed in the UI layer.
 */
export async function classify(
  payload: ClassifyPayload,
  o: { signal?: AbortSignal } = {},
  run: OperationRunner = makeRunner("settings"),
): Promise<unknown> {
  const answer = await run(CLASSIFY_OPERATION, classifyArgs(payload), o);
  return resultOf(answer);
}
