import { describe, expect, it } from "vitest";

import type { ConsoleOperation } from "@/lib/manage";
import {
  CHALLENGE_WORDS,
  CURATE_PHRASE,
  challengeFor,
  DESTRUCTIVE_GROUP,
  DESTRUCTIVE_RULES,
  destructiveOperations,
  destructiveTier,
  dryRunCount,
  isDestructiveOperation,
  meetsChallenge,
  missingDestructiveOperations,
  normalizePhrase,
  partitionDestructive,
  phraseFromValues,
  REMOVED_OPERATION_IDS,
  isRemovedOperation,
  uuidIssue,
} from "./destructive";

const op = (id: string, group = "memory"): ConsoleOperation => ({ id, group, label: id });

describe("which operations are destructive, and at what friction", () => {
  it("puts every protected operation behind a popup, and none of them behind a plain form", () => {
    expect(destructiveTier("memory.delete")).toBe("challenge");
    expect(destructiveTier("memory.curate")).toBe("challenge");
    expect(destructiveTier("behavior.remove")).toBe("challenge");
    expect(destructiveTier("behavior.remove-param")).toBe("challenge");
    expect(destructiveTier("wm.clear")).toBe("confirm");
    expect(destructiveTier("lifeboat.flush")).toBe("confirm");
    expect(destructiveTier("proactive.discard_message")).toBe("confirm");
  });

  it("leaves ordinary writes and reads alone", () => {
    for (const id of [
      "memory.remember",
      "memory.update",
      "memory.accept",
      "memory.reject",
      "conflict.accept",
      "conflict.reject",
      "cache.reset",
      "episode.archive",
      "confidentiality.classify",
    ]) {
      expect(isDestructiveOperation(id)).toBe(false);
      expect(destructiveTier(id)).toBeNull();
    }
    expect(isDestructiveOperation("")).toBe(false);
    expect(isDestructiveOperation("toString")).toBe(false);
  });

  it("has one rule per protected id and no inherited keys", () => {
    expect(Object.keys(DESTRUCTIVE_RULES).sort()).toEqual([
      "behavior.remove",
      "behavior.remove-param",
      "lifeboat.flush",
      "memory.curate",
      "memory.delete",
      "proactive.discard_message",
      "wm.clear",
    ]);
    expect(DESTRUCTIVE_GROUP).toBe("destructive-actions");
  });

  it("keeps the host's order and drops what the host does not offer", () => {
    const offered = [
      op("identity.update", "identity"),
      op("wm.clear"),
      op("memory.remember"),
      op("memory.delete"),
      op("lifeboat.flush"),
    ];
    expect(destructiveOperations(offered).map((operation) => operation.id)).toEqual([
      "wm.clear",
      "memory.delete",
      "lifeboat.flush",
    ]);
    expect(missingDestructiveOperations(offered)).toEqual([
      "memory.curate",
      "behavior.remove",
      "behavior.remove-param",
      "proactive.discard_message",
    ]);
    expect(missingDestructiveOperations([])).toHaveLength(7);
  });

  it("splits a page's operations without reordering either half", () => {
    const offered = [
      op("memory.delete"),
      op("memory.remember"),
      op("lifeboat.flush"),
      op("memory.update"),
      op("wm.clear"),
    ];
    const split = partitionDestructive(offered);
    expect(split.destructive.map((operation) => operation.id)).toEqual([
      "memory.delete",
      "lifeboat.flush",
      "wm.clear",
    ]);
    expect(split.rest.map((operation) => operation.id)).toEqual(["memory.remember", "memory.update"]);
    expect(partitionDestructive([])).toEqual({ destructive: [], rest: [] });
  });
});

describe("the operations this release deliberately does not offer", () => {
  it("names memory.clear and memory.prune and nothing else", () => {
    expect([...REMOVED_OPERATION_IDS].sort()).toEqual(["memory.clear", "memory.prune"]);
    expect(isRemovedOperation("memory.clear")).toBe(true);
    expect(isRemovedOperation("memory.prune")).toBe(true);
    expect(isRemovedOperation("memory.delete")).toBe(false);
    expect(isRemovedOperation("memory.remember")).toBe(false);
  });
});

describe("the phrase a form's own values arm", () => {
  const behaviorRemove: ConsoleOperation = {
    id: "behavior.remove",
    group: "behavior",
    label: "Remove",
    fields: [{ name: "key", label: "Key", type: "text" }],
  };
  const behaviorRemoveParam: ConsoleOperation = {
    id: "behavior.remove-param",
    group: "behavior",
    label: "Remove parameter",
    fields: [
      { name: "key", label: "Key", type: "text" },
      { name: "param", label: "Parameter", type: "text" },
    ],
  };

  it("asks for the key, and for the key plus the parameter", () => {
    expect(phraseFromValues(behaviorRemove, { key: "bedtime" })).toBe("bedtime");
    expect(phraseFromValues(behaviorRemoveParam, { key: "bedtime", param: "hour" })).toBe("bedtime hour");
  });

  it("normalizes whitespace and ignores empty values and configuration booleans", () => {
    expect(phraseFromValues(behaviorRemoveParam, { key: "  bedtime ", param: "\u00a0hour " })).toBe("bedtime hour");
    expect(phraseFromValues(behaviorRemoveParam, { key: "bedtime", param: "" })).toBe("bedtime");
    expect(phraseFromValues(behaviorRemove, { key: "" })).toBe("");
    const withFlag: ConsoleOperation = {
      id: "behavior.remove",
      group: "behavior",
      label: "Remove",
      fields: [
        { name: "key", label: "Key", type: "text" },
        { name: "dry_run", label: "Dry run", type: "bool" },
      ],
    };
    expect(phraseFromValues(withFlag, { key: "bedtime", dry_run: true })).toBe("bedtime");
  });

  it("keeps the curate word separate from the values", () => {
    expect(CURATE_PHRASE).toBe("CURATE");
    expect(meetsChallenge("curate", CURATE_PHRASE)).toBe(true);
    expect(meetsChallenge("CURAT", CURATE_PHRASE)).toBe(false);
  });
});

describe("the challenge phrase for one memory", () => {
  it("takes the first five words when there are five or more", () => {
    const challenge = challengeFor("The river was high that spring, and cold.", "m-1");
    expect(challenge).toEqual({
      phrase: "The river was high that",
      kind: "prefix",
      words: CHALLENGE_WORDS,
    });
  });

  it("takes exactly five words without inventing a sixth", () => {
    const challenge = challengeFor("one two three four five six", "m-1");
    expect(challenge.phrase).toBe("one two three four five");
  });

  it("asks for the whole text when there are fewer than five words", () => {
    expect(challengeFor("  we   planted  the tree ", "m-1")).toEqual({
      phrase: "we planted the tree",
      kind: "whole",
      words: 4,
    });
    expect(challengeFor("short", "m-1")).toEqual({ phrase: "short", kind: "whole", words: 1 });
  });

  it("asks for the id when there is no content to type", () => {
    expect(challengeFor("", "4f2b7c1e-9a3d-4c8b-8f10-2d6a5e7b9c01")).toEqual({
      phrase: "4f2b7c1e-9a3d-4c8b-8f10-2d6a5e7b9c01",
      kind: "id",
      words: 0,
    });
    expect(challengeFor(" \n\t\u00a0 ", "m-2")).toMatchObject({ phrase: "m-2", kind: "id" });
  });

  it("normalizes every kind of Unicode whitespace, not just ASCII", () => {
    expect(normalizePhrase("a\u00a0b\u2003c\u3000d\te")).toBe("a b c d e");
    expect(normalizePhrase("\u200b  leading\u200bzero\u200bwidth ")).toBe("leading zero width");
    expect(normalizePhrase("")).toBe("");
  });
});

describe("whether a typed challenge arms the action", () => {
  const phrase = "we planted the tree";

  it("accepts the exact phrase, whatever its case and spacing", () => {
    expect(meetsChallenge("we planted the tree", phrase)).toBe(true);
    expect(meetsChallenge("We Planted The Tree", phrase)).toBe(true);
    expect(meetsChallenge("  we\tplanted\u00a0the   tree ", phrase)).toBe(true);
  });

  it("refuses a partial, a near miss and an empty box", () => {
    expect(meetsChallenge("we planted the", phrase)).toBe(false);
    expect(meetsChallenge("we planted the trees", phrase)).toBe(false);
    expect(meetsChallenge("we planted the tree.", phrase)).toBe(false);
    expect(meetsChallenge("", phrase)).toBe(false);
    expect(meetsChallenge("we planter the tree", phrase)).toBe(false);
  });

  it("never arms on an empty phrase", () => {
    expect(meetsChallenge("", "")).toBe(false);
    expect(meetsChallenge("   ", "  ")).toBe(false);
  });

  it("matches the id challenge exactly, not by prefix", () => {
    const challenge = challengeFor("", "4f2b7c1e-9a3d-4c8b-8f10-2d6a5e7b9c01");
    expect(meetsChallenge("4F2B7C1E-9A3D-4C8B-8F10-2D6A5E7B9C01", challenge.phrase)).toBe(true);
    expect(meetsChallenge("4f2b7c1e", challenge.phrase)).toBe(false);
  });
});

describe("the single-memory form's id check", () => {
  it("accepts one canonical UUID in either case", () => {
    expect(uuidIssue("4f2b7c1e-9a3d-4c8b-8f10-2d6a5e7b9c01")).toBeNull();
    expect(uuidIssue(" 4F2B7C1E-9A3D-4C8B-8F10-2D6A5E7B9C01 ")).toBeNull();
  });

  it("reports an empty box separately from a malformed one", () => {
    expect(uuidIssue("")).toBe("empty");
    expect(uuidIssue("   ")).toBe("empty");
    expect(uuidIssue("4f2b7c1e")).toBe("format");
    expect(uuidIssue("{4f2b7c1e-9a3d-4c8b-8f10-2d6a5e7b9c01}")).toBe("format");
    expect(uuidIssue("4f2b7c1e-9a3d-4c8b-8f10-2d6a5e7b9c0g")).toBe("format");
    expect(uuidIssue("not-a-uuid")).toBe("format");
  });
});

describe("the curate dry run's count", () => {
  it("reads the count the host reports", () => {
    expect(dryRunCount({ matched: 12 })).toBe(12);
    expect(dryRunCount({ count: 0 })).toBe(0);
    expect(dryRunCount({ affected: 3.9 })).toBe(3);
    expect(dryRunCount({ pruned: 4 })).toBe(4);
  });

  it("returns null rather than guessing at an unusable answer", () => {
    expect(dryRunCount(null)).toBeNull();
    expect(dryRunCount("12")).toBeNull();
    expect(dryRunCount({})).toBeNull();
    expect(dryRunCount({ matched: -1 })).toBeNull();
    expect(dryRunCount({ matched: "12" })).toBeNull();
  });
});
