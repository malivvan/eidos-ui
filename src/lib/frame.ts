// The frame's pages, and where one page reaches another.
//
// Every page of eidos's frame — the cortex view, the settings console and the
// tools page — is a page of its own, mounted side by side (`/cortex/`,
// `/settings/`, `/tools/`). So the top bar names them all, and each page links
// to the others with a path relative to its own mount: `./` is the page itself,
// `../<other>/` is a sibling. Nothing here hard-codes the root, so a host
// serving the pages under a prefix gets the same bar working unchanged.

/** Which of the frame's pages a bar belongs to. */
export type FramePage = "cortex" | "settings" | "tools";

export interface FrameDestination {
  /** The page, also the key its label is kept under (lib/viewText). */
  key: FramePage;
  /** Where the link goes, relative to the page drawing it. */
  href: string;
  /** Whether this is the page the bar is drawn on. */
  current: boolean;
}

/** The frame's pages, in the bar's order: the brain, its console, its tools. */
const PAGES: readonly FramePage[] = ["cortex", "settings", "tools"];

/** The frame's destinations, as the page `page` draws them. */
export function frameDestinations(page: FramePage): FrameDestination[] {
  return PAGES.map((target) => ({
    key: target,
    href: target === page ? "./" : `../${target}/`,
    current: target === page,
  }));
}
