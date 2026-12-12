import { describe, expect, it } from "vitest";

import type { ConsoleOperation } from "@/lib/manage";
import {
  firstSectionWithContent,
  isMovedOperation,
  movedTarget,
  sectionForKey,
  sectionOfGroup,
  sectionsFor,
  SETTINGS_SECTIONS,
  visibleOperations,
} from "./sections";

const op = (id: string, group: string): ConsoleOperation => ({ id, group, label: id });

const HOST: ConsoleOperation[] = [
  op("identity.update", "identity"),
  op("rel.meet", "relationships"),
  op("consent.grant", "confidentiality"),
  op("confidentiality.review", "confidentiality"),
  op("confidentiality.classify", "confidentiality"),
  op("confidentiality.bulkDefault", "confidentiality"),
  op("memory.remember", "memory"),
  op("episode.archive", "episode"),
  op("embed.backfill", "embeddings"),
  op("settings.get", "settings"),
  op("settings.save.sharing", "Sharing"),
  op("settings.save.models", "Models"),
  op("settings.save.memory", "Memory & sessions"),
  op("settings.save.embeddings", "Embeddings"),
];

describe("what left the console", () => {
  it("moves relationships, consent, the sharing knob and every memory operation", () => {
    expect(isMovedOperation(op("rel.meet", "relationships"))).toBe(true);
    expect(isMovedOperation(op("rel.unknown", "somewhere"))).toBe(true);
    expect(isMovedOperation(op("consent.grant", "confidentiality"))).toBe(true);
    expect(isMovedOperation(op("settings.save.sharing", "Sharing"))).toBe(true);
    expect(isMovedOperation(op("memory.remember", "memory"))).toBe(true);
    expect(isMovedOperation(op("episode.archive", "episode"))).toBe(true);
    expect(isMovedOperation(op("embed.backfill", "embeddings"))).toBe(true);
    expect(isMovedOperation(op("settings.save.models", "Models"))).toBe(false);
    expect(isMovedOperation(op("settings.save.memory", "Memory & sessions"))).toBe(false);
    expect(isMovedOperation(op("settings.save.embeddings", "Embeddings"))).toBe(false);
    expect(isMovedOperation(op("confidentiality.review", "confidentiality"))).toBe(false);
  });

  it("keeps the operations the console still owns", () => {
    expect(visibleOperations(HOST).map((operation) => operation.id)).toEqual([
      "identity.update",
      "confidentiality.review",
      "confidentiality.classify",
      "confidentiality.bulkDefault",
      "settings.get",
      "settings.save.models",
      "settings.save.memory",
      "settings.save.embeddings",
    ]);
  });
});

describe("section placement", () => {
  it("names the four sections in rail order, Destructive Actions last", () => {
    expect(SETTINGS_SECTIONS).toEqual(["identity", "sharing", "appearance", "destructive"]);
  });

  it("places the host's groups in the three configuration sections", () => {
    expect(sectionOfGroup("identity")).toBe("identity");
    expect(sectionOfGroup("Models")).toBe("identity");
    expect(sectionOfGroup("Server")).toBe("identity");
    expect(sectionOfGroup("confidentiality")).toBe("sharing");
    expect(sectionOfGroup("relationships")).toBe("sharing");
    expect(sectionOfGroup("memory")).toBe("identity");
    expect(sectionOfGroup("Memory & sessions")).toBe("identity");
    expect(sectionOfGroup("something-new")).toBe("identity");
  });

  it("sends old memory and people tabs to their feature homes", () => {
    expect(movedTarget("memory")).toBe("memory");
    expect(movedTarget("episode")).toBe("memory");
    expect(movedTarget("conflicts")).toBe("memory");
    expect(movedTarget("embeddings")).toBe("memory");
    expect(movedTarget("relationships")).toBe("people");
    expect(movedTarget("sharing")).toBe("people");
    expect(movedTarget("Sharing")).toBe("people");
    expect(movedTarget("consent")).toBe("people");
    expect(movedTarget("Embeddings")).toBeNull();
    expect(movedTarget("Conflicts")).toBeNull();
    expect(movedTarget("Memory & sessions")).toBeNull();
    expect(movedTarget("identity")).toBeNull();
  });

  it("reads surviving section links and leaves moved tabs to the card", () => {
    expect(sectionForKey("identity")).toBe("identity");
    expect(sectionForKey("classification")).toBe("sharing");
    expect(sectionForKey("appearance")).toBe("appearance");
    expect(sectionForKey("destructive")).toBe("destructive");
    expect(sectionForKey("memory")).toBeNull();
    expect(sectionForKey("relationships")).toBeNull();
    expect(sectionForKey("")).toBeNull();
  });
});

describe("the section contents", () => {
  it("places groups in host order and gives the review queue its own block", () => {
    const sections = sectionsFor(HOST, { classification: true });
    expect(sections.identity.map((block) => block.group)).toEqual([
      "identity",
      "settings",
      "Models",
      "Memory & sessions",
      "Embeddings",
    ]);
    expect(sections.sharing.map((block) => block.group)).toEqual(["confidentiality", "classification"]);
    expect(sections.sharing[0]?.operations.map((operation) => operation.id)).toEqual([
      "confidentiality.bulkDefault",
    ]);
    expect(sections.sharing[1]).toMatchObject({ group: "classification", classification: true, operations: [] });
    expect(sections.appearance).toEqual([]);
  });

  it("keeps the generic classification forms when the review queue is not offered", () => {
    const sections = sectionsFor(HOST, { classification: false });
    expect(sections.sharing.map((block) => block.group)).toEqual(["confidentiality"]);
    expect(sections.sharing[0]?.operations.map((operation) => operation.id)).toEqual([
      "confidentiality.review",
      "confidentiality.classify",
      "confidentiality.bulkDefault",
    ]);
  });

  it("never draws an operation this release deliberately removed", () => {
    const sections = sectionsFor(
      [op("memory.clear", "memory"), op("memory.prune", "memory"), op("identity.update", "identity")],
      { classification: false },
    );
    const drawn = [...sections.identity, ...sections.sharing, ...sections.destructive].flatMap((block) =>
      block.operations.map((operation) => operation.id),
    );
    expect(drawn).toEqual(["identity.update"]);
    expect(visibleOperations([op("memory.clear", "memory")])).toEqual([]);
  });

  it("collects the destructive operations in their own section, in host order", () => {
    const sections = sectionsFor(
      [
        op("wm.clear", "recovery"),
        op("memory.delete", "memory"),
        op("lifeboat.flush", "lifeboat"),
        op("proactive.discard_message", "proactive"),
      ],
      { classification: false },
    );
    expect(sections.destructive).toHaveLength(1);
    expect(sections.destructive[0]?.group).toBe("destructive-actions");
    expect(sections.destructive[0]?.operations.map((operation) => operation.id)).toEqual([
      "wm.clear",
      "memory.delete",
      "lifeboat.flush",
      "proactive.discard_message",
    ]);
    expect(sections.identity).toEqual([]);
    expect(sections.sharing).toEqual([]);
  });

  it("draws no heading for a group emptied by the move", () => {
    const sections = sectionsFor([op("rel.meet", "relationships")], { classification: false });
    expect(sections.identity).toEqual([]);
    expect(sections.sharing).toEqual([]);
  });

  it("places the review queue in Sharing & Consent wherever the host grouped it", () => {
    const sections = sectionsFor(
      [op("confidentiality.review", "queue"), op("confidentiality.classify", "queue")],
      { classification: true },
    );
    expect(sections.sharing).toEqual([{ group: "classification", operations: [], classification: true }]);
    expect(sections.identity).toEqual([]);
  });

  it("opens the first section with content, falling back to appearance", () => {
    expect(firstSectionWithContent(sectionsFor(HOST, { classification: true }))).toBe("identity");
    // Appearance always has the theme and language controls, so it is chosen
    // before the destructive section even when that one is populated.
    expect(sectionsFor(HOST, { classification: false }).destructive).toEqual([]);
    const onlyMemory = sectionsFor([op("memory.remember", "memory")], { classification: false });
    expect(firstSectionWithContent(onlyMemory)).toBe("appearance");
    expect(firstSectionWithContent(sectionsFor([], { classification: false }))).toBe("appearance");
  });
});
