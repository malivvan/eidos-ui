import { describe, expect, it } from "vitest";
import { pageOf, pageShown, parseHiddenPages, routeShown } from "./pages";
import { appViews } from "./views";

describe("pages a host left out", () => {
  it("reads the meta tag's names, however they are spaced", () => {
    expect([...parseHiddenPages("  recalls\tanalysis  recalls ")].sort()).toEqual(["analysis", "recalls"]);
    expect(parseHiddenPages("").size).toBe(0);
    expect(parseHiddenPages(null).size).toBe(0);
  });

  it("names the page of an app path, query and all", () => {
    expect(pageOf("/recalls?trace=abc")).toBe("recalls");
    expect(pageOf("/activity?kind=write")).toBe("activity");
    expect(pageOf("/recalls#top")).toBe("recalls");
    expect(pageOf("/")).toBe("");
    expect(pageOf("activity")).toBe("activity");
  });

  it("never mistakes one page for another that shares its prefix", () => {
    const hidden = parseHiddenPages("analysis");
    expect(pageShown("/analysis?range=week", hidden)).toBe(false);
    expect(pageShown("/activity", hidden)).toBe(true);
    expect(pageShown("/", hidden)).toBe(true);
  });

  it("drops a left-out page from the view bar", () => {
    const views = appViews(parseHiddenPages("recalls analysis"));
    expect(views.map((v) => v.key)).toEqual(["graph", "activity"]);
  });

  it("keeps a route while its page is shown", () => {
    expect(routeShown("/activity", parseHiddenPages("activity"))).toBe(false);
    expect(routeShown("/analysis", parseHiddenPages("analysis"))).toBe(false);
    expect(routeShown("/recalls", parseHiddenPages("recalls"))).toBe(false);
    expect(routeShown("/recalls", parseHiddenPages(""))).toBe(true);
  });
});
