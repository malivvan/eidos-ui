// The brain's views, and where each one lives.
//
// One list, in one place: the shell's view bar draws it next to the page and the
// collapsed menu lists it, so the two cannot disagree about what the view offers
// or where a view is. Each view is a route of its own, so a view is a link, Back
// walks through them, and a bookmark lands on the moment it names.

import { routeShown } from "@cortex/lib/pages";

export type ViewKey = "graph" | "changes" | "activity" | "recalls" | "ontology" | "analysis";

export interface View {
  key: ViewKey;
  /** The route the view lives at, query and all. */
  to: string;
  /** The route a host's hidden-pages list can take away, for the views that can be left out. */
  page?: string;
}

/** The views in the order the bar shows them: the brain drawn, then the readings of it. */
const VIEWS: readonly View[] = [
  { key: "graph", to: "/" },
  { key: "changes", to: "/changes", page: "changes" },
  { key: "activity", to: "/activity", page: "activity" },
  { key: "recalls", to: "/recalls", page: "recalls" },
  { key: "ontology", to: "/ontology", page: "ontology" },
  { key: "analysis", to: "/analysis", page: "analysis" },
];

/**
 * The views this host shows, in bar order. The graph cannot be left out, and a
 * view drawn on a route with a second page (the ontology, whose versions panel
 * is a tab) stays while either of them is shown — the same rule the router uses.
 */
export function appViews(hidden?: ReadonlySet<string>): View[] {
  return VIEWS.filter((v) => !v.page || routeShown(`/${v.page}`, hidden));
}

/**
 * The view an address names: the one whose page the path is, and the entity
 * page, which is a record of the graph.
 */
export function activeView(pathname: string, views: readonly View[] = appViews()): ViewKey {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/" || path === "/entity") return "graph";
  return views.find((v) => v.page && `/${v.page}` === path)?.key ?? "graph";
}

/** Whether a path is one of the views at all (the bar is drawn there, and nowhere else). */
export function isViewPath(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, "") || "/";
  return path === "/" || path === "/entity" || VIEWS.some((v) => v.page && `/${v.page}` === path);
}
