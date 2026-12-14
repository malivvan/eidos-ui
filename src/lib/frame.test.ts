import { describe, expect, it } from "vitest";
import { CHAT_HREF, frameDestinations } from "./frame";

const ORDER = ["memory", "graph", "people", "ontology", "tools", "metrics", "settings"] as const;

describe("the frame's pages", () => {
  it("links every sibling from each page and returns to chat through the wordmark", () => {
    expect(frameDestinations("graph")).toEqual([
      { key: "memory", href: "../memory/", current: false },
      { key: "graph", href: "./", current: true },
      { key: "people", href: "../people/", current: false },
      { key: "ontology", href: "../ontology/", current: false },
      { key: "tools", href: "../tools/", current: false },
      { key: "metrics", href: "../metrics/", current: false },
      { key: "settings", href: "../settings/", current: false },
    ]);
    expect(frameDestinations("memory")).toEqual([
      { key: "memory", href: "./", current: true },
      { key: "graph", href: "../cortex/", current: false },
      { key: "people", href: "../people/", current: false },
      { key: "ontology", href: "../ontology/", current: false },
      { key: "tools", href: "../tools/", current: false },
      { key: "metrics", href: "../metrics/", current: false },
      { key: "settings", href: "../settings/", current: false },
    ]);
    expect(frameDestinations("ontology")).toEqual([
      { key: "memory", href: "../memory/", current: false },
      { key: "graph", href: "../cortex/", current: false },
      { key: "people", href: "../people/", current: false },
      { key: "ontology", href: "./", current: true },
      { key: "tools", href: "../tools/", current: false },
      { key: "metrics", href: "../metrics/", current: false },
      { key: "settings", href: "../settings/", current: false },
    ]);
  });

  it("resolves to the mounts, under a root and under a prefix alike", () => {
    const resolve = (base: string, href: string) => new URL(href, base).pathname;
    const wants: Record<string, string> = {
      memory: "/memory/",
      graph: "/cortex/",
      people: "/people/",
      ontology: "/ontology/",
      tools: "/tools/",
      metrics: "/metrics/",
      settings: "/settings/",
    };
    for (const page of ORDER) {
      const base = `http://host/${page === "graph" ? "cortex" : page}/`;
      for (const dest of frameDestinations(page)) {
        expect(resolve(base, dest.href), `${page} → ${dest.key}`).toBe(wants[dest.key]);
      }
    }
    // A host serving the pages under a prefix: the bar is the same code.
    expect(resolve("http://host/prod/cortex/", frameDestinations("graph")[6]!.href)).toBe("/prod/settings/");
    expect(resolve("http://host/prod/memory/", frameDestinations("memory")[4]!.href)).toBe("/prod/tools/");
    expect(resolve("http://host/prod/ontology/", frameDestinations("ontology")[0]!.href)).toBe("/prod/memory/");
    // The wordmark returns to the chat at the site root, prefix included.
    expect(resolve("http://host/prod/people/", CHAT_HREF)).toBe("/");
    expect(resolve("http://host/cortex/", CHAT_HREF)).toBe("/");
  });

  it("counts exactly one page as current", () => {
    for (const page of ORDER) {
      expect(frameDestinations(page).filter((d) => d.current)).toHaveLength(1);
    }
  });

  it("names every page once, in the bar's order", () => {
    const keys = frameDestinations("graph").map((d) => d.key);
    expect(keys).toEqual([...ORDER]);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
