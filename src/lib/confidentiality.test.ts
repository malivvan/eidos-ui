import { describe, expect, it } from "vitest";

// The shared scale, pinned against the numbers eidos uses on the wire. These are
// the values `confidentiality.classify` accepts and `confidentiality.review`
// returns; renaming a level here changes what every page says about a memory.
import {
  CLASSIFICATION_LEVELS,
  CONFIDENTIALITY_LEVELS,
  CONFIDENTIALITY_TEXT,
  CONFIDENTIALITY_UNSET,
  confidentialityLevel,
  confidentialityName,
  confidentialityNumber,
  confidentialitySet,
} from "./confidentiality";

describe("the confidentiality scale", () => {
  it("keeps the host's five values, lowest first, with unset last", () => {
    expect(CLASSIFICATION_LEVELS.map((level) => level.value)).toEqual([0, 0.25, 0.5, 0.75, 1]);
    expect(CONFIDENTIALITY_LEVELS.map((level) => level.value)).toEqual([0, 0.25, 0.5, 0.75, 1, -1]);
    expect(CONFIDENTIALITY_UNSET).toEqual({ value: -1, key: "unset" });
  });

  it("reads a missing or unknown value as unset instead of guessing", () => {
    expect(confidentialityLevel(undefined).key).toBe("unset");
    expect(confidentialityLevel(-1).key).toBe("unset");
    expect(confidentialityLevel(0.4).key).toBe("unset");
    expect(confidentialityLevel(Number.NaN).key).toBe("unset");
    expect(confidentialityLevel(0.75)).toEqual({ value: 0.75, key: "private" });
  });

  it("counts public as classified and unset as not", () => {
    expect(confidentialitySet(0)).toBe(true);
    expect(confidentialitySet(0.25)).toBe(true);
    expect(confidentialitySet(1)).toBe(true);
    expect(confidentialitySet(-1)).toBe(false);
    expect(confidentialitySet(undefined)).toBe(false);
  });

  it("names a level in the app's language and writes its number", () => {
    expect(confidentialityName("en", 1)).toBe("Intimate");
    expect(confidentialityName("zh", 1)).toBe("亲密");
    expect(confidentialityName("en", -1)).toBe("Not classified");
    expect(confidentialityNumber(0.5)).toBe("0.5");
    expect(confidentialityNumber(-1)).toBe("-1");
  });

  it("has a name for every level in both languages", () => {
    for (const level of CONFIDENTIALITY_LEVELS) {
      expect(CONFIDENTIALITY_TEXT.en[level.key]).toBeTruthy();
      expect(CONFIDENTIALITY_TEXT.zh[level.key]).toBeTruthy();
    }
  });
});
