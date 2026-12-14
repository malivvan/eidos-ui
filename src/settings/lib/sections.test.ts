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
  op("settings.save.models", "models"),
  op("settings.save.memory", "Memory & sessions"),
  op("settings.save.embeddings", "Embeddings"),
];

describe("what left the console", () => {
  it("moves relationships, consent, the sharing knob and every memory/confidentiality operation", () => {
    expect(isMovedOperation(op("rel.meet", "relationships"))).toBe(true);
    expect(isMovedOperation(op("rel.unknown", "somewhere"))).toBe(true);
    expect(isMovedOperation(op("consent.grant", "confidentiality"))).toBe(true);
    expect(isMovedOperation(op("settings.save.sharing", "Sharing"))).toBe(true);
    expect(isMovedOperation(op("memory.remember", "memory"))).toBe(true);
    expect(isMovedOperation(op("episode.archive", "episode"))).toBe(true);
    expect(isMovedOperation(op("embed.backfill", "embeddings"))).toBe(true);
    expect(isMovedOperation(op("confidentiality.review", "confidentiality"))).toBe(true);
    expect(isMovedOperation(op("confidentiality.classify", "confidentiality"))).toBe(true);
    expect(isMovedOperation(op("confidentiality.bulkDefault", "confidentiality"))).toBe(true);
    expect(isMovedOperation(op("settings.save.models", "models"))).toBe(false);
    expect(isMovedOperation(op("settings.save.memory", "Memory & sessions"))).toBe(false);
    expect(isMovedOperation(op("settings.save.embeddings", "Embeddings"))).toBe(false);
  });

  it("keeps the operations the console still owns", () => {
    expect(visibleOperations(HOST).map((operation) => operation.id)).toEqual([
      "identity.update",
      "settings.get",
      "settings.save.models",
      "settings.save.memory",
      "settings.save.embeddings",
    ]);
  });
});

describe("section placement", () => {
  it("names the four sections in rail order, Models after Identity", () => {
    expect(SETTINGS_SECTIONS).toEqual(["identity", "models", "appearance", "destructive"]);
  });

  it("places the host's groups in the configuration sections", () => {
    expect(sectionOfGroup("identity")).toBe("identity");
    expect(sectionOfGroup("models")).toBe("models");
    expect(sectionOfGroup("Models")).toBe("models");
    expect(sectionOfGroup("Server")).toBe("identity");
    expect(sectionOfGroup("something-new")).toBe("identity");
  });

  it("sends old memory, classification and people tabs to their feature homes", () => {
    expect(movedTarget("memory")).toBe("memory");
    expect(movedTarget("episode")).toBe("memory");
    expect(movedTarget("conflicts")).toBe("memory");
    expect(movedTarget("embeddings")).toBe("memory");
    expect(movedTarget("classification")).toBe("memory");
    expect(movedTarget("confidentiality")).toBe("memory");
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
    expect(sectionForKey("models")).toBe("models");
    expect(sectionForKey("appearance")).toBe("appearance");
    expect(sectionForKey("destructive")).toBe("destructive");
    expect(sectionForKey("classification")).toBeNull();
    expect(sectionForKey("memory")).toBeNull();
    expect(sectionForKey("relationships")).toBeNull();
    expect(sectionForKey("")).toBeNull();
  });
});

describe("the section contents", () => {
  it("places the host's groups in order, with Models in its own section", () => {
    const sections = sectionsFor(HOST);
    expect(sections.identity.map((block) => block.group)).toEqual([
      "identity",
      "settings",
      "Memory & sessions",
      "Embeddings",
    ]);
    expect(sections.models.map((block) => block.group)).toEqual(["models"]);
    expect(sections.models[0]?.operations.map((operation) => operation.id)).toEqual(["settings.save.models"]);
    expect(sections.appearance).toEqual([]);
  });

  it("never draws an operation this release deliberately removed", () => {
    const sections = sectionsFor(
      [op("memory.clear", "memory"), op("memory.prune", "memory"), op("identity.update", "identity")],
    );
    const drawn = [...sections.identity, ...sections.models, ...sections.destructive].flatMap((block) =>
      block.operations.map((operation) => operation.id),
    );
    expect(drawn).toEqual(["identity.update"]);
    expect(visibleOperations([op("memory.clear", "memory")])).toEqual([]);
  });

  it("collects the destructive operations in their own section, in host order", () => {
    const sections = sectionsFor([
      op("wm.clear", "recovery"),
      op("memory.delete", "memory"),
      op("lifeboat.flush", "lifeboat"),
      op("proactive.discard_message", "proactive"),
    ]);
    expect(sections.destructive).toHaveLength(1);
    expect(sections.destructive[0]?.group).toBe("destructive-actions");
    expect(sections.destructive[0]?.operations.map((operation) => operation.id)).toEqual([
      "wm.clear",
      "memory.delete",
      "lifeboat.flush",
      "proactive.discard_message",
    ]);
    expect(sections.identity).toEqual([]);
    expect(sections.models).toEqual([]);
  });

  it("draws no heading for a group emptied by the move", () => {
    const sections = sectionsFor([op("rel.meet", "relationships")]);
    expect(sections.identity).toEqual([]);
    expect(sections.models).toEqual([]);
  });

  it("opens the first section with content, falling back to appearance", () => {
    expect(firstSectionWithContent(sectionsFor(HOST))).toBe("identity");
    expect(firstSectionWithContent(sectionsFor([op("settings.save.models", "models")]))).toBe("models");
    const onlyModels = sectionsFor([op("settings.save.models", "models"), op("identity.update", "identity")]);
    expect(firstSectionWithContent(onlyModels)).toBe("identity");
    expect(sectionsFor([op("rel.meet", "relationships")]).destructive).toEqual([]);
    const onlyMemory = sectionsFor([op("memory.remember", "memory")]);
    expect(firstSectionWithContent(onlyMemory)).toBe("appearance");
    expect(firstSectionWithContent(sectionsFor([]))).toBe("appearance");
  });
});
