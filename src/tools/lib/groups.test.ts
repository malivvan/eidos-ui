import { describe, expect, it } from "vitest";
import { BUILTIN_GROUP_ORDER, builtinGroupOf, filterBuiltins, groupBuiltins } from "./groups";

const tools = [
  { name: "remember", description: "Store a memory" },
  { name: "read_file", description: "Read a file" },
  { name: "lsp_hover", description: "Hover a symbol" },
  { name: "bash", description: "Run a command" },
  { name: "spawn_subagent", description: "Start a subagent" },
  { name: "subagent_status", description: "Read subagent runs" },
  { name: "mystery", description: "Something new" },
];

describe("builtin tool groups", () => {
  it("maps known names and keeps unknown ones visible", () => {
    expect(builtinGroupOf("remember")).toBe("memory");
    expect(builtinGroupOf("lsp_definition")).toBe("code");
    expect(builtinGroupOf("subagent_status")).toBe("agents");
    expect(builtinGroupOf("anything_else")).toBe("other");
  });

  it("orders groups and sorts tools within each", () => {
    const groups = groupBuiltins(tools);
    expect(groups.map((g) => g.key)).toEqual(["memory", "workspace", "shell", "code", "agents", "other"]);
    expect(groups[0]?.tools.map((t) => t.name)).toEqual(["remember"]);
    expect(BUILTIN_GROUP_ORDER.indexOf("other")).toBeGreaterThan(0);
  });

  it("filters by name or description", () => {
    expect(filterBuiltins(tools, "file").map((t) => t.name)).toEqual(["read_file"]);
    expect(filterBuiltins(tools, "  ")).toHaveLength(tools.length);
  });
});
