import { describe, expect, it } from "vitest";
import { frameDestinations } from "./frame";

const ORDER = ["chat", "cortex", "memory", "people", "ontology", "tools", "settings"] as const;

describe("the frame's pages", () => {
  it("links every other page as a sibling, the chat at the root, and itself as current", () => {
    expect(frameDestinations("cortex")).toEqual([
      { key: "chat", href: "../../", current: false },
      { key: "cortex", href: "./", current: true },
      { key: "memory", href: "../memory/", current: false },
      { key: "people", href: "../people/", current: false },
      { key: "ontology", href: "../ontology/", current: false },
      { key: "tools", href: "../tools/", current: false },
      { key: "settings", href: "../settings/", current: false },
    ]);
    expect(frameDestinations("memory")).toEqual([
      { key: "chat", href: "../../", current: false },
      { key: "cortex", href: "../cortex/", current: false },
      { key: "memory", href: "./", current: true },
      { key: "people", href: "../people/", current: false },
      { key: "ontology", href: "../ontology/", current: false },
      { key: "tools", href: "../tools/", current: false },
      { key: "settings", href: "../settings/", current: false },
    ]);
    expect(frameDestinations("ontology")).toEqual([
      { key: "chat", href: "../../", current: false },
      { key: "cortex", href: "../cortex/", current: false },
      { key: "memory", href: "../memory/", current: false },
      { key: "people", href: "../people/", current: false },
      { key: "ontology", href: "./", current: true },
      { key: "tools", href: "../tools/", current: false },
      { key: "settings", href: "../settings/", current: false },
    ]);
    expect(frameDestinations("chat")).toEqual([
      { key: "chat", href: "./", current: true },
      { key: "cortex", href: "../cortex/", current: false },
      { key: "memory", href: "../memory/", current: false },
      { key: "people", href: "../people/", current: false },
      { key: "ontology", href: "../ontology/", current: false },
      { key: "tools", href: "../tools/", current: false },
      { key: "settings", href: "../settings/", current: false },
    ]);
  });

  it("resolves to the mounts, under a root and under a prefix alike", () => {
    const resolve = (base: string, href: string) => new URL(href, base).pathname;
    const wants: Record<string, string> = {
      chat: "/",
      cortex: "/cortex/",
      memory: "/memory/",
      people: "/people/",
      ontology: "/ontology/",
      tools: "/tools/",
      settings: "/settings/",
    };
    for (const page of ["cortex", "memory", "people", "ontology", "tools", "settings"] as const) {
      const base = `http://host/${page}/`;
      for (const dest of frameDestinations(page)) {
        expect(resolve(base, dest.href), `${page} → ${dest.key}`).toBe(wants[dest.key]);
      }
    }
    // The chat is the root page; its own bar (never drawn) and its siblings
    // resolve from `/`, not from a `/chat/` mount.
    for (const dest of frameDestinations("chat")) {
      expect(resolve("http://host/", dest.href), `chat → ${dest.key}`).toBe(wants[dest.key]);
    }
    // A host serving the pages under a prefix: the bar is the same code, and a
    // sibling is still a sibling while the chat stays the site root.
    expect(resolve("http://host/prod/cortex/", frameDestinations("cortex")[6]!.href)).toBe("/prod/settings/");
    expect(resolve("http://host/prod/memory/", frameDestinations("memory")[4]!.href)).toBe("/prod/ontology/");
    expect(resolve("http://host/prod/ontology/", frameDestinations("ontology")[2]!.href)).toBe("/prod/memory/");
    expect(resolve("http://host/prod/people/", frameDestinations("people")[0]!.href)).toBe("/");
  });

  it("counts exactly one page as current", () => {
    for (const page of ORDER) {
      expect(frameDestinations(page).filter((d) => d.current)).toHaveLength(1);
    }
  });

  it("names every page once, in the bar's order", () => {
    const keys = frameDestinations("cortex").map((d) => d.key);
    expect(keys).toEqual([...ORDER]);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
