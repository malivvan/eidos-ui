import { describe, expect, it } from "vitest";

import {
  applyDiscovery,
  needsStdioWarning,
  normalizedServerInput,
  rowsFromTools,
  sameServer,
  skeletonArgs,
  toolsFromRows,
} from "@tools/lib/mapping";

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

describe("sameServer", () => {
  const base = {
    name: "craft",
    enabled: true,
    transport: "stdio",
    command: "npx",
    args: ["-y", "@scope/craft"],
    tools: { craft_find_tools: "find_tools", craft_list_apps: "list_apps" },
  };

  it("is blind to the order of a mapping or a header table", () => {
    const reordered = {
      ...base,
      tools: { craft_list_apps: "list_apps", craft_find_tools: "find_tools" },
    };
    expect(sameServer(base, reordered)).toBe(true);
  });

  it("sees a changed value, list or flag", () => {
    expect(sameServer(base, { ...base, name: "other" })).toBe(false);
    expect(sameServer(base, { ...base, args: ["-y"] })).toBe(false);
    expect(sameServer(base, { ...base, tools: { craft_find_tools: "find" } })).toBe(false);
    expect(sameServer(base, { ...base, enabled: false })).toBe(false);
  });
});

describe("needsStdioWarning", () => {
  const stored = {
    name: "craft",
    enabled: true,
    transport: "stdio",
    command: "npx",
    args: ["-y", "@scope/craft"],
    tools: { craft_find_tools: "" },
  };

  it("stays quiet when nothing changed", () => {
    expect(needsStdioWarning(stored, { ...stored })).toBe(false);
  });

  it("warns for a changed stdio server", () => {
    expect(needsStdioWarning(stored, { ...stored, command: "node" })).toBe(true);
  });

  it("stays quiet for a changed HTTP server", () => {
    const remote = { ...stored, transport: "streamable", command: "", url: "https://mcp.example.com/mcp" };
    expect(needsStdioWarning(remote, { ...remote, url: "https://other.example.com/mcp" })).toBe(false);
  });

  it("warns when the transport crosses into or out of stdio", () => {
    expect(needsStdioWarning(stored, { ...stored, transport: "streamable" })).toBe(true);
    const remote = { ...stored, transport: "streamable", command: "" };
    expect(needsStdioWarning(remote, { ...remote, transport: "stdio" })).toBe(true);
  });
});

describe("sameServer across the wire shape", () => {
  // The host omits every empty optional field, so a server read back from
  // /config has no `args`, `headers`, `allowHosts` or `timeout` at all, while
  // the same server built from the form has all of them empty.
  const fromServer = { name: "craft", enabled: true, transport: "stdio", command: "npx", tools: { lookup: "" } };
  const fromForm = {
    name: "craft",
    enabled: true,
    transport: "stdio",
    command: "npx",
    required: false,
    url: "",
    description: "",
    args: [],
    headers: {},
    timeout: "",
    tools: { lookup: "" },
    allowHosts: [],
    allowInsecureLocal: false,
  };

  it("treats an omitted empty field as the same as an empty one", () => {
    expect(sameServer(fromServer, fromForm)).toBe(true);
  });

  it("still sees a real change", () => {
    expect(sameServer(fromServer, { ...fromForm, command: "node" })).toBe(false);
  });

  it("does not warn about a stdio server that did not change", () => {
    expect(needsStdioWarning(fromServer, fromForm)).toBe(false);
  });

  it("warns once a stdio server did change", () => {
    expect(needsStdioWarning(fromServer, { ...fromForm, args: ["--stdio"] })).toBe(true);
  });

  it("normalizes what the form would submit", () => {
    expect(normalizedServerInput(fromServer)).toEqual(fromForm);
  });
});
