import type { Strings } from "@/lib/i18n";

// The ontology page's guide and instance browser copy. The model and versions
// surfaces keep their own longer tables; this one explains the page to someone
// who has never seen it and names the new instance browser.

export interface OntologyPageText {
  title: string;
  description: string;
  guideTitle: string;
  guideBody: string;
  guideModelTitle: string;
  guideModel: string;
  guideInstancesTitle: string;
  guideInstances: string;
  guideVersionsTitle: string;
  guideVersions: string;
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
      "The kinds of things the companion recognizes, their saved versions, and the instances the brain actually holds.",
    guideTitle: "How to read this page",
    guideBody:
      "The ontology is the model, not the data. The model tab draws the declared classes, their properties and links, and any draft the host derived from what the brain holds. The instances tab is the data side: every node the graph carries, grouped by its type, with a link into the graph inspector. The versions tab is the model's history. Nothing here writes to the graph.",
    guideModelTitle: "Model",
    guideModel:
      "Declared classes, properties, links and interfaces. A draft is a proposal derived from the store; it becomes a version only when the host registers it.",
    guideInstancesTitle: "Instances",
    guideInstances:
      "The records the brain actually holds, grouped by type. Select a type, then a record, to read its relations and provenance.",
    guideVersionsTitle: "Versions",
    guideVersions:
      "Every saved version of a schema, what it changed, and when it was the active validator. Pick two to compare them.",
    instancesTitle: "Instances",
    instancesDescription:
      "The graph's records, grouped by their type. This is the home of the old entity page; each record links into the Cortex graph inspector.",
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
    openInCortex: "Open in Cortex",
    clearSelection: "Clear selection",
    detailError: "This instance's record could not be read",
    notFound: "This node is not in the current graph.",
    instanceCount: (n) => `${n} ${n === 1 ? "instance" : "instances"}`,
  },
  zh: {
    title: "本体",
    description: "同伴认识的事物种类、它们的已保存版本，以及大脑实际持有的实例。",
    guideTitle: "如何阅读此页面",
    guideBody:
      "本体是模型，不是数据。模型标签绘制声明的类、属性和链接，以及宿主从大脑推导出的草案。实例标签是数据侧：图谱中的每个节点按类型分组，并可跳转到图谱检查器。版本标签是模型的历史。这里不会写入图谱。",
    guideModelTitle: "模型",
    guideModel: "声明的类、属性、链接和接口。草案是从存储推导的提议；只有宿主注册后才会成为版本。",
    guideInstancesTitle: "实例",
    guideInstances: "大脑实际持有的记录，按类型分组。选择类型，再选择记录，查看其关系和来源。",
    guideVersionsTitle: "版本",
    guideVersions: "模式的每个已保存版本、它改了什么，以及何时是活动校验器。选择两个即可比较。",
    instancesTitle: "实例",
    instancesDescription: "图谱中的记录，按类型分组。这里是旧实体页面的新家；每条记录都可跳转到 Cortex 图谱检查器。",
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
    openInCortex: "在 Cortex 中打开",
    clearSelection: "清除选择",
    detailError: "无法读取此实例的记录",
    notFound: "当前图谱中没有此节点。",
    instanceCount: (n) => `${n} 个实例`,
  },
};
