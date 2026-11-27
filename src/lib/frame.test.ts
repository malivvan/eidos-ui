import { describe, expect, it } from "vitest";
import { frameDestinations } from "./frame";

describe("the frame's pages", () => {
  it("links every other page as a sibling and itself as the current one", () => {
    expect(frameDestinations("cortex")).toEqual([
      { key: "cortex", href: "./", current: true },
      { key: "settings", href: "../settings/", current: false },
      { key: "tools", href: "../tools/", current: false },
    ]);
    expect(frameDestinations("settings")).toEqual([
      { key: "cortex", href: "../cortex/", current: false },
      { key: "settings", href: "./", current: true },
      { key: "tools", href: "../tools/", current: false },
    ]);
    expect(frameDestinations("tools")).toEqual([
      { key: "cortex", href: "../cortex/", current: false },
      { key: "settings", href: "../settings/", current: false },
      { key: "tools", href: "./", current: true },
    ]);
  });

  it("resolves to the mounts, under a root and under a prefix alike", () => {
    const resolve = (base: string, href: string) => new URL(href, base).pathname;
    const wants: Record<string, string> = {
      cortex: "/cortex/",
      settings: "/settings/",
      tools: "/tools/",
    };
    for (const base of ["http://host/cortex/", "http://host/cortex/changes"]) {
      for (const dest of frameDestinations("cortex")) {
        expect(resolve(base, dest.href)).toBe(wants[dest.key]);
      }
    }
    for (const base of ["http://host/settings/", "http://host/settings/?tab=identity"]) {
      for (const dest of frameDestinations("settings")) {
        expect(resolve(base, dest.href)).toBe(wants[dest.key]);
      }
    }
    for (const base of ["http://host/tools/", "http://host/tools/?server=docs"]) {
      for (const dest of frameDestinations("tools")) {
        expect(resolve(base, dest.href)).toBe(wants[dest.key]);
      }
    }
    // A host serving the pages under a prefix: the bar is the same code, and a
    // sibling is still a sibling.
    expect(resolve("http://host/prod/cortex/", frameDestinations("cortex")[2]!.href)).toBe("/prod/tools/");
    expect(resolve("http://host/prod/settings/", frameDestinations("settings")[0]!.href)).toBe("/prod/cortex/");
    expect(resolve("http://host/prod/tools/", frameDestinations("tools")[1]!.href)).toBe("/prod/settings/");
  });

  it("counts exactly one page as current", () => {
    for (const dest of frameDestinations("tools")) {
      expect(frameDestinations(dest.key).filter((d) => d.current)).toHaveLength(1);
    }
  });

  it("names every page once, in one order", () => {
    const keys = frameDestinations("cortex").map((d) => d.key);
    expect(keys).toEqual(["cortex", "settings", "tools"]);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
