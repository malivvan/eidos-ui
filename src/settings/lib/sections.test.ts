import { describe, expect, it } from "vitest";

import type { ConsoleOperation } from "@/lib/manage";
import {
  firstSectionWithContent,
  isMovedOperation,
  sectionForKey,
  sectionOfGroup,
  sectionsFor,
  visibleOperations,
} from "./sections";

const op = (id: string, group: string): ConsoleOperation => ({ id, group, label: id });

const HOST: ConsoleOperation[] = [
  op("identity.update", "identity"),
  op("rel.meet", "relationships"),
  op("rel.interpersonal.set", "relationships"),
  op("consent.grant", "confidentiality"),
  op("confidentiality.review", "confidentiality"),
  op("confidentiality.classify", "confidentiality"),
  op("confidentiality.bulkDefault", "confidentiality"),
  op("memory.remember", "memory"),
  op("settings.get", "settings"),
  op("settings.save.sharing", "Sharing"),
  op("settings.save.models", "Models"),
];

describe("what left the console", () => {
  it("moves relationships, consent and the sharing knob", () => {
    expect(isMovedOperation(op("rel.meet", "relationships"))).toBe(true);
    expect(isMovedOperation(op("rel.unknown", "somewhere"))).toBe(true);
    expect(isMovedOperation(op("consent.grant", "confidentiality"))).toBe(true);
    expect(isMovedOperation(op("settings.save.sharing", "Sharing"))).toBe(true);
    expect(isMovedOperation(op("settings.save.models", "Models"))).toBe(false);
    expect(isMovedOperation(op("confidentiality.review", "confidentiality"))).toBe(false);
  });

  it("keeps the operations the console still owns", () => {
    expect(visibleOperations(HOST).map((operation) => operation.id)).toEqual([
      "identity.update",
      "confidentiality.review",
      "confidentiality.classify",
      "confidentiality.bulkDefault",
      "memory.remember",
      "settings.get",
      "settings.save.models",
    ]);
  });
});

describe("section placement", () => {
  it("places the host's groups in the four sections", () => {
    expect(sectionOfGroup("identity")).toBe("identity");
    expect(sectionOfGroup("Models")).toBe("identity");
    expect(sectionOfGroup("Server")).toBe("identity");
    expect(sectionOfGroup("confidentiality")).toBe("sharing");
    expect(sectionOfGroup("relationships")).toBe("sharing");
    expect(sectionOfGroup("memory")).toBe("memory");
    expect(sectionOfGroup("Memory & sessions")).toBe("memory");
    expect(sectionOfGroup("something-new")).toBe("memory");
  });

  it("reads both section links and the console's old group links", () => {
    expect(sectionForKey("identity")).toBe("identity");
    expect(sectionForKey("classification")).toBe("sharing");
    expect(sectionForKey("relationships")).toBe("sharing");
    expect(sectionForKey("appearance")).toBe("appearance");
    expect(sectionForKey("memory")).toBe("memory");
    expect(sectionForKey("")).toBeNull();
  });
});

describe("the section contents", () => {
  it("places groups in host order and gives the review queue its own block", () => {
    const sections = sectionsFor(HOST, { classification: true });
    expect(sections.identity.map((block) => block.group)).toEqual(["identity", "settings", "Models"]);
    expect(sections.sharing.map((block) => block.group)).toEqual(["confidentiality", "classification"]);
    expect(sections.sharing[0]?.operations.map((operation) => operation.id)).toEqual([
      "confidentiality.bulkDefault",
    ]);
    expect(sections.sharing[1]).toMatchObject({ group: "classification", classification: true, operations: [] });
    expect(sections.memory.map((block) => block.group)).toEqual(["memory"]);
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

  it("draws no heading for a group emptied by the move", () => {
    const sections = sectionsFor([op("rel.meet", "relationships")], { classification: false });
    expect(sections.identity).toEqual([]);
    expect(sections.sharing).toEqual([]);
    expect(sections.memory).toEqual([]);
  });

  it("places the review queue in Sharing & Consent wherever the host grouped it", () => {
    const sections = sectionsFor(
      [op("confidentiality.review", "queue"), op("confidentiality.classify", "queue")],
      { classification: true },
    );
    expect(sections.sharing).toEqual([{ group: "classification", operations: [], classification: true }]);
    expect(sections.memory).toEqual([]);
  });

  it("opens the first section with content, falling back to appearance", () => {
    expect(firstSectionWithContent(sectionsFor(HOST, { classification: true }))).toBe("identity");
    const onlyMemory = sectionsFor([op("memory.remember", "memory")], { classification: false });
    expect(firstSectionWithContent(onlyMemory)).toBe("memory");
    expect(firstSectionWithContent(sectionsFor([], { classification: false }))).toBe("appearance");
  });
});
