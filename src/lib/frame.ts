// The frame's pages, and where one page reaches another.
//
// Every page of eidos's frame is a page of its own, mounted side by side. The
// top bar names them all, and each page links to the others with a path
// relative to its own mount: `./` is the page itself, `../<other>/` is a
// sibling. Nothing here hard-codes the root, so a host serving the pages under
// a prefix gets the same bar working unchanged. The conversation lives at the
// site root and is reached through the wordmark, not a tab.

/** Which of the frame's pages a bar belongs to. */
export type FramePage = "memory" | "graph" | "people" | "ontology" | "tools" | "metrics" | "settings";

export interface FrameDestination {
  /** The page, also the key its label is kept under (lib/viewText). */
  key: FramePage;
  /** Where the link goes, relative to the page drawing it. */
  href: string;
  /** Whether this is the page the bar is drawn on. */
  current: boolean;
}

/** The chat lives at the site root; a framed page reaches it with two levels up. */
export const CHAT_HREF = "../../";

/**
 * The frame's pages, in the bar's order: memory, the graph, the people it
 * knows, its ontology, its tools, its metrics and its console.
 */
const PAGES: readonly FramePage[] = ["memory", "graph", "people", "ontology", "tools", "metrics", "settings"];

/** The mount path for each frame page. The graph is still mounted at /cortex/. */
const MOUNTS: Record<FramePage, string> = {
  memory: "memory",
  graph: "cortex",
  people: "people",
  ontology: "ontology",
  tools: "tools",
  metrics: "metrics",
  settings: "settings",
};

function destinationHref(page: FramePage, target: FramePage): string {
  if (target === page) return "./";
  return `../${MOUNTS[target]}/`;
}

/** The frame's destinations, as the page `page` draws them. */
export function frameDestinations(page: FramePage): FrameDestination[] {
  return PAGES.map((target) => ({
    key: target,
    href: destinationHref(page, target),
    current: target === page,
  }));
}
