import { describe, expect, it } from "vitest";
import type { Node } from "@/lib/cortex-types";
import { filterGroups, findInstance, groupInstances, instanceType } from "./instances";

const n = (id: string, type: string, label = id): Node => ({ id, type, label });

describe("instance grouping", () => {
  const nodes = [n("m1", "memory"), n("m2", "memory"), n("p1", "person"), n("x1", "", "Loose")];

  it("groups by type, biggest first and then by name", () => {
    const groups = groupInstances(nodes);
    expect(groups.map((group) => [group.type, group.count])).toEqual([
      ["memory", 2],
      ["(untyped)", 1],
      ["person", 1],
    ]);
    expect(instanceType(nodes[3]!)).toBe("(untyped)");
  });

  it("filters by type, label or id", () => {
    expect(filterGroups(groupInstances(nodes), "memory").map((g) => g.type)).toEqual(["memory"]);
    expect(filterGroups(groupInstances(nodes), "loose").map((g) => g.type)).toEqual(["(untyped)"]);
    expect(filterGroups(groupInstances(nodes), "m2").map((g) => g.count)).toEqual([1]);
    expect(filterGroups(groupInstances(nodes), "nothing")).toEqual([]);
  });

  it("finds an instance by id", () => {
    expect(findInstance(nodes, "p1")?.type).toBe("person");
    expect(findInstance(nodes, "missing")).toBeUndefined();
  });
});
