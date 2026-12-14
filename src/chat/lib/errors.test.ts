import { describe, expect, it } from "vitest";

import { STALL_HINT, isModelStallError, turnErrorFromMessage, turnErrorFromSilence } from "@chat/lib/errors";

describe("turn errors", () => {
  it("recognises the server stall guard's messages", () => {
    expect(isModelStallError("the model sent nothing for 45s; the turn was cancelled")).toBe(true);
    expect(isModelStallError("eidos: stall guard: the model was silent for 55s")).toBe(true);
    expect(isModelStallError("the bound is modelStallTimeout, on the Settings page")).toBe(true);
    expect(isModelStallError("rate limited by the provider")).toBe(false);
  });

  it("turns a stall into a short message with the new-conversation hint", () => {
    const error = turnErrorFromMessage("the model sent nothing for 45s; the turn was cancelled");
    expect(error.kind).toBe("stall");
    expect(error.message).not.toContain("modelStallTimeout");
    expect(error.hint).toBe(STALL_HINT);
  });

  it("keeps an ordinary failure's own message and gives it no hint", () => {
    const error = turnErrorFromMessage("HTTP 502: bad gateway");
    expect(error.kind).toBe("other");
    expect(error.message).toBe("HTTP 502: bad gateway");
    expect(error.hint).toBeUndefined();
  });

  it("treats the silence watchdog as a stall with the same hint", () => {
    const error = turnErrorFromSilence();
    expect(error.kind).toBe("silence");
    expect(error.hint).toBe(STALL_HINT);
  });
});
