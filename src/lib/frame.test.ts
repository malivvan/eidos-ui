import { describe, expect, it } from "vitest";
import { frameDestinations } from "./frame";

describe("the frame's pages", () => {
  it("links every other page as a sibling, the chat at the root, and itself as current", () => {
    expect(frameDestinations("cortex")).toEqual([
      { key: "chat", href: "../../", current: false },
      { key: "cortex", href: "./", current: true },
      { key: "people", href: "../people/", current: false },
      { key: "tools", href: "../tools/", current: false },
      { key: "settings", href: "../settings/", current: false },
    ]);
    expect(frameDestinations("people")).toEqual([
      { key: "chat", href: "../../", current: false },
      { key: "cortex", href: "../cortex/", current: false },
      { key: "people", href: "./", current: true },
      { key: "tools", href: "../tools/", current: false },
      { key: "settings", href: "../settings/", current: false },
    ]);
    expect(frameDestinations("settings")).toEqual([
      { key: "chat", href: "../../", current: false },
      { key: "cortex", href: "../cortex/", current: false },
      { key: "people", href: "../people/", current: false },
      { key: "tools", href: "../tools/", current: false },
      { key: "settings", href: "./", current: true },
    ]);
    expect(frameDestinations("tools")).toEqual([
      { key: "chat", href: "../../", current: false },
      { key: "cortex", href: "../cortex/", current: false },
      { key: "people", href: "../people/", current: false },
      { key: "tools", href: "./", current: true },
      { key: "settings", href: "../settings/", current: false },
    ]);
    expect(frameDestinations("chat")).toEqual([
      { key: "chat", href: "./", current: true },
      { key: "cortex", href: "../cortex/", current: false },
      { key: "people", href: "../people/", current: false },
      { key: "tools", href: "../tools/", current: false },
      { key: "settings", href: "../settings/", current: false },
    ]);
  });

  it("resolves to the mounts, under a root and under a prefix alike", () => {
    const resolve = (base: string, href: string) => new URL(href, base).pathname;
    const wants: Record<string, string> = {
      chat: "/",
      cortex: "/cortex/",
      people: "/people/",
      settings: "/settings/",
      tools: "/tools/",
    };
    for (const base of ["http://host/cortex/", "http://host/cortex/changes"]) {
      for (const dest of frameDestinations("cortex")) {
        expect(resolve(base, dest.href)).toBe(wants[dest.key]);
      }
    }
    for (const base of ["http://host/people/", "http://host/people/?id=person%3Aada"]) {
      for (const dest of frameDestinations("people")) {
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
    // sibling is still a sibling while the chat stays the site root.
    expect(resolve("http://host/prod/cortex/", frameDestinations("cortex")[4]!.href)).toBe("/prod/settings/");
    expect(resolve("http://host/prod/settings/", frameDestinations("settings")[2]!.href)).toBe("/prod/people/");
    expect(resolve("http://host/prod/tools/", frameDestinations("tools")[3]!.href)).toBe("/prod/tools/");
    expect(resolve("http://host/prod/people/", frameDestinations("people")[0]!.href)).toBe("/");
  });

  it("counts exactly one page as current", () => {
    for (const dest of frameDestinations("people")) {
      expect(frameDestinations(dest.key).filter((d) => d.current)).toHaveLength(1);
    }
  });

  it("names every page once, in the bar's order", () => {
    const keys = frameDestinations("cortex").map((d) => d.key);
    expect(keys).toEqual(["chat", "cortex", "people", "tools", "settings"]);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
