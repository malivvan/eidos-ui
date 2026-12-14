// What the graph page remembers about how it is being looked at: the
// selection, what an answer lit, the filters, which panels are open. The graph
// itself stays in the live store; this is only the view of it.

import { create } from "zustand";
import type { AskAnswer, CypherAnswer, Edge, FindResult, Node } from "@cortex/api";
import { NO_FILTERS, type Filters, type GraphGroup } from "@cortex/lib/graph/model";
import type { ColorMode } from "@cortex/lib/graph/scene";
import type { Targets } from "@cortex/lib/graph/rail";
import type { PathNote } from "@cortex/lib/graphStrings";

export type ExploreMode = "find" | "ask" | "cypher";

export type ExploreResult =
  | { status: "idle" }
  | { status: "loading"; mode: ExploreMode }
  | { status: "error"; mode: ExploreMode; message: string }
  | { status: "find"; results: FindResult[] }
  | { status: "ask"; answer: AskAnswer }
  | { status: "cypher"; answer: CypherAnswer; fresh: number };

export interface Panels {
  explore: boolean;
  legend: boolean;
  rail: boolean;
  controls: boolean;
  contract: boolean;
}

export type MobilePanel = "none" | "inspector" | "rail" | "legend" | "controls" | "results" | "contract";

export type GraphDrawerPanel = "activity" | "recalls";

export type PathPick = "off" | "first" | "second";

const PANELS_KEY = "cortex.view.graph.panels.v1";
/** The key this page wrote before the view had its own storage namespace. */
const LEGACY_PANELS_KEY = "cortex.cortexview.graph.panels.v1";

interface Stored {
  panels?: Partial<Panels>;
  flow?: boolean;
  labels?: boolean;
  showCoOccurs?: boolean;
}

function readStored(): Stored {
  try {
    const raw = localStorage.getItem(PANELS_KEY) ?? localStorage.getItem(LEGACY_PANELS_KEY);
    return raw ? (JSON.parse(raw) as Stored) : {};
  } catch {
    return {};
  }
}

/** The filter posture, kept under its own key so the panel/flow record is untouched. */
const FILTERS_KEY = "cortex.view.graph.filters.v1";

interface StoredFilters {
  linkedOnly?: boolean;
  hiddenGroups?: GraphGroup[];
}

function readStoredFilters(): StoredFilters {
  try {
    const raw = localStorage.getItem(FILTERS_KEY);
    return raw ? (JSON.parse(raw) as StoredFilters) : {};
  } catch {
    return {};
  }
}

export function persistFilters(s: GraphUI): void {
  try {
    localStorage.setItem(
      FILTERS_KEY,
      JSON.stringify({ linkedOnly: s.filters.linkedOnly, hiddenGroups: [...s.filters.hiddenGroups] }),
    );
  } catch {
    // not remembered; the page still works
  }
}

/** Panels start open on a desktop and shut on a phone, until a person decides. */
export function defaultPanels(narrow: boolean): Panels {
  return { explore: true, legend: !narrow, rail: !narrow, controls: false, contract: false };
}

export const isNarrow = () => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;

export function readOptions(search: string) {
  const q = new URLSearchParams(search);
  const flag = (k: string) => (q.has(k) ? q.get(k) !== "0" : undefined);
  const spin = Number(q.get("spin"));
  return {
    panels: q.get("panels") !== "0",
    explore: q.get("explore") !== "0",
    contract: q.get("contract") !== "0",
    glow: flag("glow"),
    flow: flag("flow"),
    fit: q.get("fit") !== "0",
    spin: Number.isFinite(spin) && spin > 0 ? spin : 0,
    color: (q.get("color") === "grade" || q.get("color") === "recalls" ? q.get("color") : "type") as ColorMode,
    bg: /^[0-9a-f]{6}$/i.test(q.get("bg") ?? "") ? `#${q.get("bg")}` : null,
    q: q.get("q") ?? "",
    type: q.get("type") ?? "",
    edge: q.get("edge") ?? "",
    focus: q.get("focus") ?? "",
    hops: Math.max(0, Math.min(3, Number(q.get("hops")) || 0)),
    find: q.get("find") ?? "",
    ask: q.get("ask") ?? "",
    cypher: q.get("cypher") ?? "",
    // Colouring by recalls and replaying one read the recall log, which is
    // part of the graph view now.
    replay: q.get("replay") ?? "",
    panel: q.get("panel") === "activity" || q.get("panel") === "recalls" ? (q.get("panel") as GraphDrawerPanel) : null,
  };
}

export const OPTS = typeof location === "undefined" ? readOptions("") : readOptions(location.search);

export interface GraphUI {
  selected: string | null;
  selectedEdge: string | null;
  hovered: string | null;
  hoverEdge: string | null;
  highlight: ReadonlySet<string>;
  highlightFly: number;
  query: string;
  preview: Targets | null;
  path: { nodes: ReadonlySet<string>; edges: ReadonlySet<string>; ids: string[] } | null;
  pick: PathPick;
  pathFrom: string | null;
  pathNote: PathNote;

  filters: Filters;
  colorMode: ColorMode;
  flow: boolean;
  labels: boolean;
  orbit: boolean;

  explored: { nodes: ReadonlyMap<string, Node>; edges: ReadonlyMap<string, Edge> };
  mode: ExploreMode;
  result: ExploreResult;
  resultsOpen: boolean;
  lastQuery: { mode: ExploreMode; text: string } | null;

  panels: Panels;
  mobile: MobilePanel;
  panel: GraphDrawerPanel | null;
  toast: string;
  /** Bumped to ask the search box for focus. */
  focusSearch: number;

  set: (patch: Partial<GraphUI>) => void;
  setPanel: (name: keyof Panels, open: boolean) => void;
  setGraphPanel: (panel: GraphDrawerPanel | null) => void;
  toggleType: (type: string) => void;
  togglePredicate: (predicate: string) => void;
  toggleGroup: (group: GraphGroup) => void;
  setLinkedOnly: (on: boolean) => void;
  setCoOccurs: (on: boolean) => void;
  showAll: () => void;
}

const stored = readStored();
const storedFilters = readStoredFilters();

export const useGraphUI = create<GraphUI>()((set, get) => ({
  selected: null,
  selectedEdge: null,
  hovered: null,
  hoverEdge: null,
  highlight: new Set(),
  highlightFly: 0,
  query: OPTS.q,
  preview: null,
  path: null,
  pick: "off",
  pathFrom: null,
  pathNote: { kind: "none" },

  filters: {
    ...NO_FILTERS,
    showCoOccurs: stored.showCoOccurs ?? false,
    linkedOnly: storedFilters.linkedOnly ?? true,
    hiddenGroups: new Set(storedFilters.hiddenGroups ?? []),
  },
  colorMode: OPTS.color,
  flow: OPTS.flow ?? stored.flow ?? !isNarrow(),
  labels: stored.labels ?? true,
  orbit: false,

  explored: { nodes: new Map(), edges: new Map() },
  mode: "find",
  result: { status: "idle" },
  resultsOpen: true,
  lastQuery: null,

  panels: { ...defaultPanels(isNarrow()), ...stored.panels },
  mobile: "none",
  panel: OPTS.panel,
  toast: "",
  focusSearch: 0,

  set: (patch) => set(patch),
  setPanel: (name, open) => {
    const panels = { ...get().panels, [name]: open };
    set({ panels });
    persist(get());
  },
  setGraphPanel: (panel) => {
    set({ panel });
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (panel) url.searchParams.set("panel", panel);
      else url.searchParams.delete("panel");
      window.history.replaceState(window.history.state, "", url.toString());
    }
  },
  toggleType: (type) => {
    const f = get().filters;
    const hidden = new Set(f.hiddenTypes);
    if (!hidden.delete(type)) hidden.add(type);
    set({ filters: { ...f, hiddenTypes: hidden } });
  },
  togglePredicate: (predicate) => {
    const f = get().filters;
    const hidden = new Set(f.hiddenPredicates);
    if (!hidden.delete(predicate)) hidden.add(predicate);
    set({ filters: { ...f, hiddenPredicates: hidden } });
  },
  toggleGroup: (group) => {
    const f = get().filters;
    const hidden = new Set(f.hiddenGroups);
    if (!hidden.delete(group)) hidden.add(group);
    set({ filters: { ...f, hiddenGroups: hidden } });
    persistFilters(get());
  },
  setLinkedOnly: (on) => {
    set({ filters: { ...get().filters, linkedOnly: on } });
    persistFilters(get());
  },
  setCoOccurs: (on) => {
    set({ filters: { ...get().filters, showCoOccurs: on } });
    persist(get());
  },
  showAll: () => {
    const f = get().filters;
    set({
      filters: {
        ...f,
        hiddenTypes: new Set(),
        hiddenPredicates: new Set(),
        hiddenGroups: new Set(),
        linkedOnly: false,
      },
    });
    persistFilters(get());
  },
}));

export function persist(s: GraphUI): void {
  try {
    // Controls and the contract are popovers: they open when asked and are not remembered.
    const { explore, legend, rail } = s.panels;
    const payload: Stored = { panels: { explore, legend, rail }, flow: s.flow, labels: s.labels, showCoOccurs: s.filters.showCoOccurs };
    localStorage.setItem(PANELS_KEY, JSON.stringify(payload));
  } catch {
    // not remembered; the page still works
  }
}

useGraphUI.subscribe((s, prev) => {
  if (s.flow !== prev.flow || s.labels !== prev.labels) persist(s);
  if (s.filters.linkedOnly !== prev.filters.linkedOnly || s.filters.hiddenGroups !== prev.filters.hiddenGroups) {
    persistFilters(s);
  }
});
