import { describe, expect, it } from "vitest";
import { pageOf, pageShown, parseHiddenPages, routeShown } from "./pages";
import { appViews } from "./views";

describe("pages a host left out", () => {
  it("reads the meta tag's names, however they are spaced", () => {
    expect([...parseHiddenPages("  recalls\tontology  recalls ")].sort()).toEqual(["ontology", "recalls"]);
    expect(parseHiddenPages("").size).toBe(0);
    expect(parseHiddenPages(null).size).toBe(0);
  });

  it("names the page of an app path, query and all", () => {
    expect(pageOf("/recalls?trace=abc")).toBe("recalls");
    expect(pageOf("/ontology-history?schema=s")).toBe("ontology-history");
    expect(pageOf("/changes#top")).toBe("changes");
    expect(pageOf("/")).toBe("");
    expect(pageOf("ontology")).toBe("ontology");
  });

  it("never mistakes one page for another that shares its prefix", () => {
    const hidden = parseHiddenPages("ontology");
    expect(pageShown("/ontology?schema=s", hidden)).toBe(false);
    expect(pageShown("/ontology-history", hidden)).toBe(true);
    expect(pageShown("/", hidden)).toBe(true);
  });

  it("drops a left-out page from the view bar", () => {
    const views = appViews(parseHiddenPages("recalls ontology ontology-history analysis"));
    expect(views.map((v) => v.key)).toEqual(["graph", "changes", "activity"]);
  });

  it("has one entry for the ontology and its versions", () => {
    const tos = appViews(parseHiddenPages("")).map((v) => v.to);
    expect(tos).toContain("/ontology");
    expect(tos).not.toContain("/ontology-history");
  });

  it("keeps the ontology route while either of its two pages is shown", () => {
    expect(routeShown("/ontology", parseHiddenPages("ontology"))).toBe(true);
    expect(routeShown("/ontology?tab=versions", parseHiddenPages("ontology-history"))).toBe(true);
    expect(routeShown("/ontology", parseHiddenPages("ontology ontology-history"))).toBe(false);
    expect(routeShown("/ontology-history", parseHiddenPages("ontology"))).toBe(true);
    expect(routeShown("/ontology-history", parseHiddenPages("ontology-history"))).toBe(false);
    expect(routeShown("/recalls", parseHiddenPages("recalls"))).toBe(false);
    const keys = (hidden: string) => appViews(parseHiddenPages(hidden)).map((v) => v.key);
    expect(keys("ontology")).toContain("ontology");
    expect(keys("ontology-history")).toContain("ontology");
    expect(keys("ontology ontology-history")).not.toContain("ontology");
  });
});
