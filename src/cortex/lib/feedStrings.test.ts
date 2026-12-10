import { describe, expect, it } from "vitest";
import { FEED_TEXT } from "./feedStrings";

describe("feed strings", () => {
  it("knows the same reason codes, in-effect kinds and opinions in both languages", () => {
    for (const k of ["reasons", "ieTitles", "opinions"] as const) {
      expect(Object.keys(FEED_TEXT.zh[k]).sort()).toEqual(Object.keys(FEED_TEXT.en[k]).sort());
    }
  });
});
