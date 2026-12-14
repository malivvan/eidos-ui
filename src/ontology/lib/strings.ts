import type { Strings } from "@/lib/i18n";

// The ontology page's workflow copy and instance browser text. Help lives in
// the empty state, the draft notice and the controls themselves; this table
// names those moments and the instance browser.

export interface OntologyPageText {
  title: string;
  description: string;
  emptyModelTitle: string;
  emptyModelBody: string;
  startDraft: string;
  controlsHint: string;
  draftNotice: string;
  draftTitle: string;
  draftWhat: string;
  draftHow: string;
  draftNotesTitle: string;
  retry: string;
  instancesTitle: string;
  instancesDescription: string;
  searchPlaceholder: string;
  types: string;
  loading: string;
  error: string;
  empty: string;
  noMatch: string;
  selectInstance: string;
  instanceId: string;
  relations: string;
  noRelations: string;
  outgoing: string;
  incoming: string;
  record: string;
  content: string;
  grade: string;
  why: string;
  source: string;
  producer: string;
  at: string;
  fields: string;
  history: string;
  historySummary: (lines: number, versions: number) => string;
  openInCortex: string;
  clearSelection: string;
  detailError: string;
  notFound: string;
  instanceCount: (n: number) => string;
}

export const ONTOLOGY_PAGE_TEXT: Strings<OntologyPageText> = {
  en: {
    title: "Ontology",
    description:
      "The vocabulary the companion declares for the brain, beside the records it actually holds.",
    emptyModelTitle: "No ontology is saved in this brain yet",
    emptyModelBody:
      "Derive a draft from what the brain already holds to see the types and links a schema could declare, then review its open decisions.",
    startDraft: "Draft a model from the brain",
    controlsHint:
      "This is the saved vocabulary. Switch Draft on to derive a proposal from what this brain already holds; nothing here is saved.",
    draftNotice:
      "Draft derived from the store, not saved. Review the decisions and changes below; registering it is the host's job (ontology_save).",
    draftTitle: "Draft — nothing has been saved",
    draftWhat:
      "This is a vocabulary proposed from the records this brain already holds. It is a review aid, not a schema in effect.",
    draftHow:
      "Start with the questions under To decide: each group explains a choice the data cannot make on its own, and each item gives the reason and its evidence. Adjust Threshold to hide rare types. When the draft is what you want, it must be registered through the host's ontology_save — this page never writes.",
    draftNotesTitle: "Derivation notes",
    retry: "Try again",
    instancesTitle: "Instances",
    instancesDescription:
      "Pick a type, then a record, to read its graph relations, source record and history.",
    searchPlaceholder: "Search a type, name or node id",
    types: "Types",
    loading: "Reading the graph…",
    error: "The instance graph could not be read",
    empty: "The graph holds no instances.",
    noMatch: "No type or instance matches the search.",
    selectInstance: "Select a type, then an instance, to see its relations and provenance.",
    instanceId: "Node id",
    relations: "Relations",
    noRelations: "No relations on the graph for this instance.",
    outgoing: "Outgoing",
    incoming: "Incoming",
    record: "Record",
    content: "Content",
    grade: "Grade",
    why: "Why",
    source: "Source",
    producer: "Producer",
    at: "Recorded",
    fields: "Fields",
    history: "History",
    historySummary: (lines, versions) => `${lines} relation lines · ${versions} node versions`,
    openInCortex: "Open in Graph",
    clearSelection: "Clear selection",
    detailError: "This instance's record could not be read",
    notFound: "This node is not in the current graph.",
    instanceCount: (n) => `${n} ${n === 1 ? "instance" : "instances"}`,
  },
  zh: {
    title: "本体",
    description: "同伴为大脑声明的词汇，以及大脑实际持有的记录。",
    emptyModelTitle: "这个大脑还没有保存本体",
    emptyModelBody: "从大脑已有记录推导一份草案，看看模式可以声明哪些类型和链接，再检查它留下的待决定问题。",
    startDraft: "从大脑推导模型",
    controlsHint: "这是已保存的词汇。打开“草案”即可从大脑已有记录推导提议；这里不会保存任何内容。",
    draftNotice: "草案从存储推导，尚未保存。请检查下面的决策与变更；注册它是宿主的职责（ontology_save）。",
    draftTitle: "草案——尚未保存",
    draftWhat: "这是根据大脑已有记录推导出的词汇提议，只是供审阅的参考，并非已生效或已保存的模式。",
    draftHow: "先看“待决定”下面的问题：每一组说明数据无法替你作出的选择，每条问题都给出原因与证据。可用“阈值”隐藏少见类型。确认要保留时，需要通过宿主的 ontology_save 注册——本页面不会写入。",
    draftNotesTitle: "推导说明",
    retry: "重试",
    instancesTitle: "实例",
    instancesDescription: "选择类型，再选择一条记录，查看它的图谱关系、来源记录与历史。",
    searchPlaceholder: "搜索类型、名称或节点 ID",
    types: "类型",
    loading: "正在读取图谱…",
    error: "无法读取实例图谱",
    empty: "图谱中没有实例。",
    noMatch: "没有符合搜索的类型或实例。",
    selectInstance: "选择类型，再选择实例，以查看其关系和来源。",
    instanceId: "节点 ID",
    relations: "关系",
    noRelations: "此实例在图谱中没有关系。",
    outgoing: "出边",
    incoming: "入边",
    record: "记录",
    content: "内容",
    grade: "等级",
    why: "原因",
    source: "来源",
    producer: "生产者",
    at: "记录时间",
    fields: "字段",
    history: "历史",
    historySummary: (lines, versions) => `${lines} 条关系线 · ${versions} 个节点版本`,
    openInCortex: "在图谱中打开",
    clearSelection: "清除选择",
    detailError: "无法读取此实例的记录",
    notFound: "当前图谱中没有此节点。",
    instanceCount: (n) => `${n} 个实例`,
  },
};
