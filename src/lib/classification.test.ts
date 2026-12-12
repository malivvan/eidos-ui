import { describe, expect, it } from "vitest";

import {
  PREVIEW_CHARS,
  classifyArgs,
  contentNeedsExpansion,
  currentLevel,
  errorMessage,
  formatTimestamp,
  hasClassification,
  isReviewTag,
  levelOf,
  levelValue,
  parseSubjects,
  reviewRows,
  shortId,
  subjectText,
  CLASSIFICATION_TAG,
  CLASSIFY_OPERATION,
  REVIEW_OPERATION,
} from "./classification";
import { REVIEW_RESULT } from "./classificationFixtures";

describe("a confidentiality.review result", () => {
  it("maps every field the queue draws", () => {
    const rows = reviewRows(REVIEW_RESULT);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({
      id: "8f14e45f-ceea-467a-9c1e-3b4a2f0d7c11",
      content: expect.stringContaining("Lisbon half marathon"),
      type: "semantic",
      importance: 0.82,
      tier: "long",
      tags: ["needs-classification", "personal", "health"],
      timestamp: "2026-11-30T18:42:00Z",
      salienceScore: 0.44,
      confidentiality: 1,
      subjectRefs: ["profile-vanessa"],
      explicitConsentRequired: true,
    });
  });

  it("fills the fields Go omits when they are empty", () => {
    const [, row] = reviewRows(REVIEW_RESULT);
    expect(row?.subjectRefs).toEqual([]);
    expect(row?.explicitConsentRequired).toBe(false);
    expect(row?.confidentiality).toBe(-1);
  });

  it("treats a missing result as an empty queue, and a non-list as a contract break", () => {
    expect(reviewRows(null)).toEqual([]);
    expect(reviewRows(undefined)).toEqual([]);
    expect(reviewRows([])).toEqual([]);
    expect(() => reviewRows({ rows: [] })).toThrow(/returned no list/);
    expect(() => reviewRows([{ content: "no id" }])).toThrow(/without an id/);
    expect(() => reviewRows([null])).toThrow(/malformed/);
  });
});

describe("the classify arguments", () => {
  it("keeps the wire names exactly", () => {
    expect(
      classifyArgs({
        id: "mem-1",
        confidentiality: 0.25,
        subjectRefs: ["profile-a", "profile-b"],
        explicitConsentRequired: true,
      }),
    ).toEqual({
      id: "mem-1",
      confidentiality: 0.25,
      subject_refs: ["profile-a", "profile-b"],
      explicit_consent_required: true,
    });
  });

  it("always sends the consent flag so unchecking clears a stored floor", () => {
    expect(classifyArgs({ id: "mem-1", confidentiality: 0 })).toEqual({
      id: "mem-1",
      confidentiality: 0,
      explicit_consent_required: false,
    });
  });

  it("leaves an empty subject list out", () => {
    const args = classifyArgs({ id: "mem-1", confidentiality: 1, subjectRefs: ["", "  "] });
    expect(args).not.toHaveProperty("subject_refs");
  });
});

describe("the review queue's readings", () => {
  it("splits subjects on commas and trims the blanks", () => {
    expect(parseSubjects(" profile-a, profile-b ,, ")).toEqual(["profile-a", "profile-b"]);
    expect(parseSubjects("")).toEqual([]);
    expect(subjectText(["profile-a", "profile-b"])).toBe("profile-a, profile-b");
    expect(subjectText(undefined)).toBe("");
  });

  it("starts the select at the stored level, or blank when it is unset", () => {
    expect(currentLevel({ confidentiality: 0 })).toBe("0");
    expect(currentLevel({ confidentiality: 0.75 })).toBe("0.75");
    expect(currentLevel({ confidentiality: -1 })).toBe("");
    expect(currentLevel({})).toBe("");
    expect(levelOf(1)).toEqual({ value: 1, key: "intimate" });
    expect(levelOf(-1)).toBeUndefined();
    expect(levelOf(0.4)).toBeUndefined();
    expect(levelValue("0.5")).toBe(0.5);
    expect(levelValue("")).toBeUndefined();
    expect(levelValue("0.4")).toBeUndefined();
  });

  it("recognizes the review marker however the host capitalizes it", () => {
    expect(isReviewTag(CLASSIFICATION_TAG)).toBe(true);
    expect(isReviewTag(" needs-classification ")).toBe(true);
    expect(isReviewTag("Needs-Classification")).toBe(true);
    expect(isReviewTag("personal")).toBe(false);
  });

  it("offers expansion only for content past the preview limit", () => {
    expect(contentNeedsExpansion("x".repeat(PREVIEW_CHARS))).toBe(false);
    expect(contentNeedsExpansion("x".repeat(PREVIEW_CHARS + 1))).toBe(true);
  });

  it("shows a short id but keeps the full one for copying", () => {
    expect(shortId("8f14e45f-ceea-467a-9c1e-3b4a2f0d7c11")).toBe("8f14e45f…");
    expect(shortId("short")).toBe("short");
  });

  it("writes a timestamp in the language and keeps an unreadable one verbatim", () => {
    expect(formatTimestamp("en", "not a date")).toBe("not a date");
    expect(formatTimestamp("en", "")).toBe("");
    expect(formatTimestamp("en", "2026-11-30T18:42:00Z")).not.toBe("");
  });

  it("reports an error's message verbatim", () => {
    expect(errorMessage(new Error("memory validation failed: id is empty"))).toBe(
      "memory validation failed: id is empty",
    );
    expect(errorMessage("plain text")).toBe("plain text");
  });
});

describe("the operations the queue needs", () => {
  it("names both operations as the host declares them", () => {
    expect(REVIEW_OPERATION).toBe("confidentiality.review");
    expect(CLASSIFY_OPERATION).toBe("confidentiality.classify");
  });

  it("offers the queue only when both halves are declared", () => {
    expect(hasClassification([{ id: REVIEW_OPERATION }, { id: CLASSIFY_OPERATION }])).toBe(true);
    expect(hasClassification([{ id: REVIEW_OPERATION }])).toBe(false);
    expect(hasClassification([{ id: CLASSIFY_OPERATION }])).toBe(false);
    expect(hasClassification([])).toBe(false);
  });
});
