// What the cortex view's own frame says (the counts, the search of its own pages'
// lists), in both languages. The pages keep their own strings
// (recalls-strings.ts, feedStrings.ts, and the rest), and the parts every
// page shares — the top bar's two points, its menu, the theme and language
// toggles — are the shared table's (lib/viewText).

import type { Strings } from "@/lib/i18n";
import { VIEW_TEXT, type ViewText } from "@/lib/viewText";

export interface ShellText extends ViewText {
  graphSize: string;
  nodes: string;
  edges: string;

  loading: string;

  // the connection state (the graph's rail draws it)
  source: (source: string) => string;
  offline: string;
  offlineDetail: string;
  connecting: string;
  connectingDetail: string;
  reconnecting: string;
  reconnectingDetail: string;
  pinnedTo: (when: string) => string;
  aPastInstant: string;
  pinnedDetail: string;
  live: string;
  pinRefused: (reason: string) => string;
  structureOnly: string;
  structureDetail: string;
  receiving: string;

  notFound: string;
  backToGraph: string;
}

export const SHELL_TEXT: Strings<ShellText> = {
  en: {
    ...VIEW_TEXT.en,
    graphSize: "Graph size",
    nodes: "nodes",
    edges: "edges",

    loading: "Loading",

    source: (source) => `Source: ${source}.`,
    offline: "Offline",
    offlineDetail: "Cannot reach the cortex view. Retrying.",
    connecting: "Connecting",
    connectingDetail: "Opening the live stream.",
    reconnecting: "Reconnecting",
    reconnectingDetail: "The stream dropped; the browser is retrying and will resume from the last change.",
    pinnedTo: (when) => `Pinned to ${when}`,
    aPastInstant: "a past instant",
    pinnedDetail: "Showing the brain as it was then; no live updates.",
    live: "Live",
    pinRefused: (reason) => `The pin was refused: ${reason}.`,
    structureOnly: "Structure only",
    structureDetail: "This source reports the graph but no activity or change events.",
    receiving: "Receiving updates.",

    notFound: "No such page",
    backToGraph: "Back to the graph",
  },
  zh: {
    ...VIEW_TEXT.zh,
    graphSize: "图谱规模",
    nodes: "个节点",
    edges: "条边",

    loading: "加载中",

    source: (source) => `数据源：${source}。`,
    offline: "离线",
    offlineDetail: "连不上实时视图，正在重试。",
    connecting: "连接中",
    connectingDetail: "正在打开实时数据流。",
    reconnecting: "重连中",
    reconnectingDetail: "数据流断开了；浏览器正在重试，恢复后会从上一条变更接着读。",
    pinnedTo: (when) => `固定在 ${when}`,
    aPastInstant: "过去某一刻",
    pinnedDetail: "显示的是大脑当时的样子，不会实时更新。",
    live: "实时",
    pinRefused: (reason) => `固定被拒绝：${reason}。`,
    structureOnly: "仅结构",
    structureDetail: "这个数据源只报告图谱，没有活动和变更事件。",
    receiving: "正在接收更新。",

    notFound: "没有这个页面",
    backToGraph: "回到图谱",
  },
};
