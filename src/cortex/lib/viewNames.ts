// The brain's views, named, in both languages.
//
// One table, so the floating view bar and the collapsed menu cannot name the same
// view two ways. The graph takes its name from GRAPH_TEXT, so the label a person
// clicks and the label the page draws are one string.

import type { Strings } from "@/lib/i18n";
import { GRAPH_TEXT } from "@cortex/lib/graphStrings";
import type { ViewKey } from "@cortex/lib/views";

export type ViewNames = Record<ViewKey, string>;

export const VIEW_NAMES: Strings<ViewNames> = {
  en: {
    graph: GRAPH_TEXT.en.modeGraph,
    changes: "Changes",
    activity: "Activity",
    recalls: "Recalls",
    ontology: "Ontology",
    analysis: "Analysis",
  },
  zh: {
    graph: GRAPH_TEXT.zh.modeGraph,
    changes: "变更",
    activity: "活动",
    recalls: "召回",
    ontology: "本体",
    analysis: "分析",
  },
};
