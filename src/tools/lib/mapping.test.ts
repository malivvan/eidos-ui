import { describe, expect, it } from "vitest";

import { applyDiscovery, rowsFromTools, skeletonArgs, toolsFromRows } from "@tools/lib/mapping";

describe("rowsFromTools", () => {
  it("lists the stored mapping in order, showing the effective name", () => {
    expect(rowsFromTools({ lookup: "", craft_find_tools: "find_tools" })).toEqual([
      { remote: "craft_find_tools", exposed: "find_tools" },
      { remote: "lookup", exposed: "lookup" },
    ]);
  });

  it("is empty for a server with no mapping", () => {
    expect(rowsFromTools(undefined)).toEqual([]);
  });
});

describe("toolsFromRows", () => {
  it("drops blank rows and keeps the operator's names", () => {
    expect(
      toolsFromRows([
        { remote: " lookup ", exposed: " find " },
        { remote: "  ", exposed: "ignored" },
        { remote: "note", exposed: "" },
      ]),
    ).toEqual({ lookup: "find", note: "" });
  });
});

describe("applyDiscovery", () => {
  it("drops a mapping for a tool the server no longer has", () => {
    expect(applyDiscovery([{ remote: "gone", exposed: "g" }], ["kept"])).toEqual([
      { remote: "kept", exposed: "kept" },
    ]);
  });

  it("adds a tool that appeared", () => {
    expect(applyDiscovery([{ remote: "kept", exposed: "k" }], ["kept", "fresh"])).toEqual([
      { remote: "fresh", exposed: "fresh" },
      { remote: "kept", exposed: "k" },
    ]);
  });

  it("fills an unfilled exposed name with the remote one", () => {
    expect(applyDiscovery([{ remote: "lookup", exposed: "" }], ["lookup"])).toEqual([
      { remote: "lookup", exposed: "lookup" },
    ]);
  });

  it("does all three at once, keeping a rename", () => {
    const rows = [
      { remote: "gone", exposed: "gone" },
      { remote: "craft_find_tools", exposed: "find_tools" },
      { remote: "unfilled", exposed: "" },
    ];
    expect(applyDiscovery(rows, ["craft_find_tools", "unfilled", "fresh"])).toEqual([
      { remote: "craft_find_tools", exposed: "find_tools" },
      { remote: "fresh", exposed: "fresh" },
      { remote: "unfilled", exposed: "unfilled" },
    ]);
  });
});

describe("skeletonArgs", () => {
  it("renders one typed placeholder per property", () => {
    const schema = {
      type: "object",
      properties: {
        query: { type: "string" },
        limit: { type: "integer" },
        deep: { type: "boolean" },
        tags: { type: "array" },
        filter: { type: "object", properties: { name: { type: "string" } } },
      },
    };
    expect(JSON.parse(skeletonArgs(schema))).toEqual({
      query: "",
      limit: 0,
      deep: false,
      tags: [],
      filter: { name: "" },
    });
  });

  it("answers an empty object when the schema says nothing", () => {
    expect(skeletonArgs(undefined)).toBe("{}");
    expect(skeletonArgs({ type: "object" })).toBe("{}");
  });

  it("prefers a declared default", () => {
    expect(JSON.parse(skeletonArgs({ properties: { limit: { type: "integer", default: 5 } } }))).toEqual({
      limit: 5,
    });
  });
});
