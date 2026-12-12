// The pages a host left out of this view.
//
// A host that mounts the view as one page of its own product can leave pages
// out (`WithoutPages` on the host). The server writes them into the index beside
// the base tag, as <meta name="cortex-hidden-pages" content="recalls
// ontology">, so they are known before the first paint and fixed for the life
// of the page. A page left out is absent rather than empty: not in the view bar
// or the menu, not in the router, and no page that stays draws a link to it. The
// graph cannot be left out.

/** The pages a host can leave out, by their path under the view's root. */
export type OptionalPage = "activity" | "recalls" | "analysis";

const META = 'meta[name="cortex-hidden-pages"]';

/** The page names in the meta tag's content: space separated, in any order. */
export function parseHiddenPages(content: string | null | undefined): ReadonlySet<string> {
  return new Set((content ?? "").split(/\s+/).filter(Boolean));
}

let cached: ReadonlySet<string> | null = null;

/** The pages this view leaves out. Empty outside a browser, and under the dev server, which writes no tag. */
export function hiddenPages(): ReadonlySet<string> {
  if (cached) return cached;
  const content = typeof document === "undefined" ? null : document.querySelector(META)?.getAttribute("content");
  cached = parseHiddenPages(content);
  return cached;
}

/** The page an app path names: "/recalls?trace=x" is "recalls", "/" is "". */
export function pageOf(path: string): string {
  return path.replace(/^\/+/, "").split(/[/?#]/, 1)[0] ?? "";
}

/** Whether the page at this app path is part of this view. */
export function pageShown(path: string, hidden: ReadonlySet<string> = hiddenPages()): boolean {
  return !hidden.has(pageOf(path));
}

/** Whether the app route at this path is part of this view. */
export function routeShown(path: string, hidden: ReadonlySet<string> = hiddenPages()): boolean {
  return pageShown(path, hidden);
}
