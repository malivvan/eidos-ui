import type { Strings } from "@/lib/i18n";

// The settings console's copy. The page is generated from the host's schema, so
// the only words it brings are its own furniture: the tabs' names are the host's
// (an operation's Group, sent as it is), and every operation's label and help are
// the host's too. What is translated here is the frame around them.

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
  return t.groups[group] ?? group;
}
