// The settings console's four sections, and which host groups belong to each.
//
// The host still declares operations and their groups; this module is the one
// place that says where a group is drawn and which operations have left the
// console for a feature home. Nothing here validates or renames an operation:
// the host's schema remains the contract, and a group this page does not know
// falls into Memory rather than disappearing.

import { CLASSIFICATION_TAB, CLASSIFY_OPERATION, REVIEW_OPERATION } from "@/lib/classification";
import type { ConsoleOperation } from "@/lib/manage";

export type SettingsSection = "identity" | "sharing" | "memory" | "appearance";

/** The rail's order. */
export const SETTINGS_SECTIONS: readonly SettingsSection[] = ["identity", "sharing", "memory", "appearance"];

/** The groups that belong to Identity. Everything else but Sharing is Memory. */
const IDENTITY_GROUPS = new Set(["identity", "models", "server", "settings", "system"]);

/** The groups that belong to Sharing & Consent. */
const SHARING_GROUPS = new Set(["confidentiality", "consent", "sharing", "relationships", "classification"]);

/**
 * Operations that left the console for their feature home. They are not
 * stubbed or linked here: the People view owns every one of them now.
 *
 *   rel.*                       People operations / trust edges
 *   consent.*                   the consent panel on the People roster
 *   settings.save.sharing       the sharing-policy card on the People roster
 *
 * The whole `relationships` group is filtered even if a host renames an
 * operation, and the `Sharing` group is filtered because its only knob is the
 * interpersonal auto-accept policy.
 */
export const MOVED_OPERATION_IDS: ReadonlySet<string> = new Set([
  "rel.meet",
  "rel.interact",
  "rel.note",
  "rel.forget",
  "rel.interpersonal.list",
  "rel.interpersonal.set",
  "rel.interpersonal.remove",
  "rel.interpersonal.accept",
  "rel.interpersonal.reject",
  "consent.list",
  "consent.grant",
  "consent.revoke",
  "settings.save.sharing",
]);

const MOVED_GROUPS = new Set(["relationships", "sharing"]);

function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Whether an operation has moved to a feature home and must not be drawn here. */
export function isMovedOperation(operation: Pick<ConsoleOperation, "id" | "group">): boolean {
  const group = normalize(operation.group);
  if (MOVED_GROUPS.has(group)) return true;
  if (MOVED_OPERATION_IDS.has(operation.id)) return true;
  return operation.id.startsWith("rel.") || operation.id.startsWith("consent.");
}

/** The operations the console still owns, in the host's order. */
export function visibleOperations(operations: readonly ConsoleOperation[]): ConsoleOperation[] {
  return operations.filter((operation) => !isMovedOperation(operation));
}

/** Which section a host group is drawn in. Unknown groups join Memory. */
export function sectionOfGroup(group: string): SettingsSection {
  const key = normalize(group);
  if (IDENTITY_GROUPS.has(key)) return "identity";
  if (SHARING_GROUPS.has(key)) return "sharing";
  return "memory";
}

/** The section a deep link names: a section, a host group, or the queue's old tab. */
export function sectionForKey(key: string): SettingsSection | null {
  const name = normalize(key);
  if (!name) return null;
  if ((SETTINGS_SECTIONS as readonly string[]).includes(name)) return name as SettingsSection;
  if (name === CLASSIFICATION_TAB) return "sharing";
  return sectionOfGroup(name);
}

/** One host group's operations, or the classification queue's own block. */
export interface SettingsBlock {
  /** The host's group, or CLASSIFICATION_TAB for the review queue. */
  group: string;
  operations: ConsoleOperation[];
  /** Whether this block is the review queue's page-owned editor. */
  classification?: boolean;
}

export type SettingsSections = Record<SettingsSection, SettingsBlock[]>;

export interface SectionsOptions {
  /** Whether the host offers both operations the review queue needs. */
  classification: boolean;
}

/**
 * The host's operations, grouped and placed. Groups keep the host's order;
 * the classification block follows the confidentiality group it belongs to.
 * A group left with no operations (the consent-only part of confidentiality,
 * for instance) is not drawn at all, so no heading points at nothing.
 */
export function sectionsFor(
  operations: readonly ConsoleOperation[],
  options: SectionsOptions,
): SettingsSections {
  const out: SettingsSections = { identity: [], sharing: [], memory: [], appearance: [] };
  const visible = visibleOperations(operations);
  const ordered: Array<{ group: string; operations: ConsoleOperation[] }> = [];
  const index = new Map<string, { group: string; operations: ConsoleOperation[] }>();

  for (const operation of visible) {
    const group = operation.group || "other";
    let block = index.get(group);
    if (!block) {
      block = { group, operations: [] };
      index.set(group, block);
      ordered.push(block);
    }
    block.operations.push(operation);
  }

  for (const block of ordered) {
    const operationsInBlock = block.operations.filter((operation) => {
      if (!options.classification) return true;
      // The review queue's page-owned editor stands for these two operations;
      // drawing the generic forms too would be a second classification path.
      return operation.id !== REVIEW_OPERATION && operation.id !== CLASSIFY_OPERATION;
    });
    if (operationsInBlock.length > 0) {
      out[sectionOfGroup(block.group)].push({ group: block.group, operations: operationsInBlock });
    }
  }

  // The queue is its own editor wherever the host grouped its two operations,
  // so it is placed once in Sharing & Consent rather than under the group.
  if (options.classification) {
    out.sharing.push({ group: CLASSIFICATION_TAB, operations: [], classification: true });
  }

  return out;
}

/** The first section that has something for the operator; Appearance always does. */
export function firstSectionWithContent(sections: SettingsSections): SettingsSection {
  for (const section of SETTINGS_SECTIONS) {
    if (section === "appearance" || sections[section].length > 0) return section;
  }
  return "appearance";
}
