import { describe, expect, it } from "vitest";
import { parseHiddenPages } from "./pages";
import { activeView, appViews, isViewPath } from "./views";

describe("the brain's views", () => {
  it("lists the graph first, then the readings of it", () => {
    expect(appViews(parseHiddenPages("")).map((v) => v.key)).toEqual([
      "graph",
      "activity",
      "recalls",
      "analysis",
    ]);
  });

  it("puts the graph at the app's own route", () => {
    const graph = appViews(parseHiddenPages("")).find((v) => v.key === "graph");
    expect(graph?.to).toBe("/");
  });

  it("names the view an address is on", () => {
    const views = appViews(parseHiddenPages(""));
    expect(activeView("/", views)).toBe("graph");
    expect(activeView("/recalls", views)).toBe("recalls");
    expect(activeView("/activity", views)).toBe("activity");
    expect(activeView("/analysis", views)).toBe("analysis");
    // The ontology and entity routes live on the sibling ontology mount now.
    expect(activeView("/ontology", views)).toBe("graph");
    expect(activeView("/entity", views)).toBe("graph");
    expect(activeView("/nope", views)).toBe("graph");
  });

  it("leaves a view out when the host hid its page", () => {
    const views = appViews(parseHiddenPages("recalls"));
    expect(views.map((v) => v.key)).not.toContain("recalls");
    expect(activeView("/recalls", views)).toBe("graph");
  });

  it("draws the bar on the views only", () => {
    expect(isViewPath("/")).toBe(true);
    expect(isViewPath("/recalls")).toBe(true);
    expect(isViewPath("/ontology")).toBe(false);
    expect(isViewPath("/entity")).toBe(false);
    expect(isViewPath("/settings")).toBe(false);
    expect(isViewPath("/nope")).toBe(false);
  });
});
