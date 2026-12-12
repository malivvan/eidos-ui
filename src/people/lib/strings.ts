import type { Strings } from "@/lib/i18n";

// The people view's copy. The wire words (kinds, origins, confidentiality
// levels) are named by the shared modules; this table is the page's own
// furniture, so the roster and a person's page say the same thing in both
// languages.

export interface PeopleText {
  title: string;
  description: string;
  loading: string;
  loadError: string;
  emptyTitle: string;
  emptyHint: string;

  /** The roster's toolbar. */
  searchPlaceholder: string;
  filterAuthority: string;
  allAuthorities: string;
  filterKind: string;
  allKinds: string;
  sortBy: string;
  sortName: string;
  sortTrust: string;
  sortEdges: string;
  sortLast: string;
  ascending: string;
  descending: string;
  retry: string;

  /** The table's headings and cells. */
  colName: string;
  colType: string;
  colKinds: string;
  colOrigin: string;
  colTrust: string;
  colEdges: string;
  colLast: string;
  lastUnavailable: string;
  noMatch: string;
  noMatchHint: string;
  unresolved: string;
  trustMax: (max: string) => string;
  edgeCountHint: (trustEdges: number, graphEdges: number) => string;
  openPerson: (name: string) => string;

  /** What could not be read. */
  sourcesUnavailable: string;
  sourceGraph: string;
  sourceInterpersonal: string;
  sourceConsents: string;
  sourceMemories: string;
  sourceSharing: string;

  /** The empty state's pointer to the queue that gives memories a subject. */
  classificationLink: string;
}

export const PEOPLE_TEXT: Strings<PeopleText> = {
  en: {
    title: "People",
    description:
      "Everyone the companion knows, the trust edges between them, and what they have consented to share.",
    loading: "Reading the people…",
    loadError: "The people view could not be read",
    emptyTitle: "No one tracked yet.",
    emptyHint:
      "People appear here when the companion meets them or proposes a relationship. Resolving the pending classification queue also gives memories someone to point at.",

    searchPlaceholder: "Search a name, profile id or node id",
    filterAuthority: "Origin",
    allAuthorities: "Any origin",
    filterKind: "Relationship",
    allKinds: "Any relationship",
    sortBy: "Sort by",
    sortName: "Name",
    sortTrust: "Trust",
    sortEdges: "Edges",
    sortLast: "Last interaction",
    ascending: "Ascending",
    descending: "Descending",
    retry: "Try again",

    colName: "Name",
    colType: "Type",
    colKinds: "Relationships",
    colOrigin: "Origin",
    colTrust: "Trust",
    colEdges: "Edges",
    colLast: "Last interaction",
    lastUnavailable: "The host does not expose a person's last interaction to this page yet.",
    noMatch: "No one matches these filters.",
    noMatchHint: "Clear the search, or choose a different origin or relationship.",
    unresolved: "profile only",
    trustMax: (max) => `max ${max}`,
    edgeCountHint: (trustEdges, graphEdges) =>
      `${trustEdges} trust ${trustEdges === 1 ? "edge" : "edges"} between people; ${graphEdges} graph ${graphEdges === 1 ? "edge" : "edges"} touch this person.`,
    openPerson: (name) => `Open ${name}`,

    sourcesUnavailable: "Some surfaces did not answer. What did answer is shown below.",
    sourceGraph: "Graph",
    sourceInterpersonal: "Trust edges",
    sourceConsents: "Consent records",
    sourceMemories: "Review queue",
    sourceSharing: "Sharing policy",

    classificationLink: "Open the classification queue",
  },
  zh: {
    title: "人物",
    description: "同伴认识的每一个人、人与人之间的信任关系，以及他们同意分享的内容。",
    loading: "正在读取人物…",
    loadError: "无法读取人物视图",
    emptyTitle: "还没有记录任何人。",
    emptyHint:
      "当同伴遇见某人或提议一段关系时，人物会出现在这里。处理待分类队列也会让记忆有明确的对象。",

    searchPlaceholder: "搜索姓名、联系人 ID 或节点 ID",
    filterAuthority: "来源",
    allAuthorities: "任何来源",
    filterKind: "关系",
    allKinds: "任何关系",
    sortBy: "排序",
    sortName: "姓名",
    sortTrust: "信任",
    sortEdges: "关系数",
    sortLast: "最近互动",
    ascending: "升序",
    descending: "降序",
    retry: "重试",

    colName: "姓名",
    colType: "类型",
    colKinds: "关系",
    colOrigin: "来源",
    colTrust: "信任",
    colEdges: "关系数",
    colLast: "最近互动",
    lastUnavailable: "宿主尚未向此页面提供每个人的最近互动时间。",
    noMatch: "没有符合筛选条件的人。",
    noMatchHint: "清除搜索，或换一个来源/关系。",
    unresolved: "仅联系人",
    trustMax: (max) => `最高 ${max}`,
    edgeCountHint: (trustEdges, graphEdges) =>
      `人与人之间有 ${trustEdges} 条信任关系；图谱中有 ${graphEdges} 条边连接到此人。`,
    openPerson: (name) => `打开 ${name}`,

    sourcesUnavailable: "部分界面没有响应。下方显示的是已读取到的内容。",
    sourceGraph: "图谱",
    sourceInterpersonal: "信任关系",
    sourceConsents: "同意记录",
    sourceMemories: "待分类队列",
    sourceSharing: "分享策略",

    classificationLink: "打开分类队列",
  },
};
