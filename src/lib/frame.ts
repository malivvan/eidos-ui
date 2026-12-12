// The frame's pages, and where one page reaches another.
//
// Every page of eidos's frame — the cortex view, the memory browser, the people
// view, the ontology page, the settings console and the tools page — is a page
// of its own, mounted side by side. So the top bar names them all, and each page links
// to the others with a path relative to its own mount: `./` is the page itself,
// `../<other>/` is a sibling. Nothing here hard-codes the root, so a host
// serving the pages under a prefix gets the same bar working unchanged.

/** Which of the frame's pages a bar belongs to. */
export type FramePage = "chat" | "cortex" | "memory" | "people" | "ontology" | "tools" | "settings";

export interface FrameDestination {
  /** The page, also the key its label is kept under (lib/viewText). */
  key: FramePage;
  /** Where the link goes, relative to the page drawing it. */
  href: string;
  /** Whether this is the page the bar is drawn on. */
  current: boolean;
}

/**
 * The frame's pages, in the bar's order: the conversation, the brain, its
 * memory, the people it knows, its ontology, its tools, its console. The chat
 * draws no bar of its own, but every framed page names it first so the
 * conversation is always one step away.
 */
const PAGES: readonly FramePage[] = ["chat", "cortex", "memory", "people", "ontology", "tools", "settings"];

/**
 * Where a destination sits relative to the page drawing it.
 *
 * A sibling is `../<page>/`. The chat is the one exception: by contract it is
 * served at the site root, not as a sibling mount (Decision 3), so a framed page
 * reaches it with two levels up — `/cortex/` and `/prod/cortex/` both land on
 * `/`. Its own link is `./`, the page it is already on.
 */
function destinationHref(page: FramePage, target: FramePage): string {
  if (target === page) return "./";
  if (target === "chat") return "../../";
  return `../${target}/`;
}

/** The frame's destinations, as the page `page` draws them. */
export function frameDestinations(page: FramePage): FrameDestination[] {
  return PAGES.map((target) => ({
    key: target,
    href: destinationHref(page, target),
    current: target === page,
  }));
}
