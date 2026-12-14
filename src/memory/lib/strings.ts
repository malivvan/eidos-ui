import type { Strings } from "@/lib/i18n";
import type { MemoryCurationGroup, MemorySource } from "@/lib/memory";

export type MemoryTab = "browse" | "search" | "write" | "curation" | "classification";

export interface MemoryText {
  title: string;
  description: string;
  loading: string;
  loadError: string;
  retry: string;
  tabs: Record<MemoryTab, string>;

  browseTitle: string;
  browseDescription: string;
  browseSourceNote: string;
  browseEmpty: string;
  browseEmptyHint: string;
  browseNoMatch: string;
  browseNoMatchHint: string;
  browseSearchPlaceholder: string;
  browseType: string;
  browseAllTypes: string;
  browseTier: string;
  browseAllTiers: string;
  browseImportance: string;
  browseAllImportance: string;
  browseTag: string;
  browseAllTags: string;
  browseConfidentiality: string;
  browseAllConfidentiality: string;
  browseFrom: string;
  browseTo: string;
  browseClear: string;
  browseSubject: string;
  browseClearSubject: string;
  browseOpen: string;
  browseColWhen: string;
  browseColType: string;

  detailBack: string;
  detailTitle: string;
  detailContent: string;
  detailProvenance: string;
  detailType: string;
  detailTier: string;
  detailImportance: string;
  detailSalience: string;
  detailEmotional: string;
  detailSubjects: string;
  detailTags: string;
  detailTimestamp: string;
  detailSource: string;
  detailConfidentiality: string;
  detailExplicitConsent: string;
  detailGrade: string;
  detailAuthor: string;
  detailId: string;
  yes: string;
  no: string;
  /** The Content card's edit toggle and its explicit-save controls. */
  detailEditContent: string;
  detailEditContentHint: string;
  detailContentRequired: string;
  detailSave: string;
  detailSaving: string;
  detailCancel: string;
  /** The confidentiality select inside Provenance. */
  detailLevelPlaceholder: string;
  detailClassifyHint: string;
  /** The accessible name of a copy affordance, e.g. "Copy Timestamp". */
  detailCopy: (label: string) => string;
  /** How the provenance column explains its click-to-copy values. */
  detailCopyHint: string;
  detailDeleteMovedTitle: string;
  detailDeleteMoved: string;
  detailActionsUnavailable: string;
  detailNotFound: string;
  detailSaved: string;

  writeTitle: string;
  writeDescription: string;
  writeUnavailable: string;
  writeRememberTitle: string;
  writeRememberDescription: string;
  writeClassifyTitle: string;
  writeClassifyDescription: string;
  writeClassifyUnavailable: string;
  writeSaved: (id: string) => string;

  searchTitle: string;
  searchDescription: string;
  searchPlaceholder: string;
  searchButton: string;
  searching: string;
  searchEmpty: string;
  searchError: string;
  searchUnavailable: string;
  searchNote: string;
  searchMemories: string;
  searchPassages: string;
  searchFacts: string;
  searchScore: string;
  searchOpen: string;
  searchFullUnavailable: string;

  curationTitle: string;
  curationDescription: string;
  curationUnavailable: string;
  curationGroups: Record<MemoryCurationGroup, { title: string; description: string }>;
  curationConflictsNote: string;
  curationPromoteNote: string;
  curationPendingTitle: string;
  curationPendingDescription: string;
  curationNoPending: string;
  curationNoOperations: string;
  /** The moved card for controls that now live in Settings → Destructive Actions. */
  curationMovedTitle: string;
  curationMovedBody: string;
  curationMovedOpen: string;
  copyId: string;
  copied: string;

  /** The classification review queue (Memory tab classification). */
  classificationTitle: string;
  classificationDescription: string;
  classificationLoading: string;
  classificationError: string;
  classificationEmpty: string;
  classificationEmptyHint: string;
  classificationCurrent: string;
  classificationShowMore: string;
  classificationShowLess: string;
  classificationLevel: string;
  classificationLevelPlaceholder: string;
  classificationSubjects: string;
  classificationSubjectsPlaceholder: string;
  classificationConsent: string;
  classificationClassify: string;
  classificationClassifying: string;
  classificationLevelRequired: string;
  classificationRemaining: (n: number) => string;
  classificationClassifiedNotice: (name: string, value: string) => string;

  types: Record<string, string>;
  tiers: Record<string, string>;
  importance: Record<string, string>;
  sources: Record<MemorySource, string>;

  run: string;
  running: string;
  result: string;
  error: string;
  stringsHint: string;
  secretStored: string;
  secretMissing: string;
  confirmDefault: string;
}

const en: MemoryText = {
  title: "Memory",
  description:
    "Browse what the host exposes, write and classify new memories, search what the brain knows, and curate the memory systems.",
  loading: "Reading the memory surfaces…",
  loadError: "The memory surfaces could not be read",
  retry: "Try again",
  tabs: { browse: "Browse", search: "Search", write: "Write", curation: "Curation", classification: "Classification" },

  browseTitle: "Browse memories",
  browseDescription: "The rows the host exposes, newest first.",
  browseSourceNote:
    "The host has no general memory listing yet. This browser shows the classification review queue and pending extraction candidates; a full memory index read is a Go-side follow-up.",
  browseEmpty: "No memories in the exposed queues.",
  browseEmptyHint:
    "The review queue is for memories awaiting classification; pending extractions appear when memory extraction is enabled. A full memory index is not exposed.",
  browseNoMatch: "No memory matches these filters.",
  browseNoMatchHint: "Clear the search or choose another type, tier, tag or confidentiality level.",
  browseSearchPlaceholder: "Search content, tags, subject ids or memory id",
  browseType: "Type",
  browseAllTypes: "Any type",
  browseTier: "Tier",
  browseAllTiers: "Any tier",
  browseImportance: "Importance",
  browseAllImportance: "Any importance",
  browseTag: "Tag",
  browseAllTags: "Any tag",
  browseConfidentiality: "Confidentiality",
  browseAllConfidentiality: "Any level",
  browseFrom: "From",
  browseTo: "To",
  browseClear: "Clear filters",
  browseSubject: "About",
  browseClearSubject: "Clear subject",
  browseOpen: "Open memory",
  browseColWhen: "When",
  browseColType: "Type",

  detailBack: "All memories",
  detailTitle: "Memory",
  detailContent: "Content",
  detailProvenance: "Provenance",
  detailType: "Type",
  detailTier: "Tier",
  detailImportance: "Importance",
  detailSalience: "Salience",
  detailEmotional: "Emotional weight",
  detailSubjects: "People this is about",
  detailTags: "Tags",
  detailTimestamp: "Recorded",
  detailSource: "Read from",
  detailConfidentiality: "Confidentiality",
  detailExplicitConsent: "Requires consent",
  detailGrade: "Grade",
  detailAuthor: "Author",
  detailId: "Memory id",
  yes: "Yes",
  no: "No",
  detailEditContent: "Edit content",
  detailEditContentHint:
    "The host's update operation saves the text you write here. The record keeps its id, scores, tags and history.",
  detailContentRequired: "Content cannot be empty.",
  detailSave: "Save",
  detailSaving: "Saving…",
  detailCancel: "Cancel",
  detailLevelPlaceholder: "Choose a level",
  detailClassifyHint: "The classifier keeps the people this is about and the consent floor it carries.",
  detailCopy: (label) => `Copy ${label}`,
  detailCopyHint: "Click any value to copy it exactly as the host sent it.",
  detailDeleteMovedTitle: "Deletion lives in Settings",
  detailDeleteMoved:
    "Deletion is not done here. It lives in Settings → Destructive Actions, where the page shows the record and asks you to reproduce part of it before anything is removed.",
  detailActionsUnavailable: "The host did not offer update or classify for this memory; the content stays read-only.",
  detailNotFound: "No exposed memory has this id.",
  detailSaved: "Saved; the list was re-read.",

  writeTitle: "Write a memory",
  writeDescription:
    "The host's remember operation stores content, type, importance, tags and emotional weight. Classification is a second explicit step because remember does not take confidentiality.",
  writeUnavailable: "The host did not offer the remember operation.",
  writeRememberTitle: "Remember",
  writeRememberDescription: "Store one memory. Salience and decay are computed from its type, importance and emotional weight.",
  writeClassifyTitle: "Classify the new memory",
  writeClassifyDescription:
    "The new memory's id is fixed. Set its confidentiality, subject references and consent floor, then save.",
  writeClassifyUnavailable: "The host did not offer classification, so the new memory stays unclassified.",
  writeSaved: (id) => `Saved memory ${id}.`,

  searchTitle: "Search the brain",
  searchDescription:
    "The graph's ask surface returns memories, passages and facts for a question. It is the same read the graph's Ask uses.",
  searchPlaceholder: "What does the brain know?",
  searchButton: "Search",
  searching: "Searching…",
  searchEmpty: "No results.",
  searchError: "The search failed",
  searchUnavailable: "This host does not expose the ask surface.",
  searchNote:
    "The separate recall and knowledge_search tool endpoints are not exposed to this console; this search uses /cortex/api/ask. A dedicated memory search read is a follow-up.",
  searchMemories: "Memories",
  searchPassages: "Passages",
  searchFacts: "Facts",
  searchScore: "score",
  searchOpen: "Open in the browser",
  searchFullUnavailable: "This result is not in the listable queues, so its full memory record is not readable here.",

  curationTitle: "Curation",
  curationDescription:
    "The memory, episode, knowledge, conflict and companion-state operations that used to sit in Settings, grouped by intent. Every form keeps the host's own fields and confirmation.",
  curationUnavailable: "The host did not offer these operations.",
  curationGroups: {
    review: { title: "Review & promote", description: "Accept or reject extracted facts, and record a distilled insight." },
    curate: { title: "Curate & retain", description: "Distill, prune, clear, record or archive episodes, and backfill embeddings." },
    knowledge: { title: "Knowledge", description: "Record a distilled lesson under a topic." },
    conflicts: { title: "Conflicts", description: "Detect, propose and resolve contradictions." },
    behavior: { title: "Behavior & opinions", description: "Stances, decisions, evidence, hypotheses and parameters." },
    maintenance: { title: "State & maintenance", description: "Reflection, cache, lifeboat, working memory, action log and proactive state." },
  },
  curationConflictsNote:
    "The host exposes conflict actions but not a conflict list. Detect or propose first, then resolve by id; a conflict browser needs a list read on the Go side.",
  curationPromoteNote:
    "There is no direct promote operation. knowledge.learn records the distilled insight; episode.lesson attaches a lesson to an episode.",
  curationPendingTitle: "Pending extractions",
  curationPendingDescription: "These queued facts are the ids the accept and reject forms take.",
  curationNoPending: "No pending extractions.",
  curationNoOperations: "No operations in this group on this host.",
  curationMovedTitle: "Removal moved to Settings",
  curationMovedBody:
    "The controls that remove or overwrite data now live in Settings → Destructive Actions, each behind a confirmation or a typed challenge. The forms below only add or classify.",
  curationMovedOpen: "Open Destructive Actions",
  copyId: "Copy id",
  copied: "Copied",

  classificationTitle: "Review queue",
  classificationDescription:
    "Every memory the host tagged needs-classification. Each card shows what the memory says and the level it carries now; setting a level takes it out of the queue.",
  classificationLoading: "Reading the review queue…",
  classificationError: "The review queue could not be read",
  classificationEmpty: "Every memory is classified.",
  classificationEmptyHint: "Nothing on this brain is tagged needs-classification.",
  classificationCurrent: "Current level",
  classificationShowMore: "Show full content",
  classificationShowLess: "Show less",
  classificationLevel: "Confidentiality",
  classificationLevelPlaceholder: "Choose a level",
  classificationSubjects: "People this is about",
  classificationSubjectsPlaceholder: "profile ids, comma separated",
  classificationConsent: "Requires consent",
  classificationClassify: "Classify",
  classificationClassifying: "Classifying…",
  classificationLevelRequired: "Choose a confidentiality level first.",
  classificationRemaining: (n) => `${n} ${n === 1 ? "memory" : "memories"} awaiting review`,
  classificationClassifiedNotice: (name, value) => `Classified as ${name} · ${value}.`,

  types: {
    event: "Event",
    conversation: "Conversation",
    decision: "Decision",
    insight: "Insight",
    lesson: "Lesson",
    emotional: "Emotional",
  },
  tiers: { hot: "Hot", warm: "Warm", cold: "Cold", archived: "Archived" },
  importance: { low: "Low", medium: "Medium", high: "High", critical: "Critical" },
  sources: { review: "Review queue", pending: "Pending extraction" },

  run: "Run",
  running: "Running…",
  result: "Result",
  error: "That operation was refused",
  stringsHint: "comma separated",
  secretStored: "a value is stored",
  secretMissing: "nothing stored yet",
  confirmDefault: "Run this operation?",
};

const zh: MemoryText = {
  title: "记忆",
  description: "浏览宿主暴露的记忆、写入并分类新记忆、搜索大脑所知，并管理记忆系统。",
  loading: "正在读取记忆界面…",
  loadError: "无法读取记忆界面",
  retry: "重试",
  tabs: { browse: "浏览", search: "搜索", write: "写入", curation: "管理", classification: "待分类" },

  browseTitle: "浏览记忆",
  browseDescription: "宿主暴露的记忆行，最新的在前。",
  browseSourceNote:
    "宿主尚未提供完整的记忆列表。此浏览器显示待分类队列和待处理的抽取候选；完整的记忆索引读取是 Go 侧的后续工作。",
  browseEmpty: "暴露的队列中没有记忆。",
  browseEmptyHint: "待分类队列用于等待分类的记忆；启用记忆抽取后会出现待处理候选。完整记忆索引尚未暴露。",
  browseNoMatch: "没有符合筛选条件的记忆。",
  browseNoMatchHint: "清除搜索，或换一个类型、层级、标签或保密等级。",
  browseSearchPlaceholder: "搜索内容、标签、对象 ID 或记忆 ID",
  browseType: "类型",
  browseAllTypes: "任何类型",
  browseTier: "层级",
  browseAllTiers: "任何层级",
  browseImportance: "重要性",
  browseAllImportance: "任何重要性",
  browseTag: "标签",
  browseAllTags: "任何标签",
  browseConfidentiality: "保密等级",
  browseAllConfidentiality: "任何等级",
  browseFrom: "从",
  browseTo: "到",
  browseClear: "清除筛选",
  browseSubject: "关于",
  browseClearSubject: "清除对象",
  browseOpen: "打开记忆",
  browseColWhen: "时间",
  browseColType: "类型",

  detailBack: "所有记忆",
  detailTitle: "记忆",
  detailContent: "内容",
  detailProvenance: "来源",
  detailType: "类型",
  detailTier: "层级",
  detailImportance: "重要性",
  detailSalience: "显著度",
  detailEmotional: "情绪权重",
  detailSubjects: "相关的联系人",
  detailTags: "标签",
  detailTimestamp: "记录时间",
  detailSource: "读取自",
  detailConfidentiality: "保密等级",
  detailExplicitConsent: "需要同意",
  detailGrade: "等级",
  detailAuthor: "作者",
  detailId: "记忆 ID",
  yes: "是",
  no: "否",
  detailEditContent: "编辑内容",
  detailEditContentHint: "宿主的更新操作会保存你在这里写下的文本。记录的 ID、分数、标签和历史保持不变。",
  detailContentRequired: "内容不能为空。",
  detailSave: "保存",
  detailSaving: "正在保存…",
  detailCancel: "取消",
  detailLevelPlaceholder: "选择等级",
  detailClassifyHint: "分类会保留这条记忆相关的联系人以及它已有的同意下限。",
  detailCopy: (label) => `复制${label}`,
  detailCopyHint: "点击任意值即可按宿主原样复制。",
  detailDeleteMovedTitle: "删除位于设置中",
  detailDeleteMoved:
    "删除不在这里进行。它位于设置 → 破坏性操作：那里会先展示这条记录，并要求你照抄其中一部分内容，之后才会移除任何东西。",
  detailActionsUnavailable: "宿主没有为此记忆提供更新或分类操作；内容保持只读。",
  detailNotFound: "暴露的记忆中没有这个 ID。",
  detailSaved: "已保存；列表已重新读取。",

  writeTitle: "写入记忆",
  writeDescription:
    "宿主的 remember 操作保存内容、类型、重要性、标签和情绪权重。分类是第二个明确步骤，因为 remember 不接受保密参数。",
  writeUnavailable: "宿主没有提供 remember 操作。",
  writeRememberTitle: "记住",
  writeRememberDescription: "保存一条记忆。显著度和衰减由类型、重要性和情绪权重计算。",
  writeClassifyTitle: "分类新记忆",
  writeClassifyDescription: "新记忆的 ID 已固定。设置保密等级、相关联系人和同意下限，然后保存。",
  writeClassifyUnavailable: "宿主没有提供分类操作，新记忆将保持未分类。",
  writeSaved: (id) => `已保存记忆 ${id}。`,

  searchTitle: "搜索大脑",
  searchDescription: "图谱的 ask 界面会针对问题返回记忆、段落和事实。它与图谱的 Ask 使用同一个读取。",
  searchPlaceholder: "大脑知道什么？",
  searchButton: "搜索",
  searching: "正在搜索…",
  searchEmpty: "没有结果。",
  searchError: "搜索失败",
  searchUnavailable: "此宿主没有暴露 ask 界面。",
  searchNote:
    "独立的 recall 与 knowledge_search 工具端点没有暴露给此控制台；这里使用 /cortex/api/ask。专门的记忆搜索读取是后续工作。",
  searchMemories: "记忆",
  searchPassages: "段落",
  searchFacts: "事实",
  searchScore: "分数",
  searchOpen: "在浏览器中打开",
  searchFullUnavailable: "此结果不在可列出的队列中，因此这里无法读取完整记忆记录。",

  curationTitle: "管理",
  curationDescription:
    "原先位于设置中的记忆、经历、知识、冲突和同伴状态操作，按意图分组。每个表单保留宿主自己的字段和确认。",
  curationUnavailable: "宿主没有提供这些操作。",
  curationGroups: {
    review: { title: "审查与提升", description: "接受或拒绝抽取的事实，并记录提炼的洞见。" },
    curate: { title: "整理与保留", description: "提炼、裁剪、清空、记录或归档经历，并回填向量。" },
    knowledge: { title: "知识", description: "在某个主题下记录提炼的教训。" },
    conflicts: { title: "冲突", description: "检测、提议并解决矛盾。" },
    behavior: { title: "行为与观点", description: "立场、决定、证据、假设和参数。" },
    maintenance: { title: "状态与维护", description: "反思、缓存、救生艇、工作记忆、操作日志和主动状态。" },
  },
  curationConflictsNote:
    "宿主提供冲突操作，但不提供冲突列表。先检测或提议，再按 ID 解决；冲突浏览器需要 Go 侧提供列表读取。",
  curationPromoteNote: "没有直接的提升操作。knowledge.learn 记录提炼的洞见；episode.lesson 将教训附加到经历。",
  curationPendingTitle: "待处理抽取",
  curationPendingDescription: "这些待处理的事实就是接受和拒绝表单所需的 ID。",
  curationNoPending: "没有待处理抽取。",
  curationNoOperations: "此宿主在此分组没有操作。",
  curationMovedTitle: "移除操作已移到设置",
  curationMovedBody:
    "会移除或覆盖数据的控件现在位于设置 → 破坏性操作，分别需要确认或输入挑战短语。下面的表单只做新增或分类。",
  curationMovedOpen: "打开破坏性操作",
  copyId: "复制 ID",
  copied: "已复制",

  classificationTitle: "待分类队列",
  classificationDescription:
    "宿主标记为 needs-classification 的所有记忆。每张卡片显示记忆内容及其当前等级；设定等级后它就会离开队列。",
  classificationLoading: "正在读取待分类队列…",
  classificationError: "无法读取待分类队列",
  classificationEmpty: "所有记忆都已分类。",
  classificationEmptyHint: "这张大脑上没有标记 needs-classification 的记忆。",
  classificationCurrent: "当前等级",
  classificationShowMore: "显示完整内容",
  classificationShowLess: "收起",
  classificationLevel: "保密等级",
  classificationLevelPlaceholder: "选择等级",
  classificationSubjects: "相关的联系人",
  classificationSubjectsPlaceholder: "联系人 ID，逗号分隔",
  classificationConsent: "需要同意",
  classificationClassify: "完成分类",
  classificationClassifying: "正在分类…",
  classificationLevelRequired: "请先选择一个保密等级。",
  classificationRemaining: (n) => `${n} 条记忆待分类`,
  classificationClassifiedNotice: (name, value) => `已分类为 ${name} · ${value}。`,

  types: {
    event: "事件",
    conversation: "对话",
    decision: "决定",
    insight: "洞见",
    lesson: "教训",
    emotional: "情绪",
  },
  tiers: { hot: "热", warm: "温", cold: "冷", archived: "已归档" },
  importance: { low: "低", medium: "中", high: "高", critical: "关键" },
  sources: { review: "待分类队列", pending: "待处理抽取" },

  run: "运行",
  running: "正在运行…",
  result: "结果",
  error: "该操作被拒绝",
  stringsHint: "逗号分隔",
  secretStored: "已保存一个值",
  secretMissing: "尚未保存",
  confirmDefault: "运行此操作？",
};

export const MEMORY_TEXT: Strings<MemoryText> = { en, zh };

/** A memory type in the page's language; an unknown type keeps the host's word. */
export function memoryTypeName(t: MemoryText, type: string): string {
  return t.types[type] ?? (type || "—");
}

export function memoryTierName(t: MemoryText, tier: string): string {
  return t.tiers[tier] ?? (tier || "—");
}

export function memoryImportanceName(t: MemoryText, importance: string): string {
  return t.importance[importance] ?? (importance || "—");
}
