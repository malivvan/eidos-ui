import type { Strings } from "@/lib/i18n";
import type { SettingsSection } from "./sections";

// The settings console's copy. The page is generated from the host's schema, so
// the only words it brings are its own furniture: the tabs' names are the host's
// (an operation's Group, sent as it is), and every operation's label and help are
// the host's too. What is translated here is the frame around them.

/** The Destructive Actions section's copy, kept beside the rest of the console's. */
export interface DestructiveText {
  policyTitle: string;
  policyBody: string;
  tiersTitle: string;
  tierConfirmName: string;
  tierChallengeName: string;
  tierConfirm: string;
  tierChallenge: string;
  none: string;
  policyNote: string;

  /** Deleting one memory: the form, the lookup, the challenge and its outcome. */
  deleteTitle: string;
  deleteBody: string;
  deleteIdLabel: string;
  deleteIdPlaceholder: string;
  deleteIdHelp: string;
  deleteIdEmpty: string;
  deleteIdFormat: string;
  deleteReview: string;
  deleteReviewing: string;
  deletePopupTitle: string;
  deletePopupBody: string;
  deletePreviewTitle: string;
  deleteChallengePrefix: string;
  deleteChallengeWhole: string;
  deleteChallengeId: string;
  deleteHintPrefix: string;
  deleteHintWhole: string;
  deleteHintId: string;
  deleteAction: string;
  deleteDeleting: string;
  deleteType: string;
  deleteImportance: string;
  deleteTags: string;
  deleteContentEmpty: string;
  deleteContentOnly: string;
  deleteDone: (id: string) => string;
  deleteRefused: string;
  lookupTitle: string;
  lookupBody: (id: string) => string;
  lookupUnavailable: string;
  close: string;
  cancel: string;
}

export interface SettingsText {
  title: string;
  description: string;
  unavailable: string;
  noOperations: string;
  loading: string;
  run: string;
  running: string;
  result: string;
  error: string;
  required: string;
  optional: string;
  stringsHint: string;
  /** The hint under a secret box: whether a value is stored, never the value. */
  secretStored: string;
  secretMissing: string;
  confirmDefault: string;
  confirm: string;
  cancel: string;
  readOnlyHint: string;

  /** The four section rail's labels and blurbs. */
  sections: Record<SettingsSection, string>;
  sectionDescriptions: Record<SettingsSection, string>;
  sectionsNav: string;
  noOperationsInSection: string;
  movedMemoryTitle: string;
  movedMemoryBody: string;
  openMemory: string;
  movedPeopleTitle: string;
  movedPeopleBody: string;
  openPeople: string;

  /** Destructive Actions: the section, its policy, and the tier names it explains. */
  destructive: DestructiveText;

  /** The Appearance section, which is page-owned rather than a host group. */
  appearanceTitle: string;
  appearanceDescription: string;
  appearanceNote: string;
  themeChoice: string;
  languageChoice: string;
  /** The tab names when a host's group name is not one of the known ones. */
  groups: Record<string, string>;

  /** The classification review queue (?tab=classification). */
  classificationTitle: string;
  classificationDescription: string;
  classificationLoading: string;
  classificationError: string;
  classificationEmpty: string;
  classificationEmptyHint: string;
  /** The label on the level a row currently carries. */
  classificationCurrent: string;
  copyId: string;
  copied: string;
  showMore: string;
  showLess: string;

  /** The one-row form. */
  level: string;
  levelPlaceholder: string;
  subjects: string;
  subjectsPlaceholder: string;
  consent: string;
  classify: string;
  classifying: string;
  levelRequired: string;
  /** The header's remaining count. */
  remaining: (n: number) => string;
  /** The confirmation after one memory leaves the queue. */
  classifiedNotice: (name: string, value: string) => string;
}

export const SETTINGS_TEXT: Strings<SettingsText> = {
  en: {
    title: "Settings",
    description:
      "Every companion operation, run against the brain this console is looking at. Each one calls the same code the command line did, under the same rules.",
    unavailable: "This console was mounted without a management surface: it is read-only.",
    noOperations: "This console exposes no operations.",
    loading: "Reading the operations…",
    run: "Run",
    running: "Running…",
    result: "Result",
    error: "That operation was refused",
    required: "required",
    optional: "optional",
    stringsHint: "comma separated",
    secretStored: "a value is stored",
    secretMissing: "nothing stored yet",
    confirmDefault: "Run this operation?",
    confirm: "Run it",
    cancel: "Cancel",
    readOnlyHint: "A rejected input is shown here, with the reason the host gave.",
    sections: {
      identity: "Identity",
      sharing: "Sharing & Consent",
      appearance: "Appearance",
      destructive: "Destructive Actions",
    },
    sectionDescriptions: {
      identity: "Who the companion is, what it talks to, and how it runs.",
      sharing: "What a memory is worth and when explicit consent is required.",
      appearance: "How the pages look and which language they speak.",
      destructive: "Operations that remove data, each behind the friction its blast radius deserves.",
    },
    sectionsNav: "Settings sections",
    noOperationsInSection: "This section has no operations on this host.",
    movedMemoryTitle: "This section moved to Memory",
    movedMemoryBody:
      "The memory, episode, knowledge, conflict, behavior and companion-state operations now live on the Memory page. The old tab is kept only to land you there.",
    openMemory: "Open Memory",
    movedPeopleTitle: "This section moved to People",
    movedPeopleBody:
      "Relationship edges, consent records and the interpersonal sharing policy now live on the People view. The old tab is kept only to land you there.",
    openPeople: "Open People",
    destructive: {
      policyTitle: "What lives here",
      policyBody:
        "Anything that removes data, or overwrites it so the earlier version is gone, is run from this section only. Reads and ordinary writes stay on the page they belong to, and nothing here is a second copy of a control that lives elsewhere.",
      tiersTitle: "Two levels of friction",
      tierConfirmName: "Yes-popup",
      tierChallengeName: "Typed challenge",
      tierConfirm:
        "A plain yes-popup. The blast radius is small or the data can be rebuilt, so one deliberate confirmation is the whole cost.",
      tierChallenge:
        "A typed challenge. The scope is large or blind, so the action stays disabled until you reproduce the phrase it asks for.",
      none: "This host offers no destructive operation.",
      policyNote:
        "The host still owns every rule, cap and confirmation. This section chooses only where the control is drawn and how much friction it asks for before running.",
      deleteTitle: "Delete a single memory",
      deleteBody:
        "Paste one memory's UUID. The page reads that memory first and shows you exactly what would be destroyed; nothing is deleted until you have reproduced a phrase from its own content.",
      deleteIdLabel: "Memory UUID",
      deleteIdPlaceholder: "4f2b7c1e-9a3d-4c8b-8f10-2d6a5e7b9c01",
      deleteIdHelp: "The id on a memory's detail page, or from its Copy UUID button.",
      deleteIdEmpty: "Paste a memory id first.",
      deleteIdFormat: "That is not a UUID. Check the id and try again; nothing was sent to the host.",
      deleteReview: "Review this memory",
      deleteReviewing: "Reading the memory…",
      deletePopupTitle: "Delete this memory permanently?",
      deletePopupBody:
        "This removes the memory from the index. There is no undo and no archive: the content below is the only copy this page can show you.",
      deletePreviewTitle: "What would be destroyed",
      deleteChallengePrefix: "Type the first five words of the content above to arm the delete.",
      deleteChallengeWhole: "This memory is shorter than five words. Type all of its content to arm the delete.",
      deleteChallengeId: "This memory has no readable content. Type its full UUID to arm the delete.",
      deleteHintPrefix: "Word for word, from the start. Case and spacing do not matter.",
      deleteHintWhole: "The whole text, word for word. Case and spacing do not matter.",
      deleteHintId: "The full id, not a prefix.",
      deleteAction: "PERMANENTLY DELETE",
      deleteDeleting: "Deleting…",
      deleteType: "Type",
      deleteImportance: "Importance",
      deleteTags: "Tags",
      deleteContentEmpty: "(this memory has no content)",
      deleteContentOnly:
        "The ask surface answered with this content but not the record's type, importance, tags or classification, so those fields are not shown.",
      deleteDone: (id) => `Deleted ${id}. The host confirmed the removal.`,
      deleteRefused: "Nothing was deleted: the host refused the operation.",
      lookupTitle: "Nothing was deleted",
      lookupBody: (id) =>
        `The page could not read a memory with the id ${id}. It asked the review queue, the pending queue and the ask surface; none of them returned that record.`,
      lookupUnavailable:
        "This host exposes no memory read-by-id route, and neither queue lists that id. The page will not delete a memory it cannot show you, so this form is unavailable until that read exists.",
      close: "Close",
      cancel: "Cancel",
    },
    appearanceTitle: "Appearance",
    appearanceDescription: "The same theme and language choices as the top bar, saved for every page.",
    appearanceNote: "Choosing here is the same choice as the top bar; it is kept under the shared keys and applied before the next page paints.",
    themeChoice: "Theme",
    languageChoice: "Language",
    classificationTitle: "Review queue",
    classificationDescription:
      "Every memory the host tagged needs-classification. Each card shows what the memory says and the level it carries now; setting a level takes it out of the queue.",
    classificationLoading: "Reading the review queue…",
    classificationError: "The review queue could not be read",
    classificationEmpty: "Every memory is classified.",
    classificationEmptyHint: "Nothing on this brain is tagged needs-classification.",
    classificationCurrent: "Current level",
    copyId: "Copy memory id",
    copied: "Copied",
    showMore: "Show full content",
    showLess: "Show less",
    level: "Confidentiality",
    levelPlaceholder: "Choose a level",
    subjects: "People this is about",
    subjectsPlaceholder: "profile ids, comma separated",
    consent: "Requires explicit consent",
    classify: "Classify",
    classifying: "Classifying…",
    levelRequired: "Choose a confidentiality level first.",
    remaining: (n) => `${n} ${n === 1 ? "memory" : "memories"} awaiting review`,
    classifiedNotice: (name, value) => `Classified as ${name} · ${value}.`,
    groups: {
      identity: "Identity",
      confidentiality: "Confidentiality",
      models: "Models",
      server: "Server",
      "memory & sessions": "Memory & sessions",
      summaries: "Summaries",
      rhythms: "Rhythms",
      system: "System",
      memory: "Memory",
      opinion: "Opinions",
      episode: "Episodes",
      knowledge: "Knowledge",
      relationships: "Relationships",
      behavior: "Behavior",
      conflicts: "Conflicts",
      lifeboat: "Lifeboat",
      recovery: "Recovery",
      reflect: "Reflect",
      cache: "Cache",
      "action-log": "Action log",
      proactive: "Proactive",
      embeddings: "Embeddings",
      mcp: "MCP",
      settings: "Settings",
      classification: "Classification",
    },
  },
  zh: {
    title: "设置",
    description: "所有同伴操作，都作用于此控制台所看的那张大脑。每一项调用的都是命令行原本的代码，遵循同一套规则。",
    unavailable: "此控制台挂载时未提供管理界面：它只读。",
    noOperations: "此控制台没有暴露任何操作。",
    loading: "正在读取操作…",
    run: "运行",
    running: "正在运行…",
    result: "结果",
    error: "该操作被拒绝",
    required: "必填",
    optional: "可选",
    stringsHint: "逗号分隔",
    secretStored: "已保存一个值",
    secretMissing: "尚未保存",
    confirmDefault: "运行此操作？",
    confirm: "运行",
    cancel: "取消",
    readOnlyHint: "被拒绝的输入会显示在这里，并附上宿主给出的原因。",
    sections: {
      identity: "身份",
      sharing: "分享与同意",
      appearance: "外观",
      destructive: "破坏性操作",
    },
    sectionDescriptions: {
      identity: "同伴是谁、它在和什么对话，以及它如何运行。",
      sharing: "记忆值多少，以及何时需要明确同意。",
      appearance: "页面的外观和语言。",
      destructive: "会移除数据的操作，每项都按其影响范围设置阻力。",
    },
    sectionsNav: "设置分区",
    noOperationsInSection: "此宿主在此分区没有操作。",
    movedMemoryTitle: "此分区已移到记忆页面",
    movedMemoryBody:
      "记忆、经历、知识、冲突、行为和同伴状态操作现在位于记忆页面。旧标签仅用于把你带到那里。",
    openMemory: "打开记忆",
    movedPeopleTitle: "此分区已移到人物页面",
    movedPeopleBody: "人际关系、同意记录和人际分享策略现在位于人物页面。旧标签仅用于把你带到那里。",
    openPeople: "打开人物",
    destructive: {
      policyTitle: "这里有什么",
      policyBody:
        "任何会移除数据、或覆盖到旧版本不复存在的操作，都只在这个分区运行。读取和普通写入留在各自所属的页面；这里不会重复别处已有的控件。",
      tiersTitle: "两级阻力",
      tierConfirmName: "确认弹窗",
      tierChallengeName: "输入式挑战",
      tierConfirm: "普通的确认弹窗。影响范围小，或数据可以重建，因此一次明确的确认就是全部代价。",
      tierChallenge: "输入式挑战。影响范围大或不可预知，因此必须照抄它要求的短语，操作才会解锁。",
      none: "此宿主没有提供破坏性操作。",
      policyNote: "规则、上限与确认始终由宿主掌握。这个分区只决定控件画在哪里，以及运行前要求多少阻力。",
      deleteTitle: "删除单条记忆",
      deleteBody:
        "粘贴一条记忆的 UUID。页面会先读取这条记忆，把将被销毁的内容原样展示给你；只有照抄它内容中的短语之后，删除才会解锁。",
      deleteIdLabel: "记忆 UUID",
      deleteIdPlaceholder: "4f2b7c1e-9a3d-4c8b-8f10-2d6a5e7b9c01",
      deleteIdHelp: "记忆详情页上的 ID，或来自它的“复制 UUID”按钮。",
      deleteIdEmpty: "请先粘贴记忆 ID。",
      deleteIdFormat: "这不是 UUID。请核对后重试；没有任何内容发送给宿主。",
      deleteReview: "查看此记忆",
      deleteReviewing: "正在读取记忆…",
      deletePopupTitle: "永久删除这条记忆？",
      deletePopupBody:
        "这会把它从索引中移除。没有撤销，也没有归档：下面的内容是这个页面唯一还能展示的副本。",
      deletePreviewTitle: "将被销毁的内容",
      deleteChallengePrefix: "输入上方内容的前五个词，以解锁删除。",
      deleteChallengeWhole: "这条记忆不足五个词，请完整输入它的全部内容以解锁删除。",
      deleteChallengeId: "这条记忆没有可读内容，请输入它的完整 UUID 以解锁删除。",
      deleteHintPrefix: "从开头逐字输入。大小写与空格不影响判断。",
      deleteHintWhole: "完整文本，逐字输入。大小写与空格不影响判断。",
      deleteHintId: "完整的 ID，不是前缀。",
      deleteAction: "永久删除",
      deleteDeleting: "正在删除…",
      deleteType: "类型",
      deleteImportance: "重要性",
      deleteTags: "标签",
      deleteContentEmpty: "（这条记忆没有内容）",
      deleteContentOnly: "提问接口只返回了这段内容，没有返回类型、重要性、标签或保密等级，因此这些字段不予展示。",
      deleteDone: (id) => `已删除 ${id}。宿主确认了这次移除。`,
      deleteRefused: "没有删除任何内容：宿主拒绝了该操作。",
      lookupTitle: "没有删除任何内容",
      lookupBody: (id) =>
        `页面无法读取 ID 为 ${id} 的记忆。它依次询问了待分类队列、待处理抽取队列和提问接口，都没有返回这条记录。`,
      lookupUnavailable:
        "此宿主没有提供按 ID 读取记忆的接口，两个队列也都没有列出这个 ID。页面不会删除自己无法展示的记忆，因此在具备该读取能力之前，此表单不可用。",
      close: "关闭",
      cancel: "取消",
    },
    appearanceTitle: "外观",
    appearanceDescription: "与顶栏相同的主题和语言选择，对所有页面生效。",
    appearanceNote: "在这里选择与顶栏是同一个选择；它保存在共享键中，并在下一个页面绘制前应用。",
    themeChoice: "主题",
    languageChoice: "语言",
    classificationTitle: "待分类队列",
    classificationDescription:
      "宿主标记为 needs-classification 的所有记忆。每张卡片显示记忆内容及其当前等级；设定等级后它就会离开队列。",
    classificationLoading: "正在读取待分类队列…",
    classificationError: "无法读取待分类队列",
    classificationEmpty: "所有记忆都已分类。",
    classificationEmptyHint: "这张大脑上没有标记 needs-classification 的记忆。",
    classificationCurrent: "当前等级",
    copyId: "复制记忆 ID",
    copied: "已复制",
    showMore: "显示完整内容",
    showLess: "收起",
    level: "保密等级",
    levelPlaceholder: "选择等级",
    subjects: "相关的联系人",
    subjectsPlaceholder: "联系人 ID，逗号分隔",
    consent: "需要明确同意",
    classify: "完成分类",
    classifying: "正在分类…",
    levelRequired: "请先选择一个保密等级。",
    remaining: (n) => `${n} 条记忆待分类`,
    classifiedNotice: (name, value) => `已分类为 ${name} · ${value}。`,
    groups: {
      identity: "身份",
      confidentiality: "保密",
      models: "模型",
      server: "服务器",
      "memory & sessions": "记忆与会话",
      summaries: "摘要",
      rhythms: "节奏",
      system: "系统",
      memory: "记忆",
      opinion: "观点",
      episode: "经历",
      knowledge: "知识",
      relationships: "关系",
      behavior: "行为",
      conflicts: "冲突",
      lifeboat: "救生艇",
      recovery: "恢复",
      reflect: "反思",
      cache: "缓存",
      "action-log": "操作日志",
      proactive: "主动",
      embeddings: "向量",
      mcp: "MCP",
      settings: "设置",
      classification: "分类",
    },
  },
};

/** The group's tab label: the host's own word when it is not one this page knows. */
export function groupLabel(t: SettingsText, group: string): string {
  return t.groups[group] ?? t.groups[group.trim().toLowerCase()] ?? group;
}
