// Which operations destroy data, and how hard the page makes them to arm.
//
// The host owns the operations, their arguments and what they do. This module
// owns exactly one policy: an operation whose effect removes data or
// irreversibly overwrites it is drawn only in Settings → Destructive Actions,
// behind friction scaled to its blast radius. Nothing here renames an
// operation, invents an argument or re-implements a host rule — the tier is a
// property of the page's surface, not of the wire call.

import type { ConsoleOperation } from "@/lib/manage";

/**
 * How much friction a destructive operation asks for before it runs.
 *
 *   confirm    a plain yes-popup: the blast radius is small or the data is
 *              recoverable, and one deliberate click is the right cost
 *   challenge  a typed phrase: the scope is large or blind, so the operator
 *              must reproduce something specific before the action arms
 */
export type DestructiveTier = "confirm" | "challenge";

/**
 * The destructive operations, and the tier each one is drawn at.
 *
 * The list is explicit rather than derived from a group or a verb, because the
 * host's schema carries no "destructive" flag and a page must not guess one
 * from an id. An operation that is not here is an ordinary write and keeps the
 * explicit-submit form it already has.
 *
 *   memory.delete             one memory's content, unrecoverable
 *   memory.curate (apply)     whichever memories a threshold selects, blind
 *   behavior.remove           one learned behavior, unrecoverable
 *   behavior.remove-param     one parameter of a behavior, unrecoverable
 *   wm.clear                  the whole working-memory slate
 *   lifeboat.flush            the crash-rescue checkpoint written at checkpoint
 *   proactive.discard_message one queued proactive message, lost
 */
export const DESTRUCTIVE_RULES = {
  "memory.delete": "challenge",
  "memory.curate": "challenge",
  "behavior.remove": "challenge",
  "behavior.remove-param": "challenge",
  "wm.clear": "confirm",
  "lifeboat.flush": "confirm",
  "proactive.discard_message": "confirm",
} as const satisfies Record<string, DestructiveTier>;

export type DestructiveOperationId = keyof typeof DESTRUCTIVE_RULES;

/** The one synthetic group the Destructive Actions section draws. */
export const DESTRUCTIVE_GROUP = "destructive-actions";

/**
 * Operations the page deliberately does not draw at all.
 *
 * `memory.clear` and `memory.prune` are retained here defensively so a host
 * that still declares either one never gets a control: "clear every memory"
 * and "prune by age or bytes" are whole-database operations no page-level
 * friction can make safe. The host no longer declares either console
 * operation (`memory.clear`'s underlying `ClearMemories` remains for the
 * recall bridge; `memory.prune` was retired), so they are drawn nowhere.
 */
export const REMOVED_OPERATION_IDS: ReadonlySet<string> = new Set(["memory.clear", "memory.prune"]);

/** Whether this release deliberately offers no control for the operation. */
export function isRemovedOperation(id: string): boolean {
  return REMOVED_OPERATION_IDS.has(id);
}

/** Whether this operation id is one the page protects. */
export function isDestructiveOperation(id: string): id is DestructiveOperationId {
  return Object.prototype.hasOwnProperty.call(DESTRUCTIVE_RULES, id);
}

/** The friction this operation asks for, or null for an ordinary write. */
export function destructiveTier(id: string): DestructiveTier | null {
  return isDestructiveOperation(id) ? DESTRUCTIVE_RULES[id] : null;
}

/**
 * The destructive operations the host actually offers, in the host's order.
 * A host that hides one (a feature that is off) simply does not offer it; the
 * page then draws no control for it rather than a broken one.
 */
export function destructiveOperations(operations: readonly ConsoleOperation[]): ConsoleOperation[] {
  return operations.filter((operation) => isDestructiveOperation(operation.id));
}

/**
 * Split a list of operations into the ones Destructive Actions owns and the
 * rest. The console draws the rest as generic forms and never draws a
 * destructive one that way; the Memory page uses the same split to leave a
 * destructive control to its one home.
 */
export function partitionDestructive<T extends Pick<ConsoleOperation, "id">>(
  operations: readonly T[],
): { destructive: T[]; rest: T[] } {
  const destructive: T[] = [];
  const rest: T[] = [];
  for (const operation of operations) {
    if (isDestructiveOperation(operation.id)) destructive.push(operation);
    else rest.push(operation);
  }
  return { destructive, rest };
}

/** The destructive operations this host does not offer, so the page can say so. */
export function missingDestructiveOperations(
  operations: readonly ConsoleOperation[],
): DestructiveOperationId[] {
  const offered = new Set(operations.map((operation) => operation.id));
  return (Object.keys(DESTRUCTIVE_RULES) as DestructiveOperationId[]).filter((id) => !offered.has(id));
}

// ---- the phrase that arms a destructive popup -----------------------------

/**
 * Every kind of Unicode whitespace, plus the zero-width characters a copy and
 * paste can carry invisibly. A phrase is compared after this collapses runs to
 * one space and trims the ends, so a non-breaking space or a tab cannot make a
 * correct answer look wrong (or a wrong one look right).
 */
const WHITESPACE = /[\s\u200B-\u200D\uFEFF]+/gu;

/** Collapse whitespace runs to one space and trim the ends. */
export function normalizePhrase(value: string): string {
  return value.replace(WHITESPACE, " ").trim();
}

/** Where a challenge phrase comes from: the content's head, all of it, or the id. */
export type ChallengeKind = "prefix" | "whole" | "id";

export interface Challenge {
  /** The exact text the operator must reproduce; matching ignores case. */
  phrase: string;
  kind: ChallengeKind;
  /** How many words of the content the phrase takes (0 for the id). */
  words: number;
}

/** How many words of a memory's content the delete challenge asks for. */
export const CHALLENGE_WORDS = 5;

/**
 * The phrase that arms deleting one memory: the first five words of what the
 * popup is showing. A memory with fewer than five words asks for all of them,
 * because a prefix that short would be no check at all; a memory with no content
 * asks for its id instead, because there is nothing else on screen to copy.
 */
export function challengeFor(content: string, id: string): Challenge {
  const normalized = normalizePhrase(content);
  if (!normalized) return { phrase: normalizePhrase(id), kind: "id", words: 0 };
  const words = normalized.split(" ");
  if (words.length < CHALLENGE_WORDS) return { phrase: normalized, kind: "whole", words: words.length };
  return { phrase: words.slice(0, CHALLENGE_WORDS).join(" "), kind: "prefix", words: CHALLENGE_WORDS };
}

/** The word a curate apply asks for; the dry run has already shown the scope. */
export const CURATE_PHRASE = "CURATE";

/**
 * The phrase a form's own values arm: every non-empty text value, in the host's
 * field order, joined by a space. A behavior removal asks for its key; a
 * parameter removal asks for the key and the parameter, because either one
 * alone would leave half the target unconfirmed. Booleans are configuration and
 * never part of the phrase.
 */
export function phraseFromValues(
  operation: Pick<ConsoleOperation, "fields">,
  values: Record<string, string | boolean>,
): string {
  const parts: string[] = [];
  for (const field of operation.fields ?? []) {
    const value = values[field.name];
    if (typeof value === "boolean") continue;
    const text = (value ?? "").trim();
    if (text) parts.push(text);
  }
  return normalizePhrase(parts.join(" "));
}

/**
 * Whether the typed text is exactly the phrase. Case is ignored and whitespace
 * is normalized; everything else is an exact match, so a partial answer or a
 * near miss never arms the action.
 */
export function meetsChallenge(typed: string, phrase: string): boolean {
  const want = normalizePhrase(phrase).toLocaleLowerCase();
  if (!want) return false;
  return normalizePhrase(typed).toLocaleLowerCase() === want;
}

// ---- the single-memory form's id check ------------------------------------

/** A canonical UUID, either case. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** What is wrong with a typed id: nothing yet, or a shape the host cannot mean. */
export type UuidIssue = "empty" | "format" | null;

/**
 * Whether the box holds a canonical UUID. This is a client-side format check
 * only: a well-formed id that names no memory is still resolved against the
 * host, and the popup says the lookup failed rather than inventing a record.
 */
export function uuidIssue(value: string): UuidIssue {
  const text = value.trim();
  if (!text) return "empty";
  return UUID.test(text) ? null : "format";
}

// ---- what a curate dry run says -------------------------------------------

/**
 * The count a `memory.curate` dry run reports, if the host's answer carries one.
 * The apply popup must show what would be affected before it arms; a dry run
 * that does not report a count is treated as a failed dry run by the caller,
 * because "some memories, maybe" is not a scope a person can consent to.
 */
export function dryRunCount(result: unknown): number | null {
  if (!result || typeof result !== "object") return null;
  const value = result as Record<string, unknown>;
  for (const key of ["matched", "count", "affected", "pruned"]) {
    const candidate = value[key];
    if (typeof candidate === "number" && Number.isFinite(candidate) && candidate >= 0) {
      return Math.trunc(candidate);
    }
  }
  return null;
}
