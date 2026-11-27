import { describe, expect, it, vi } from "vitest";

import {
  PROACTIVE_PATH,
  fetchProactivePending,
  pendingBadge,
  pendingTitle,
} from "@chat/lib/proactive";

describe("pendingBadge", () => {
  it("is empty unless something is queued", () => {
    expect(pendingBadge(0)).toBe("");
    expect(pendingBadge(-2)).toBe("");
    expect(pendingBadge(Number.NaN)).toBe("");
  });

  it("names the count, singular or plural", () => {
    expect(pendingBadge(1)).toBe("1 queued message");
    expect(pendingBadge(3)).toBe("3 queued messages");
    expect(pendingTitle(0)).toBe("");
    expect(pendingTitle(1)).toContain("reached out");
    expect(pendingTitle(2)).toContain("2 messages");
  });
});

describe("fetchProactivePending", () => {
  it("reads the count for the person, encoded in the query", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ pending: 2 }), { status: 200 }));
    const count = await fetchProactivePending("person/with space", fetchImpl as unknown as typeof fetch);
    expect(count).toBe(2);
    expect(fetchImpl).toHaveBeenCalledWith(
      `${PROACTIVE_PATH}?userId=person%2Fwith%20space`,
      { headers: { Accept: "application/json" } },
    );
  });

  it("answers zero for an empty or malformed body", async () => {
    const empty = vi.fn(async () => new Response("{}", { status: 200 }));
    await expect(fetchProactivePending("p", empty as unknown as typeof fetch)).resolves.toBe(0);
    const bad = vi.fn(async () => new Response(JSON.stringify({ pending: "many" }), { status: 200 }));
    await expect(fetchProactivePending("p", bad as unknown as typeof fetch)).resolves.toBe(0);
  });

  it("throws on a failed read so the hook can clear the badge", async () => {
    const failed = vi.fn(async () => new Response("nope", { status: 500 }));
    await expect(fetchProactivePending("p", failed as unknown as typeof fetch)).rejects.toThrow("HTTP 500");
  });
});
