// The memory page's record shape, readings and operation map.
//
// The host's memory operations are the only memory surface: there is no
// general "list memories" route. What the page can list is the classification
// review queue (`confidentiality.review`) and the pending extraction queue
// (`memory.pending`); both answer with `memory.Memory` rows. One memory can be
// read by id with `memory.get`, whose answer is a single bare `memory.Memory`
// (read-only; an unknown id is a rejected lookup). This module parses both
// shapes, merges the queues without inventing data, and keeps the operation ids
// this page owns in one place. `memory.delete` is deliberately absent: a
// removal is drawn only by Settings → Destructive Actions (lib/destructive).

import { confidentialityNumber } from "@/lib/confidentiality";
import { isRemovedOperation } from "@/lib/destructive";
import type { ConsoleOperation } from "@/lib/manage";

export type MemorySource = "review" | "pending";

/** One memory as the host sends it, with the fields the page draws. */
export interface MemoryRecord {
  id: string;
  content: string;
  type: string;
  importance: string;
  tier: string;
  tags: string[];
  timestamp: string;
  salienceScore: number;
  emotionalWeight: number;
  confidentiality: number;
  subjectRefs: string[];
  explicitConsentRequired: boolean;
  grade?: string;
  gradeWhy?: string;
  authorId?: string;
}

/** A memory plus the queue it came from. */
export interface MemoryHit extends MemoryRecord {
  source: MemorySource;
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function finite(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}

function bool(value: unknown): boolean {
  return value === true;
}

/**
 * One memory row, normalized. A value that is not an object, or carries no id,
 * is not a record: it yields null rather than a row that could blank the page.
 */
export function asMemoryRecord(row: unknown): MemoryRecord | null {
  if (!row || typeof row !== "object") return null;
  const value = row as Record<string, unknown>;
  const id = text(value.id).trim();
  if (!id) return null;
  return {
    id,
    content: text(value.content),
    type: text(value.type),
    importance: text(value.importance),
    tier: text(value.tier),
    tags: strings(value.tags),
    timestamp: text(value.timestamp),
    salienceScore: finite(value.salienceScore) ?? 0,
    emotionalWeight: finite(value.emotionalWeight) ?? 0,
    confidentiality: finite(value.confidentiality) ?? -1,
    subjectRefs: strings(value.subjectRefs),
    explicitConsentRequired: bool(value.explicitConsentRequired),
    grade: text(value.grade) || undefined,
    gradeWhy: text(value.gradeWhy) || undefined,
    authorId: text(value.authorId) || undefined,
  };
}

/**
 * The rows of a memory list. A missing result is an empty list; anything that
 * is not a list is a contract break. A row that `asMemoryRecord` rejects is
 * skipped rather than allowed to blank the page.
 */
export function asMemoryRecords(result: unknown): MemoryRecord[] {
  if (result === null || result === undefined) return [];
  if (!Array.isArray(result)) throw new Error("the host returned no list of memories");
  const out: MemoryRecord[] = [];
  for (const row of result) {
    const record = asMemoryRecord(row);
    if (record) out.push(record);
  }
  return out;
}

/**
 * The review queue and pending extractions, one row per id. A row present in
 * both is the review queue's: it has been classified at least once, and the
 * pending queue is the narrower reading.
 */
export function mergeMemorySources(review: readonly MemoryRecord[], pending: readonly MemoryRecord[]): MemoryHit[] {
  const seen = new Set<string>();
  const out: MemoryHit[] = [];
  for (const row of review) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    out.push({ ...row, source: "review" });
  }
  for (const row of pending) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    out.push({ ...row, source: "pending" });
  }
  return out;
}

export interface MemoryFilter {
  query?: string;
  type?: string;
  tier?: string;
  importance?: string;
  tag?: string;
  /** "all", a confidentiality value as text ("-1" is unset). */
  confidentiality?: string;
  /** Unix milliseconds, inclusive. */
  from?: number;
  /** Unix milliseconds, inclusive. */
  to?: number;
  /** A profile id or node id the memory is about. */
  subject?: string;
}

function parsedTime(value: string): number | undefined {
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : undefined;
}

/** The rows the filters keep, newest first. */
export function filterMemories(rows: readonly MemoryHit[], filter: MemoryFilter): MemoryHit[] {
  const query = (filter.query ?? "").trim().toLowerCase();
  const type = filter.type ?? "all";
  const tier = filter.tier ?? "all";
  const importance = filter.importance ?? "all";
  const tag = (filter.tag ?? "all").trim().toLowerCase();
  const confidentiality = filter.confidentiality ?? "all";
  const subject = (filter.subject ?? "").trim();
  const out: MemoryHit[] = [];
  for (const row of rows) {
    if (query) {
      const haystack = [row.content, row.id, ...row.tags, ...row.subjectRefs].join(" ").toLowerCase();
      if (!haystack.includes(query)) continue;
    }
    if (type !== "all" && row.type !== type) continue;
    if (tier !== "all" && row.tier !== tier) continue;
    if (importance !== "all" && row.importance !== importance) continue;
    if (tag !== "all" && !row.tags.some((value) => value.trim().toLowerCase() === tag)) continue;
    if (confidentiality !== "all" && confidentialityNumber(row.confidentiality) !== confidentiality) continue;
    if (subject && !row.subjectRefs.includes(subject)) continue;
    if (filter.from !== undefined || filter.to !== undefined) {
      const at = parsedTime(row.timestamp);
      if (at === undefined) continue;
      if (filter.from !== undefined && at < filter.from) continue;
      if (filter.to !== undefined && at > filter.to) continue;
    }
    out.push(row);
  }
  return out.sort((a, b) => {
    const at = parsedTime(a.timestamp) ?? 0;
    const bt = parsedTime(b.timestamp) ?? 0;
    return bt - at || a.id.localeCompare(b.id);
  });
}

/** The distinct values a filter offers, in a stable order. */
export function memoryValues(rows: readonly MemoryRecord[], key: "type" | "tier" | "importance"): string[] {
  return [...new Set(rows.map((row) => row[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

export function memoryTags(rows: readonly MemoryRecord[]): string[] {
  return [...new Set(rows.flatMap((row) => row.tags).filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

// ---- what left Settings for this page -------------------------------------

/**
 * Every operation the Memory page owns. The list is explicit rather than
 * derived from a group name, because the configuration forms share group words
 * ("Embeddings", "Conflicts", "Memory & sessions") and must stay in Settings.
 */
export const MEMORY_OPERATION_IDS: ReadonlySet<string> = new Set([
  "memory.remember",
  "memory.update",
  "memory.pending",
  "memory.accept",
  "memory.reject",
  "confidentiality.review",
  "confidentiality.classify",
  "confidentiality.bulkDefault",
  "episode.record",
  "episode.archive",
  "episode.restore",
  "episode.connect",
  "episode.lesson",
  "knowledge.learn",
  "opinion.opine",
  "behavior.decide",
  "behavior.evidence",
  "behavior.hypothesize",
  "behavior.failure",
  "behavior.param",
  "conflict.detect",
  "conflict.resolve",
  "conflict.propose",
  "conflict.accept",
  "conflict.reject",
  "embed.backfill",
  "reflect.run",
  "cache.reset",
  "lifeboat.checkpoint",
  "lifeboat.write",
  "wm.note",
  "wm.set",
  "action.log",
  "action.show",
  "proactive.cancel_reminder",
  "proactive.decisions",
  "proactive.messages",
  "proactive.presence",
  "proactive.reminders",
  "proactive.schedule",
]);

export function isMemoryOperation(operation: Pick<ConsoleOperation, "id">): boolean {
  return MEMORY_OPERATION_IDS.has(operation.id);
}

/** The memory operations a host's schema still declares, in its order. */
export function memoryOperations(operations: readonly ConsoleOperation[]): ConsoleOperation[] {
  return operations.filter((operation) => isMemoryOperation(operation) && !isRemovedOperation(operation.id));
}

export type MemoryCurationGroup = "review" | "curate" | "knowledge" | "conflicts" | "behavior" | "maintenance";

export const MEMORY_CURATION_GROUPS: readonly MemoryCurationGroup[] = [
  "review",
  "curate",
  "knowledge",
  "conflicts",
  "behavior",
  "maintenance",
];

/**
 * The curation group an old Settings group or a deep link should open. A
 * curation key opens itself; an operation's host group is mapped to the
 * closest human-intent group.
 */
export function curationGroupForHostGroup(group: string): MemoryCurationGroup {
  const key = group.trim().toLowerCase();
  if ((MEMORY_CURATION_GROUPS as readonly string[]).includes(key)) return key as MemoryCurationGroup;
  if (key === "knowledge") return "knowledge";
  if (key === "conflicts") return "conflicts";
  if (key === "behavior" || key === "opinion") return "behavior";
  if (key === "episode" || key === "memory") return "curate";
  return "maintenance";
}

/**
 * The curation group a destructive control used to sit in. The Memory page
 * draws no control for any of these ids any more (lib/destructive owns them);
 * the group uses this map to point at Settings → Destructive Actions instead of
 * pretending the operation never existed.
 *
 * memory.delete is deliberately absent: it was a memory's own action, not a
 * curation group's, so nothing in the curation view has to explain its move.
 */
const MOVED_DESTRUCTIVE_GROUPS: Record<string, MemoryCurationGroup> = {
  "memory.curate": "curate",
  "behavior.remove": "behavior",
  "behavior.remove-param": "behavior",
  "wm.clear": "maintenance",
  "lifeboat.flush": "maintenance",
  "proactive.discard_message": "maintenance",
};

/** The curation group a control moved out of, or null when it never lived here. */
export function movedDestructiveGroup(id: string): MemoryCurationGroup | null {
  return MOVED_DESTRUCTIVE_GROUPS[id] ?? null;
}

/** Which human-intent group a curation operation belongs to. */
export function curationGroupOf(id: string): MemoryCurationGroup {
  if (id === "memory.accept" || id === "memory.reject" || id === "confidentiality.bulkDefault") return "review";
  if (id === "knowledge.learn") return "knowledge";
  if (id.startsWith("conflict.")) return "conflicts";
  if (id === "opinion.opine" || id.startsWith("behavior.")) return "behavior";
  if (id.startsWith("episode.")) return "curate";
  if (id === "embed.backfill") return "curate";
  return "maintenance";
}

/**
 * The curation forms, grouped by intent. The write compose (`memory.remember`)
 * and the selected-memory edit (`memory.update`) are drawn on their own
 * surfaces, and `memory.pending` is the list the review section already shows,
 * so none of those become a second generic form here. `memory.delete` is not
 * this page's operation at all: it lives in Settings → Destructive Actions.
 */
export function memoryCurationOperations(
  operations: readonly ConsoleOperation[],
): Record<MemoryCurationGroup, ConsoleOperation[]> {
  const out: Record<MemoryCurationGroup, ConsoleOperation[]> = {
    review: [],
    curate: [],
    knowledge: [],
    conflicts: [],
    behavior: [],
    maintenance: [],
  };
  for (const operation of memoryOperations(operations)) {
    if (
      operation.id === "memory.remember" ||
      operation.id === "memory.update" ||
      operation.id === "memory.pending" ||
      operation.id === "confidentiality.review" ||
      operation.id === "confidentiality.classify"
    ) {
      continue;
    }
    out[curationGroupOf(operation.id)].push(operation);
  }
  return out;
}
