import { describe, expect, it } from "vitest";

import { ApiError } from "@/lib/client";
import type { AskAnswer } from "@/lib/cortex-types";
import type { ConsoleResult, ConsoleSchema } from "@/lib/manage";
import type { MemoryRecord as Memory } from "@/lib/memory";
import { asMemoryRecords } from "@/lib/memory";
import { askedMemory, isUnknownMemory, lookupMemory, lookupOffers, queuedMemory } from "./memoryLookup";

const ID = "4f2b7c1e-9a3d-4c8b-8f10-2d6a5e7b9c01";
const OTHER = "11111111-2222-4333-8444-555555555555";

function row(id: string, content: string): Memory {
  return asMemoryRecords([
    {
      id,
      content,
      type: "semantic",
      importance: "high",
      tier: "long",
      tags: ["river"],
      timestamp: "2026-01-01T00:00:00Z",
      salienceScore: 0.6,
      emotionalWeight: 0.2,
      confidentiality: 3,
      subjectRefs: [],
      explicitConsentRequired: true,
    },
  ])[0]!;
}

function answer(memories: AskAnswer["memories"]): AskAnswer {
  return { memories, passages: [], facts: [], touched: [] };
}

const schema = (ids: string[]): ConsoleSchema => ({
  available: true,
  operations: ids.map((id) => ({ id, group: "memory", label: id })),
});

describe("which reads a lookup may use", () => {
  it("asks for the read-by-id operation and only the queues the host offers", () => {
    expect(lookupOffers(schema(["memory.get", "confidentiality.review", "memory.pending"]))).toEqual({
      get: true,
      review: true,
      pending: true,
    });
    expect(lookupOffers(schema(["confidentiality.review"]))).toEqual({
      get: false,
      review: true,
      pending: false,
    });
    expect(
      lookupOffers({
        available: false,
        operations: [{ id: "memory.get", group: "memory", label: "Read a memory" }],
      }),
    ).toEqual({ get: false, review: false, pending: false });
    expect(lookupOffers(null)).toEqual({ get: false, review: false, pending: false });
  });
});

describe("resolving an id against the answer surfaces", () => {
  it("finds a row in either queue, review first, whatever the id's case", () => {
    expect(queuedMemory(ID.toUpperCase(), [row(ID, "in review")], [] )?.content).toBe("in review");
    expect(queuedMemory(ID, [], [row(ID, "pending")])?.content).toBe("pending");
    expect(queuedMemory(ID, [row(ID, "review")], [row(ID, "pending")])?.content).toBe("review");
    expect(queuedMemory(OTHER, [row(ID, "review")], [])).toBeNull();
  });

  it("finds the memory the ask surface names", () => {
    const reply = answer([{ id: OTHER, text: "no" }, { id: ID, text: "the river was high" }]);
    expect(askedMemory(ID, reply)?.text).toBe("the river was high");
    expect(askedMemory(OTHER.toUpperCase(), reply)?.text).toBe("no");
    expect(askedMemory("not-there", reply)).toBeNull();
    expect(askedMemory(ID, null)).toBeNull();
    expect(askedMemory(ID, { memories: undefined } as unknown as AskAnswer)).toBeNull();
  });

  it("tells a rejected lookup (400) from a failing read", () => {
    expect(isUnknownMemory(new ApiError('eidos: no memory with id "x"', 400))).toBe(true);
    expect(isUnknownMemory(new ApiError("store unavailable", 500))).toBe(false);
    expect(isUnknownMemory(new Error("network error"))).toBe(false);
    expect(isUnknownMemory(null)).toBe(false);
  });
});

describe("the lookup itself", () => {
  it("prefers memory.get and asks nothing else", async () => {
    const asked: string[] = [];
    const result = await lookupMemory(ID, {
      offer: { get: true, review: true, pending: true },
      run: async (id, args) => {
        asked.push(id);
        expect(args).toEqual({ id: ID });
        return { result: { id: ID, content: "the river was high that spring", type: "semantic" } };
      },
      ask: async () => {
        throw new Error("the ask surface must not be used when memory.get answered");
      },
    });
    expect(result.memory?.content).toBe("the river was high that spring");
    expect(result.memory?.type).toBe("semantic");
    expect(result.asked).toEqual(["memory.get"]);
    expect(asked).toEqual(["memory.get"]);
    expect(result.reason).toBeUndefined();
    expect(result.notFound).toBeUndefined();
  });

  it("reports memory.get's 400 as a not-found, not as a reason to ask weaker surfaces", async () => {
    const asked: string[] = [];
    const result = await lookupMemory(ID, {
      offer: { get: true, review: true, pending: true },
      run: async (id) => {
        asked.push(id);
        throw new ApiError(`eidos: no memory with id "${ID}"`, 400);
      },
      ask: async () => {
        throw new Error("the ask surface must not be used after a rejected lookup");
      },
    });
    expect(result.notFound).toBe(true);
    expect(result.memory).toBeUndefined();
    expect(result.asked).toEqual(["memory.get"]);
    expect(asked).toEqual(["memory.get"]);
  });

  it("falls back to the queues when memory.get fails for another reason", async () => {
    const result = await lookupMemory(ID, {
      offer: { get: true, review: true, pending: false },
      run: async (id) =>
        id === "memory.get"
          ? Promise.reject(new ApiError("store unavailable", 500))
          : { result: [row(ID, "the river was high")] },
      ask: async () => answer([]),
    });
    expect(result.memory?.content).toBe("the river was high");
    expect(result.asked).toEqual(["memory.get", "confidentiality.review"]);
  });

  it("does not treat a non-record memory.get answer as a memory", async () => {
    const result = await lookupMemory(ID, {
      offer: { get: true, review: false, pending: false },
      run: async (id) =>
        id === "memory.get" ? { result: { content: "no id here" } } : { result: [] },
      ask: async () => answer([]),
    });
    expect(result.memory).toBeUndefined();
    expect(result.reason).toContain("memory.get: the host returned no memory record");
  });

  it("returns the whole record when a queue lists it, and does not ask further", async () => {
    let asked = 0;
    const result = await lookupMemory(ID, {
      offer: { get: false, review: true, pending: true },
      run: async (id) =>
        id === "confidentiality.review"
          ? { result: [{ id: ID, content: "the river was high that spring" }] }
          : { result: [] },
      ask: async () => {
        asked += 1;
        return answer([]);
      },
    });
    expect(result.memory?.content).toBe("the river was high that spring");
    expect(result.asked).toEqual(["confidentiality.review", "memory.pending"]);
    expect(asked).toBe(0);
    expect(result.reason).toBeUndefined();
  });

  it("falls back to the ask surface, reporting content only", async () => {
    const result = await lookupMemory(ID, {
      offer: { get: false, review: true, pending: false },
      run: async () => ({ result: [] }),
      ask: async (q) => answer([{ id: q, text: "the river was high" }]),
    });
    expect(result.memory).toBeUndefined();
    expect(result.content).toBe("the river was high");
    expect(result.asked).toEqual(["confidentiality.review", "/cortex/api/ask"]);
  });

  it("keeps going when a surface fails, and reports why nothing resolved", async () => {
    const run = async (id: string): Promise<ConsoleResult> => {
      if (id === "confidentiality.review") return { error: "the queue is closed" };
      throw new Error("pending read failed");
    };
    const result = await lookupMemory(ID, {
      offer: { get: false, review: true, pending: true },
      run,
      ask: async () => answer([]),
    });
    expect(result.memory).toBeUndefined();
    expect(result.content).toBeUndefined();
    expect(result.reason).toContain("confidentiality.review: the queue is closed");
    expect(result.reason).toContain("memory.pending: pending read failed");
  });

  it("names the surface when a host offers no readable surface and the ask finds nothing", async () => {
    const result = await lookupMemory(ID, {
      offer: { get: false, review: false, pending: false },
      run: async () => ({ result: [] }),
      ask: async () => answer([]),
    });
    expect(result.asked).toEqual(["/cortex/api/ask"]);
    expect(result.reason).toBe(`no surface lists ${ID}`);
  });

  it("does not turn a missing ask answer into a record", async () => {
    const result = await lookupMemory(ID, {
      offer: { get: false, review: false, pending: false },
      run: async () => ({ result: [] }),
      ask: async () => ({ memories: [{ id: OTHER, text: "someone else" }], passages: [], facts: [], touched: [] }),
    });
    expect(result.memory).toBeUndefined();
    expect(result.content).toBeUndefined();
    expect(result.reason).toContain(ID);
  });
});
