import { describe, expect, it } from "vitest";
import { parseHiddenPages } from "./pages";
import { activeView, appViews, isViewPath } from "./views";

describe("the brain's views", () => {
  it("lists the graph first, then the readings of it", () => {
    expect(appViews(parseHiddenPages("")).map((v) => v.key)).toEqual([
      "graph",
      "changes",
      "activity",
      "recalls",
      "ontology",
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
    expect(activeView("/changes", views)).toBe("changes");
    expect(activeView("/recalls", views)).toBe("recalls");
    expect(activeView("/ontology", views)).toBe("ontology");
    // A query of a view's own panes does not change which view it is.
    expect(activeView("/ontology", views)).toBe("ontology");
    // A record of the graph keeps the graph marked.
    expect(activeView("/entity", views)).toBe("graph");
    // A path no view draws falls back to the graph.
    expect(activeView("/nope", views)).toBe("graph");
  });

  it("leaves a view out when the host hid its page", () => {
    const views = appViews(parseHiddenPages("changes"));
    expect(views.map((v) => v.key)).not.toContain("changes");
    expect(activeView("/changes", views)).toBe("graph");
  });

  it("draws the bar on the views only", () => {
    expect(isViewPath("/")).toBe(true);
    expect(isViewPath("/entity")).toBe(true);
    expect(isViewPath("/changes")).toBe(true);
    expect(isViewPath("/settings")).toBe(false);
    expect(isViewPath("/nope")).toBe(false);
  });
});
