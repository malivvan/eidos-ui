import { describe, expect, it } from "vitest";

import { destructiveTier } from "./destructive";
import {
  asMemoryRecord,
  asMemoryRecords,
  curationGroupForHostGroup,
  curationGroupOf,
  filterMemories,
  isMemoryOperation,
  MEMORY_OPERATION_IDS,
  memoryCurationOperations,
  memoryOperations,
  memoryTags,
  memoryValues,
  mergeMemorySources,
  movedDestructiveGroup,
  type MemoryHit,
} from "./memory";

const A = {
  id: "mem-a",
  content: "Ada likes tea and keeps a running journal.",
  type: "event",
  importance: "high",
  tier: "hot",
  tags: ["food", "personal"],
  timestamp: "2026-11-30T10:00:00Z",
  salienceScore: 0.8,
  emotionalWeight: 0.2,
  confidentiality: 0.5,
  subjectRefs: ["ada"],
  explicitConsentRequired: true,
  grade: "asserted",
  authorId: "ada",
};

const B = {
  id: "mem-b",
  content: "The team retires the staging cluster on Friday.",
  type: "insight",
  importance: "low",
  tier: "cold",
  tags: ["work"],
  timestamp: "2026-12-02T10:00:00Z",
  salienceScore: 0.3,
  emotionalWeight: 0,
  confidentiality: -1,
  subjectRefs: ["leo"],
  explicitConsentRequired: false,
};

describe("memory records", () => {
  it("parses the host's full memory row", () => {
    const [row] = asMemoryRecords([A]);
    expect(row).toMatchObject({
      id: "mem-a",
      content: A.content,
      type: "event",
      importance: "high",
      tier: "hot",
      tags: ["food", "personal"],
      salienceScore: 0.8,
      emotionalWeight: 0.2,
      confidentiality: 0.5,
      subjectRefs: ["ada"],
      explicitConsentRequired: true,
      grade: "asserted",
      authorId: "ada",
    });
  });

  it("skips a row without an id and tolerates missing optional fields", () => {
    expect(asMemoryRecords([A, { content: "no id" }, null])).toHaveLength(1);
    const [row] = asMemoryRecords([{ id: "x", content: "plain" }]);
    expect(row).toMatchObject({
      id: "x",
      content: "plain",
      confidentiality: -1,
      emotionalWeight: 0,
      subjectRefs: [],
      explicitConsentRequired: false,
    });
  });

  it("treats no answer as empty and a non-list as a contract break", () => {
    expect(asMemoryRecords(null)).toEqual([]);
    expect(() => asMemoryRecords({ memories: [] })).toThrow("no list of memories");
  });

  it("parses the single record memory.get answers with", () => {
    expect(asMemoryRecord(A)).toMatchObject({
      id: "mem-a",
      content: A.content,
      confidentiality: 0.5,
      explicitConsentRequired: true,
    });
    expect(asMemoryRecord({ content: "no id" })).toBeNull();
    expect(asMemoryRecord(null)).toBeNull();
    expect(asMemoryRecord("a string")).toBeNull();
  });

  it("merges the queues by id, review winning", () => {
    const rows = mergeMemorySources(asMemoryRecords([A]), asMemoryRecords([A, B]));
    expect(rows.map((row) => [row.id, row.source])).toEqual([
      ["mem-a", "review"],
      ["mem-b", "pending"],
    ]);
  });
});

describe("memory filters", () => {
  const rows: MemoryHit[] = mergeMemorySources(asMemoryRecords([A]), asMemoryRecords([B]));
  const ids = (filtered: MemoryHit[]) => filtered.map((row) => row.id);

  it("matches content, tags, subject ids and memory id", () => {
    expect(ids(filterMemories(rows, { query: "likes tea" }))).toEqual(["mem-a"]);
    expect(ids(filterMemories(rows, { query: "work" }))).toEqual(["mem-b"]);
    expect(ids(filterMemories(rows, { query: "ada" }))).toEqual(["mem-a"]);
    expect(ids(filterMemories(rows, { query: "mem-b" }))).toEqual(["mem-b"]);
  });

  it("matches type, tier, importance and tag", () => {
    expect(ids(filterMemories(rows, { type: "insight" }))).toEqual(["mem-b"]);
    expect(ids(filterMemories(rows, { tier: "cold" }))).toEqual(["mem-b"]);
    expect(ids(filterMemories(rows, { importance: "high" }))).toEqual(["mem-a"]);
    expect(ids(filterMemories(rows, { tag: "food" }))).toEqual(["mem-a"]);
  });

  it("matches confidentiality, including the unset marker", () => {
    expect(ids(filterMemories(rows, { confidentiality: "0.5" }))).toEqual(["mem-a"]);
    expect(ids(filterMemories(rows, { confidentiality: "-1" }))).toEqual(["mem-b"]);
  });

  it("matches a time range and a subject", () => {
    expect(ids(filterMemories(rows, { from: Date.parse("2026-12-01T00:00:00Z") }))).toEqual(["mem-b"]);
    expect(ids(filterMemories(rows, { to: Date.parse("2026-12-01T00:00:00Z") }))).toEqual(["mem-a"]);
    expect(ids(filterMemories(rows, { subject: "ada" }))).toEqual(["mem-a"]);
  });

  it("sorts newest first", () => {
    expect(ids(filterMemories(rows, {}))).toEqual(["mem-b", "mem-a"]);
  });

  it("offers distinct values and tags", () => {
    expect(memoryValues(rows, "type")).toEqual(["event", "insight"]);
    expect(memoryValues(rows, "tier")).toEqual(["cold", "hot"]);
    expect(memoryValues(rows, "importance")).toEqual(["high", "low"]);
    expect(memoryTags(rows)).toEqual(["food", "personal", "work"]);
  });
});

describe("the operation map", () => {
  it("claims the memory, episode, knowledge, behavior, conflict and state operations", () => {
    expect(isMemoryOperation({ id: "memory.pending" })).toBe(true);
    expect(isMemoryOperation({ id: "behavior.decide" })).toBe(true);
    expect(isMemoryOperation({ id: "proactive.schedule" })).toBe(true);
    expect(isMemoryOperation({ id: "confidentiality.classify" })).toBe(true);
    expect(isMemoryOperation({ id: "confidentiality.review" })).toBe(true);
    expect(isMemoryOperation({ id: "confidentiality.bulkDefault" })).toBe(true);
    expect(isMemoryOperation({ id: "settings.save.memory" })).toBe(false);
    // A removal is not this page's operation: Settings → Destructive Actions
    // owns every control that destroys data, and two are not offered at all.
    for (const id of [
      "memory.delete",
      "memory.curate",
      "memory.clear",
      "memory.prune",
      "behavior.remove",
      "behavior.remove-param",
      "wm.clear",
      "lifeboat.flush",
      "proactive.discard_message",
    ]) {
      expect(isMemoryOperation({ id })).toBe(false);
      expect(MEMORY_OPERATION_IDS.has(id)).toBe(false);
    }
    expect(MEMORY_OPERATION_IDS.has("settings.save.memory")).toBe(false);
  });

  it("filters a host schema in its order", () => {
    const operations = [
      { id: "identity.update", group: "identity", label: "Identity" },
      { id: "memory.remember", group: "memory", label: "Remember" },
      { id: "conflict.resolve", group: "conflicts", label: "Resolve" },
      { id: "wm.clear", group: "recovery", label: "Clear" },
      { id: "memory.clear", group: "memory", label: "Clear all" },
      { id: "memory.prune", group: "memory", label: "Prune" },
      { id: "settings.save.memory", group: "Memory & sessions", label: "Save" },
    ];
    expect(memoryOperations(operations).map((operation) => operation.id)).toEqual([
      "memory.remember",
      "conflict.resolve",
    ]);
  });

  it("groups curation by human intent and leaves the write/detail forms out", () => {
    expect(curationGroupOf("memory.accept")).toBe("review");
    expect(curationGroupOf("episode.archive")).toBe("curate");
    expect(curationGroupOf("knowledge.learn")).toBe("knowledge");
    expect(curationGroupOf("conflict.detect")).toBe("conflicts");
    expect(curationGroupOf("behavior.decide")).toBe("behavior");
    expect(curationGroupOf("reflect.run")).toBe("maintenance");

    const groups = memoryCurationOperations([
      { id: "memory.remember", group: "memory", label: "Remember" },
      { id: "memory.update", group: "memory", label: "Update" },
      { id: "memory.pending", group: "memory", label: "Pending" },
      { id: "memory.accept", group: "memory", label: "Accept" },
      { id: "conflict.resolve", group: "conflicts", label: "Resolve" },
    ]);
    expect(groups.review.map((operation) => operation.id)).toEqual(["memory.accept"]);
    expect(groups.conflicts.map((operation) => operation.id)).toEqual(["conflict.resolve"]);
    expect(groups.curate).toEqual([]);
  });
});

describe("controls that left curation for Destructive Actions", () => {
  it("maps each moved control to the group it used to sit in", () => {
    expect(movedDestructiveGroup("memory.curate")).toBe("curate");
    expect(movedDestructiveGroup("behavior.remove")).toBe("behavior");
    expect(movedDestructiveGroup("behavior.remove-param")).toBe("behavior");
    expect(movedDestructiveGroup("wm.clear")).toBe("maintenance");
    expect(movedDestructiveGroup("lifeboat.flush")).toBe("maintenance");
    expect(movedDestructiveGroup("proactive.discard_message")).toBe("maintenance");
    // memory.delete was a memory's own action, not a group's; nothing in the
    // curation view has to explain it.
    expect(movedDestructiveGroup("memory.delete")).toBeNull();
    expect(movedDestructiveGroup("behavior.decide")).toBeNull();
  });

  it("keeps conflict decisions as ordinary explicit-submit writes", () => {
    const groups = memoryCurationOperations([
      { id: "conflict.accept", group: "conflicts", label: "Accept" },
      { id: "conflict.reject", group: "conflicts", label: "Reject" },
    ]);
    expect(groups.conflicts.map((operation) => operation.id)).toEqual(["conflict.accept", "conflict.reject"]);
    // Demotion pin: a recorded decision is auditable through history, so it is
    // an ordinary write, not a destructive one.
    expect(destructiveTier("conflict.accept")).toBeNull();
    expect(destructiveTier("conflict.reject")).toBeNull();
  });
});

describe("curation deep links", () => {
  it("maps an old Settings group to the closest curation group", () => {
    expect(curationGroupForHostGroup("review")).toBe("review");
    expect(curationGroupForHostGroup("memory")).toBe("curate");
    expect(curationGroupForHostGroup("episode")).toBe("curate");
    expect(curationGroupForHostGroup("knowledge")).toBe("knowledge");
    expect(curationGroupForHostGroup("conflicts")).toBe("conflicts");
    expect(curationGroupForHostGroup("behavior")).toBe("behavior");
    expect(curationGroupForHostGroup("opinion")).toBe("behavior");
    expect(curationGroupForHostGroup("reflect")).toBe("maintenance");
  });
});
