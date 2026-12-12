import { describe, expect, it } from "vitest";
import type { ConsoleSchema } from "@/lib/manage";
import { memoryReads, offersOperation } from "./useMemoryData";

function schema(available: boolean, ids: string[]): ConsoleSchema {
  return {
    available,
    operations: ids.map((id) => ({ id, group: "memory", label: id })),
  };
}

describe("the memory page's reads", () => {
  it("asks only for the queues the host offers", () => {
    const full = schema(true, ["confidentiality.review", "memory.pending"]);
    expect(memoryReads(full)).toEqual({ review: true, pending: true });

    // `memoryExtraction` off: the host hides memory.pending (and its accept /
    // reject), so the page must not ask for it. This is the regression for
    // "eidos: no operation named memory.pending".
    const withoutExtraction = schema(true, ["confidentiality.review", "memory.curate"]);
    expect(memoryReads(withoutExtraction)).toEqual({ review: true, pending: false });

    const readOnly = schema(false, ["confidentiality.review", "memory.pending"]);
    expect(memoryReads(readOnly)).toEqual({ review: false, pending: false });

    expect(memoryReads(null)).toEqual({ review: false, pending: false });
    expect(memoryReads(undefined)).toEqual({ review: false, pending: false });
  });

  it("names one operation only when the schema offers it", () => {
    expect(offersOperation(schema(true, ["memory.pending"]), "memory.pending")).toBe(true);
    expect(offersOperation(schema(true, ["memory.curate"]), "memory.pending")).toBe(false);
    expect(offersOperation(schema(false, ["memory.pending"]), "memory.pending")).toBe(false);
    expect(offersOperation(null, "memory.pending")).toBe(false);
  });
});
