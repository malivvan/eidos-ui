// The people view's wire shapes, operations and readings.
//
// The view invents no endpoint. A person is a graph node the cortex API already
// draws (a profile-backed `person:<id>` node, or an `entity:<key>` node the
// brain kept from an older profile); the trust edges between people are the
// console's `rel.interpersonal.*` operations; consent is `consent.list`; the
// sharing policy is `settings.get` / `settings.save.sharing`; and the memories
// that mention someone come from the classification review queue
// (`confidentiality.review`, which carries `subjectRefs`). Everything here is
// pure or a thin call through an OperationRunner, so the rules are testable
// without a DOM or a network (Decision 15).

import type { ReviewMemory } from "./classification";
import type { Node } from "./cortex-types";
import { resultOf, type ConsoleOperation, type ManageOptions, type OperationRunner } from "./manage";

// ---- the interpersonal edge (profile.Interpersonal on the host) ----------

/** Every kind the host accepts, in the order the select offers them. */
export const INTERPERSONAL_KINDS = [
  "partner",
  "family",
  "friend",
  "colleague",
  "acquaintance",
  "other",
] as const;

export type InterpersonalKind = (typeof INTERPERSONAL_KINDS)[number];

/** The kinds the companion may never self-accept, whatever their trust. */
export const OPERATOR_GATED_KINDS: readonly string[] = ["partner", "family"];

/** The highest trust a companion-inferred edge may reach while self-accepting. */
export const MAX_AUTO_TRUST = 0.5;

export interface InterpersonalEdge {
  a: string;
  b: string;
  kind: string;
  trust: number;
  /** Declared by the operator; the companion can never overwrite it. */
  explicit: boolean;
  /** Proposed by the companion. */
  inferred: boolean;
  /** Inferred and not yet accepted. */
  pending: boolean;
  /** RFC 3339, the host's own clock. */
  updatedAt: string;
}

export type Authority = "operator" | "companion" | "pending" | "none";

/** Who stands behind an edge. An inferred edge is the companion's proposal. */
export function authorityOf(edge: InterpersonalEdge | null | undefined): Authority {
  if (!edge) return "none";
  if (edge.explicit) return "operator";
  if (edge.pending) return "pending";
  if (edge.inferred) return "companion";
  // An edge neither explicit nor inferred was written by the operator path.
  return "operator";
}

/** Partner, family and trust above the auto-accept ceiling are operator-only. */
export function operatorGated(edge: Pick<InterpersonalEdge, "kind" | "trust">): boolean {
  return OPERATOR_GATED_KINDS.includes(edge.kind) || edge.trust > MAX_AUTO_TRUST;
}

/** Whether the companion could have accepted this edge without the operator. */
export function companionMaySelfAccept(edge: InterpersonalEdge): boolean {
  return edge.inferred && !edge.explicit && !operatorGated(edge);
}

/**
 * The authority a person's edges add up to: an operator declaration outranks a
 * waiting proposal, which outranks a companion-inferred edge taken as read.
 */
export function aggregateAuthority(edges: readonly InterpersonalEdge[]): Authority {
  if (edges.some((edge) => edge.explicit)) return "operator";
  if (edges.some((edge) => edge.pending)) return "pending";
  if (edges.some((edge) => edge.inferred)) return "companion";
  return edges.length > 0 ? "operator" : "none";
}

// ---- wire parsing --------------------------------------------------------

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function finite(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function bool(value: unknown): boolean {
  return value === true;
}

function clampTrust(value: unknown): number {
  const n = finite(value) ?? 0;
  return Math.min(1, Math.max(0, n));
}

/**
 * The rows of `rel.interpersonal.list`. A missing result is an empty list; a
 * result that is not a list is a contract break. A row that does not name two
 * distinct people is skipped rather than allowed to blank the page.
 */
export function asInterpersonalEdges(result: unknown): InterpersonalEdge[] {
  if (result === null || result === undefined) return [];
  if (!Array.isArray(result)) throw new Error("rel.interpersonal.list returned no list of edges");
  const edges: InterpersonalEdge[] = [];
  for (const row of result) {
    if (!row || typeof row !== "object") continue;
    const value = row as Record<string, unknown>;
    const a = text(value.a).trim();
    const b = text(value.b).trim();
    if (!a || !b || a === b) continue;
    const kind = text(value.kind).trim() || "other";
    edges.push({
      a,
      b,
      kind,
      trust: clampTrust(value.trust),
      explicit: bool(value.explicit),
      inferred: bool(value.inferred),
      pending: bool(value.pending),
      updatedAt: text(value.updatedAt),
    });
  }
  return edges;
}

// ---- consent records (projected into memory rows by the host) -------------

export interface ConsentRecord {
  id: string;
  subject: string;
  listener: string;
  scope: string;
  granted: boolean;
  /** RFC 3339 from the memory's timestamp. */
  at: string;
  subjectRefs: string[];
  confidentiality?: number;
  explicitConsentRequired: boolean;
  /** The memory's own deterministic line, kept for auditability. */
  content: string;
}

/** The deterministic form the host writes: consent|subject|listener|scope|verdict. */
export function parseConsentContent(content: string): { subject: string; listener: string; scope: string; granted: boolean } | null {
  const parts = content.split("|");
  if (parts.length !== 5 || parts[0] !== "consent") return null;
  const subject = (parts[1] ?? "").trim();
  const listener = (parts[2] ?? "").trim();
  const scope = (parts[3] ?? "").trim();
  const verdict = (parts[4] ?? "").trim();
  if (!subject || !listener || !scope) return null;
  if (verdict !== "granted" && verdict !== "revoked") return null;
  return { subject, listener, scope, granted: verdict === "granted" };
}

/**
 * The consent records in a `consent.list` answer. The host sends memories; a
 * memory whose content is not a consent line is skipped, not rendered as a
 * half-understood record.
 */
export function asConsentRecords(result: unknown): ConsentRecord[] {
  if (result === null || result === undefined) return [];
  if (!Array.isArray(result)) throw new Error("consent.list returned no list of records");
  const records: ConsentRecord[] = [];
  for (const row of result) {
    if (!row || typeof row !== "object") continue;
    const value = row as Record<string, unknown>;
    const content = text(value.content);
    const parsed = parseConsentContent(content);
    if (!parsed) continue;
    const id = text(value.id);
    if (!id) continue;
    const refs = Array.isArray(value.subjectRefs)
      ? value.subjectRefs.filter((ref): ref is string => typeof ref === "string")
      : [];
    records.push({
      id,
      ...parsed,
      at: text(value.timestamp),
      subjectRefs: refs,
      confidentiality: finite(value.confidentiality),
      explicitConsentRequired: bool(value.explicitConsentRequired),
      content,
    });
  }
  return records;
}

/** The records that name one person, either as the subject or the listener. */
export function consentsFor(records: readonly ConsentRecord[], profileId: string | null): ConsentRecord[] {
  if (!profileId) return [];
  return records.filter((record) => record.subject === profileId || record.listener === profileId);
}

// ---- the sharing policy (settings.get / settings.save.sharing) ------------

export interface SharingView {
  /** Whether the host exposed the knob at all. */
  available: boolean;
  /** The stored value; null when it is not exposed or not readable. */
  autoAccept: boolean | null;
  note?: string;
}

/**
 * The auto-accept flag out of a `settings.get` answer. The host sends every
 * knob's value as text and a secret as "", so the boolean is read from "true".
 * A settings answer without the knob is "not exposed", not "off".
 */
export function asSharingView(result: unknown): SharingView {
  if (!result || typeof result !== "object") return { available: false, autoAccept: null };
  const value = result as { values?: unknown; note?: unknown };
  if (!value.values || typeof value.values !== "object") return { available: false, autoAccept: null };
  const raw = (value.values as Record<string, unknown>).interpersonalAutoAccept;
  if (raw === undefined) return { available: false, autoAccept: null };
  return {
    available: true,
    autoAccept: raw === true || raw === "true",
    note: text(value.note),
  };
}

// ---- operations ----------------------------------------------------------

/**
 * The profile operations that moved out of the Settings console. The
 * interpersonal edge operations are handled by the dedicated edge editors; these
 * four have no custom editor and are drawn with the shared generic form.
 */
export const PROFILE_OPERATION_IDS: ReadonlySet<string> = new Set([
  "rel.meet",
  "rel.interact",
  "rel.note",
  "rel.forget",
]);

/** The moved profile operations a host's schema still declares, in its order. */
export function peopleOperations(operations: readonly ConsoleOperation[]): ConsoleOperation[] {
  return operations.filter((operation) => PROFILE_OPERATION_IDS.has(operation.id));
}

function result(answer: Awaited<ReturnType<OperationRunner>>): unknown {
  return resultOf(answer);
}

export async function listInterpersonal(run: OperationRunner, o: ManageOptions = {}): Promise<InterpersonalEdge[]> {
  return asInterpersonalEdges(result(await run("rel.interpersonal.list", {}, o)));
}

export async function setInterpersonal(
  run: OperationRunner,
  edge: { a: string; b: string; kind: string; trust: number },
  o: ManageOptions = {},
): Promise<InterpersonalEdge | null> {
  const answer = await run(
    "rel.interpersonal.set",
    { a: edge.a, b: edge.b, kind: edge.kind, trust: edge.trust },
    o,
  );
  const parsed = asInterpersonalEdges([result(answer)]);
  return parsed[0] ?? null;
}

export async function removeInterpersonal(run: OperationRunner, a: string, b: string, o: ManageOptions = {}) {
  return result(await run("rel.interpersonal.remove", { a, b }, o));
}

export async function acceptInterpersonal(run: OperationRunner, a: string, b: string, o: ManageOptions = {}) {
  return result(await run("rel.interpersonal.accept", { a, b }, o));
}

export async function rejectInterpersonal(run: OperationRunner, a: string, b: string, o: ManageOptions = {}) {
  return result(await run("rel.interpersonal.reject", { a, b }, o));
}

/** Fold one profile into another and retire the source. */
export async function mergePerson(run: OperationRunner, from: string, into: string, o: ManageOptions = {}) {
  return result(await run("rel.merge", { from, into }, o));
}

export async function listConsents(run: OperationRunner, o: ManageOptions = {}): Promise<ConsentRecord[]> {
  return asConsentRecords(result(await run("consent.list", {}, o)));
}

export async function grantConsent(
  run: OperationRunner,
  input: { subject: string; listener: string; scope: string },
  o: ManageOptions = {},
) {
  return result(await run("consent.grant", { ...input }, o));
}

export async function revokeConsent(
  run: OperationRunner,
  input: { subject: string; listener: string; scope: string },
  o: ManageOptions = {},
) {
  return result(await run("consent.revoke", { ...input }, o));
}

export async function readSharing(run: OperationRunner, o: ManageOptions = {}): Promise<SharingView> {
  return asSharingView(result(await run("settings.get", {}, o)));
}

/** Save one knob. The host reads `interpersonalAutoAccept` by name. */
export async function saveSharing(run: OperationRunner, autoAccept: boolean, o: ManageOptions = {}) {
  return result(await run("settings.save.sharing", { interpersonalAutoAccept: autoAccept }, o));
}

// ---- people from the graph ------------------------------------------------

/** The node types the profile store projects a person as. */
const PERSON_TYPES = new Set(["human", "agent", "entity", "person"]);

/** Whether a graph node is a person the page can show. The companion is not one of its people. */
export function isPersonNode(node: Pick<Node, "id" | "type">): boolean {
  const type = node.type.trim().toLowerCase();
  if (type === "companion") return false;
  return PERSON_TYPES.has(type);
}

/** The profile id a graph node carries, when its id is the profile-keyed form. */
export function profileIdOfNode(node: Pick<Node, "id"> | string): string | null {
  const id = typeof node === "string" ? node : node.id;
  return id.startsWith("person:") ? id.slice("person:".length) : null;
}

/** The graph node id a profile id projects as (brain.personNodeID). */
export function nodeIdOfProfile(profileId: string): string {
  return `person:${profileId}`;
}

/** The people in a graph payload, in the graph's own order. */
export function personNodes(nodes: readonly Pick<Node, "id" | "label" | "type">[]): Pick<Node, "id" | "label" | "type">[] {
  return nodes.filter((node) => isPersonNode(node));
}

/** A person's stable key in the roster: the node id when known, else the profile id. */
export function personKey(nodeId: string | null, profileId: string | null): string {
  return nodeId ?? (profileId ? `profile:${profileId}` : "");
}

// ---- the roster ----------------------------------------------------------

export interface PersonNodeInput {
  id: string;
  label: string;
  type: string;
}

export interface PersonRow {
  key: string;
  nodeId: string | null;
  profileId: string | null;
  name: string;
  type: string;
  edges: InterpersonalEdge[];
  /** The distinct kinds on this person's edges, in the select's order. */
  kinds: string[];
  maxTrust: number | null;
  /** The trust on the most recently updated edge. */
  currentTrust: number | null;
  authority: Authority;
  pendingCount: number;
  /** Any edge that needs the operator's hand (partner/family or > 0.5). */
  gated: boolean;
  graphDegree: number;
  /** The host exposes no last-interaction read; null is "not available". */
  lastInteraction: string | null;
}

function emptyRow(nodeId: string | null, profileId: string | null, name: string, type: string, degree: number): PersonRow {
  return {
    key: personKey(nodeId, profileId),
    nodeId,
    profileId,
    name,
    type,
    edges: [],
    kinds: [],
    maxTrust: null,
    currentTrust: null,
    authority: "none",
    pendingCount: 0,
    gated: false,
    graphDegree: degree,
    lastInteraction: null,
  };
}

function kindOrder(kind: string): number {
  const index = INTERPERSONAL_KINDS.indexOf(kind as InterpersonalKind);
  return index === -1 ? INTERPERSONAL_KINDS.length : index;
}

function sortKinds(kinds: Iterable<string>): string[] {
  return [...new Set(kinds)].sort((a, b) => kindOrder(a) - kindOrder(b) || a.localeCompare(b));
}

function mostRecent(edges: readonly InterpersonalEdge[]): InterpersonalEdge | null {
  let best: InterpersonalEdge | null = null;
  for (const edge of edges) {
    if (!best) {
      best = edge;
      continue;
    }
    if (edge.updatedAt !== best.updatedAt) {
      if (edge.updatedAt > best.updatedAt) best = edge;
    } else if (edge.trust > best.trust) {
      best = edge;
    }
  }
  return best;
}

/**
 * One row per person, from the graph's people and the interpersonal edges. A
 * profile that has an edge but no node still gets a row, named by its id: the
 * page would rather show an unresolved person than silently drop an edge. An
 * edge is attached to both of its ends, because it says something about both.
 */
export function buildRoster(
  nodes: readonly PersonNodeInput[],
  edges: readonly InterpersonalEdge[],
  degree: (nodeId: string) => number = () => 0,
): PersonRow[] {
  const rows = new Map<string, PersonRow>();
  const byProfile = new Map<string, string>();
  for (const node of nodes) {
    const profileId = profileIdOfNode(node.id);
    const row = emptyRow(node.id, profileId, node.label || node.id, node.type, degree(node.id));
    rows.set(row.key, row);
    if (profileId) byProfile.set(profileId, row.key);
  }

  for (const edge of edges) {
    for (const self of [edge.a, edge.b]) {
      const key = byProfile.get(self) ?? `profile:${self}`;
      let row = rows.get(key);
      if (!row) {
        row = emptyRow(null, self, self, "", 0);
        rows.set(key, row);
      }
      row.edges.push(edge);
    }
  }

  for (const row of rows.values()) {
    row.kinds = sortKinds(row.edges.map((edge) => edge.kind));
    row.maxTrust = row.edges.length > 0 ? Math.max(...row.edges.map((edge) => edge.trust)) : null;
    row.currentTrust = mostRecent(row.edges)?.trust ?? null;
    row.authority = aggregateAuthority(row.edges);
    row.pendingCount = row.edges.filter((edge) => edge.pending).length;
    row.gated = row.edges.some((edge) => operatorGated(edge));
  }
  return [...rows.values()];
}

/**
 * The people that can take part in a merge: every row with a profile id, in a
 * stable name order. A node without a profile id (an unbound entity) cannot be
 * addressed by rel.merge, so it is not offered as a source or a survivor.
 */
export function mergeCandidates(rows: readonly PersonRow[]): PersonRow[] {
  return rows
    .filter((row) => !!row.profileId)
    .sort((a, b) => a.name.localeCompare(b.name) || a.key.localeCompare(b.key));
}

/** The kinds present across a roster, for the filter's choices. */
export function rosterKinds(rows: readonly PersonRow[]): string[] {
  return sortKinds(rows.flatMap((row) => row.kinds));
}

export type AuthorityFilter = "all" | Authority;

export interface RosterFilter {
  query?: string;
  authority?: AuthorityFilter;
  kind?: string;
}

/** Name, profile id and node id all match the text filter. */
export function filterRoster(rows: readonly PersonRow[], filter: RosterFilter): PersonRow[] {
  const query = (filter.query ?? "").trim().toLowerCase();
  const authority = filter.authority ?? "all";
  const kind = filter.kind ?? "all";
  return rows.filter((row) => {
    if (query) {
      const haystack = [row.name, row.profileId ?? "", row.nodeId ?? ""].join(" ").toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    if (authority !== "all" && row.authority !== authority) return false;
    if (kind !== "all" && !row.kinds.includes(kind)) return false;
    return true;
  });
}

export type RosterSort = "name" | "trust" | "edges" | "last";
export type SortDirection = "asc" | "desc";

function compareRows(a: PersonRow, b: PersonRow, key: RosterSort): number {
  switch (key) {
    case "trust":
      return (a.maxTrust ?? -1) - (b.maxTrust ?? -1);
    case "edges":
      return a.edges.length - b.edges.length;
    case "last":
      // The host exposes no last interaction, so this orders by name; the
      // column stays sortable and says why the value is a dash.
      return 0;
    default:
      return a.name.localeCompare(b.name);
  }
}

/** A copy sorted by one column; the name is always the tie-break. */
export function sortRoster(rows: readonly PersonRow[], key: RosterSort, direction: SortDirection = "asc"): PersonRow[] {
  const sign = direction === "desc" ? -1 : 1;
  return [...rows].sort((a, b) => {
    const primary = compareRows(a, b, key);
    if (primary !== 0) return sign * primary;
    return a.name.localeCompare(b.name) || a.key.localeCompare(b.key);
  });
}

/** A trust value as the page writes it: two decimals, from 0.00 to 1.00. */
export function formatTrust(value: number | null): string {
  return value === null ? "—" : value.toFixed(2);
}

/** Whether a name is the companion's placeholder rather than one the person gave. */
export function isProposedName(name: string): boolean {
  return name.trim().toLowerCase().startsWith("anonymous");
}

/** The review-queue memories whose subjectRefs name this person. */
export function memoriesFor(memories: readonly ReviewMemory[], profileId: string | null, nodeId: string | null = null): ReviewMemory[] {
  const refs = [profileId, nodeId].filter((ref): ref is string => !!ref);
  if (refs.length === 0) return [];
  return memories.filter((memory) => memory.subjectRefs.some((ref) => refs.includes(ref)));
}
