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
  /** The host's read-by-id operation answered that the id is not a memory. */
  lookupMissing: (id: string) => string;
  lookupUnavailable: string;
  close: string;
  cancel: string;
  /** A challenge panel whose form is still empty. */
  fieldsRequired: string;

  /** The operations that moved here from Memory → Curation in v0.4.2. */
  curate: CurateText;
  behavior: BehaviorText;
  wm: ConfirmText;
  lifeboat: ConfirmText;
  proactive: ConfirmText;
}

/** Copy for the confirm-tier panels (wm.clear, lifeboat.flush, proactive.discard_message). */
export interface ConfirmText {
  title: string;
  body: string;
  armLabel: string;
  popupTitle: string;
  warning: string;
  confirmLabel: string;
  done: string;
}

/** Copy for memory.curate's dry-run-first apply. */
export interface CurateText {
  title: string;
  body: string;
  fieldsNote: string;
  armLabel: string;
  popupTitle: string;
  popupBody: string;
  dryRun: string;
  dryRunRunning: string;
  dryRunFailed: string;
  match: (n: number) => string;
  thresholds: (importance: string, salience: string) => string;
  challengeLabel: string;
  challengeHint: string;
  action: string;
  applying: string;
  done: string;
}

/** Copy for behavior.remove and behavior.remove-param. */
export interface BehaviorText {
  title: string;
  body: string;
  armLabel: string;
  popupTitle: string;
  popupBody: string;
  paramPopupTitle: string;
  paramPopupBody: string;
  challengeLabel: string;
  challengeHint: string;
  action: string;
  paramAction: string;
  done: string;
}

export interface ModelsText {
  loading: string;
  save: string;
  saving: string;
  saved: string;
  restartNote: string;
  textGroup: string;
  speechGroup: string;
  companion: string;
  companionHelp: string;
  planner: string;
  plannerHelp: string;
  executor: string;
  executorHelp: string;
  listener: string;
  listenerHelp: string;
  speaker: string;
  speakerHelp: string;
  enabled: string;
  provider: string;
  providerPlaceholder: string;
  baseUrl: string;
  apiKey: string;
  apiKeyStored: string;
  apiKeyMissing: string;
  apiKeyKeep: string;
  apiKeyEnter: string;
  model: string;
  modelPlaceholder: string;
  variant: string;
  variantInherit: string;
  fallbacks: string;
  fallbacksHint: string;
  fallbacksPlaceholder: string;
  contextWindow: string;
  contextWindowPlaceholder: string;
  advanced: string;
  voiceId: string;
  voiceIdPlaceholder: string;
  language: string;
  languagePlaceholder: string;
  guardian: string;
  guardianHelp: string;
  listingError: string;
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

  /** The consolidated five-role Models section. */
  models: ModelsText;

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
    models: {
      loading: "Reading the model setup…",
      save: "Save models",
      saving: "Saving…",
      saved: "Saved. Restart the server to apply.",
      restartNote:
        "One setup for all five roles. Empty key boxes keep the stored secret; the models, provider endpoints and speech services are built at startup.",
      textGroup: "Text models",
      speechGroup: "Speech services",
      companion: "Companion",
      companionHelp:
        "The main chat model: the only model that speaks to the person. It may dispatch the planner/executor or use tools itself.",
      planner: "Planner",
      plannerHelp:
        "Drafts structured plans for larger changes (for example on a codebase); may be more expensive and need not be uncensored.",
      executor: "Executor",
      executorHelp:
        "Carries out assigned work under the same permissions and tools; usually a cheaper, faster model.",
      listener: "Listener (speech to text)",
      listenerHelp:
        "Transcribes audio into text for the companion. fish.audio is the default; OpenAI-compatible speech endpoints are also supported.",
      speaker: "Speaker (text to speech)",
      speakerHelp:
        "Speaks the companion's answers aloud. fish.audio is the default; OpenAI-compatible speech endpoints are also supported.",
      enabled: "Enabled",
      provider: "Provider",
      providerPlaceholder: "Choose a provider",
      baseUrl: "Base URL",
      apiKey: "API key",
      apiKeyStored: "a key is stored",
      apiKeyMissing: "nothing stored yet",
      apiKeyKeep: "leave empty to keep the stored key",
      apiKeyEnter: "enter the provider key",
      model: "Model",
      modelPlaceholder: "model id",
      variant: "Variant",
      variantInherit: "inherit",
      fallbacks: "Fallback models",
      fallbacksHint: "comma separated",
      fallbacksPlaceholder: "model ids tried in order",
      contextWindow: "Context window (tokens)",
      contextWindowPlaceholder: "0 = auto",
      advanced: "Advanced",
      voiceId: "Voice id",
      voiceIdPlaceholder: "provider voice id",
      language: "Language",
      languagePlaceholder: "auto",
      guardian: "Guardian model reviewer",
      guardianHelp: "Asks the model for a risk verdict above the permission policy; off by default.",
      listingError: "Could not list the endpoint's models",
    },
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
      deleteIdHelp: "The id on a memory's detail page; its Provenance list copies each value on click.",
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
        `The page could not read a memory with the id ${id}. It asked the read-by-id operation, the review queue, the pending queue and the ask surface; none of them returned that record.`,
      lookupMissing: (id) =>
        `The host answered the read-by-id operation: it has no memory with the id ${id}. Nothing was deleted.`,
      lookupUnavailable:
        "This host exposes no memory read-by-id operation and none of the listable queue reads. The page will not delete a memory it cannot show you, so this form is unavailable until one of those reads exists.",
      close: "Close",
      cancel: "Cancel",
      fieldsRequired: "Fill in the key first: the challenge is drawn from what you type here.",
      curate: {
        title: "Apply curation across memories",
        body:
          "Curation rescores and decays memories in bulk. Which memories it touches depends on the thresholds below, so the page runs a dry run first and shows you how many it would affect; nothing is applied until you type CURATE.",
        fieldsNote: "The thresholds are configuration: they decide the scope. The challenge below is what arms it.",
        armLabel: "Run the dry run and review",
        popupTitle: "Apply curation to these memories?",
        popupBody:
          "The dry run below is the scope of this apply. It cannot be undone record by record: curation overwrites the salience and decay of every memory it selects.",
        dryRun: "Dry run",
        dryRunRunning: "Running the dry run…",
        dryRunFailed: "The dry run failed, so the apply is not armed and nothing was changed.",
        match: (n) => `${n} ${n === 1 ? "memory matches" : "memories match"}`,
        thresholds: (importance, salience) =>
          `Minimum importance ${importance || "—"} · minimum salience ${salience || "—"}`,
        challengeLabel: "Type CURATE to arm the apply.",
        challengeHint: "The whole word, in any case.",
        action: "APPLY CURATION",
        applying: "Applying…",
        done: "Curation applied; the host's answer is shown below.",
      },
      behavior: {
        title: "Remove a learned behavior",
        body:
          "Removing a behavior deletes what the companion learned under that key; removing a parameter deletes one value of it. Both are asked for by name, and the challenge is the same key you type above.",
        armLabel: "Review the removal",
        popupTitle: "Remove this behavior?",
        popupBody:
          "The key above is removed from the behavior store. Nothing restores it: the companion can only relearn it from new evidence.",
        paramPopupTitle: "Remove this behavior parameter?",
        paramPopupBody:
          "The parameter above is removed from that behavior. Its other parameters stay as they are.",
        challengeLabel: "Type the key, and the parameter where the form has one, to arm the removal.",
        challengeHint: "Exactly what you typed above.",
        action: "REMOVE",
        paramAction: "REMOVE PARAMETER",
        done: "Removal complete; the host's answer is shown below.",
      },
      wm: {
        title: "Clear working memory",
        body:
          "Working memory is the companion's short-term slate: the notes it keeps in front of itself between turns. Clearing it does not touch long-term memories.",
        armLabel: "Review",
        popupTitle: "Clear working memory?",
        warning:
          "Every note in the current working-memory slate is removed. The companion starts its next turn with an empty slate.",
        confirmLabel: "Clear working memory",
        done: "Working memory cleared; the host's answer is shown below.",
      },
      lifeboat: {
        title: "Flush the crash-rescue checkpoint",
        body:
          "The lifeboat is the checkpoint written at checkpoint time so an interrupted run can be rescued. Flushing it discards that checkpoint.",
        armLabel: "Review",
        popupTitle: "Flush the lifeboat checkpoint?",
        warning:
          "Flush overwrites the crash-rescue checkpoint written at checkpoint time. If the companion is interrupted after this, there is no checkpoint to resume from.",
        confirmLabel: "Flush the checkpoint",
        done: "Checkpoint flushed; the host's answer is shown below.",
      },
      proactive: {
        title: "Discard a queued proactive message",
        body:
          "Proactive messages are the ones the companion queued to say on its own. Discarding one drops it before it is ever shown.",
        armLabel: "Review",
        popupTitle: "Discard this queued message?",
        warning:
          "The queued message is lost: it will not be delivered, and this page cannot recover its text.",
        confirmLabel: "Discard the message",
        done: "Message discarded; the host's answer is shown below.",
      },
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
    consent: "Requires consent",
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
      network: "Network",
      filesystem: "Filesystem",
      approval: "Approval",
      terminal: "Terminal",
      agent: "Agent",
      metrics: "Metrics",
      sharing: "Sharing",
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
    models: {
      loading: "正在读取模型设置…",
      save: "保存模型",
      saving: "正在保存…",
      saved: "已保存。重启服务器后生效。",
      restartNote:
        "五种角色共用一套设置。密钥留空会保留已保存的密钥；模型、提供商端点与语音服务在启动时构建。",
      textGroup: "文本模型",
      speechGroup: "语音服务",
      companion: "同伴（Companion）",
      companionHelp:
        "主聊天模型：唯一与用户对话的模型。它可以调度规划者/执行者，也可以自己调用工具。",
      planner: "规划者（Planner）",
      plannerHelp:
        "为较大的改动（例如代码库）起草结构化计划；可以更贵，不要求无审查。",
      executor: "执行者（Executor）",
      executorHelp:
        "在相同权限与工具下执行委派的工作；通常选用更便宜、更快的模型。",
      listener: "倾听者（语音转文字）",
      listenerHelp:
        "把音频转写为文字供同伴使用。默认 fish.audio，也支持 OpenAI 兼容的语音接口。",
      speaker: "说话者（文字转语音）",
      speakerHelp:
        "把同伴的回答读出来。默认 fish.audio，也支持 OpenAI 兼容的语音接口。",
      enabled: "启用",
      provider: "提供商",
      providerPlaceholder: "选择提供商",
      baseUrl: "接口地址",
      apiKey: "API 密钥",
      apiKeyStored: "已保存密钥",
      apiKeyMissing: "尚未保存",
      apiKeyKeep: "留空以保留已保存的密钥",
      apiKeyEnter: "输入提供商密钥",
      model: "模型",
      modelPlaceholder: "模型 ID",
      variant: "方言",
      variantInherit: "继承",
      fallbacks: "备用模型",
      fallbacksHint: "逗号分隔",
      fallbacksPlaceholder: "按顺序尝试的模型 ID",
      contextWindow: "上下文窗口（tokens）",
      contextWindowPlaceholder: "0 = 自动",
      advanced: "高级",
      voiceId: "音色 ID",
      voiceIdPlaceholder: "提供商音色 ID",
      language: "语言",
      languagePlaceholder: "自动",
      guardian: "守护模型审查",
      guardianHelp: "在权限策略之上请求模型给出风险判断；默认关闭。",
      listingError: "无法列出该端点的模型",
    },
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
      deleteIdHelp: "记忆详情页上的 ID；其“来源”列表中的每个值均可点击复制。",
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
        `页面无法读取 ID 为 ${id} 的记忆。它依次询问了按 ID 读取操作、待分类队列、待处理抽取队列和提问接口，都没有返回这条记录。`,
      lookupMissing: (id) => `宿主回复了按 ID 读取操作：没有 ID 为 ${id} 的记忆。没有删除任何内容。`,
      lookupUnavailable:
        "此宿主没有提供按 ID 读取记忆的操作，也没有任何可列出的队列读取。页面不会删除自己无法展示的记忆，因此在具备其中一种读取能力之前，此表单不可用。",
      close: "关闭",
      cancel: "取消",
      fieldsRequired: "请先填写键名：挑战内容来自你在这里输入的值。",
      curate: {
        title: "批量整理记忆",
        body:
          "整理会批量重算并衰减记忆。它会选中哪些记忆，取决于下面的阈值，因此页面会先跑一次试运行，告诉你会影响多少条；在你输入 CURATE 之前，不会应用任何改动。",
        fieldsNote: "阈值是配置：它们决定范围。下面的挑战才是解锁。",
        armLabel: "试运行并查看",
        popupTitle: "对这些记忆应用整理？",
        popupBody:
          "下面的试运行结果就是这次应用的范围。它无法逐条撤销：整理会覆盖每条被选中记忆的显著度与衰减。",
        dryRun: "试运行",
        dryRunRunning: "正在试运行…",
        dryRunFailed: "试运行失败，因此没有解锁应用，也没有任何改动。",
        match: (n) => `匹配 ${n} 条记忆`,
        thresholds: (importance, salience) => `最低重要性 ${importance || "—"} · 最低显著度 ${salience || "—"}`,
        challengeLabel: "输入 CURATE 以解锁应用。",
        challengeHint: "完整输入该词，大小写不限。",
        action: "应用整理",
        applying: "正在应用…",
        done: "整理已应用；宿主的回答显示在下方。",
      },
      behavior: {
        title: "移除已学习的行为",
        body:
          "移除行为会删除同伴在该键下学到的东西；移除参数会删除其中一个值。两者都按名称确认，挑战内容就是你上方输入的键。",
        armLabel: "查看这次移除",
        popupTitle: "移除此行为？",
        popupBody: "上方的键会从行为库中移除。没有任何东西可以恢复它：同伴只能从新的证据中重新学习。",
        paramPopupTitle: "移除此行为参数？",
        paramPopupBody: "上方的参数会从该行为中移除，其余参数保持不变。",
        challengeLabel: "输入上方的键（若表单中有参数，也一并输入）以解锁移除。",
        challengeHint: "与上方输入的内容完全一致。",
        action: "移除",
        paramAction: "移除参数",
        done: "移除完成；宿主的回答显示在下方。",
      },
      wm: {
        title: "清空工作记忆",
        body:
          "工作记忆是同伴的短期草稿：它在回合之间留在眼前的笔记。清空它不会影响长期记忆。",
        armLabel: "查看",
        popupTitle: "清空工作记忆？",
        warning: "当前工作记忆中的所有笔记都会被移除。同伴的下一回合将从空白开始。",
        confirmLabel: "清空工作记忆",
        done: "工作记忆已清空；宿主的回答显示在下方。",
      },
      lifeboat: {
        title: "冲刷崩溃救援检查点",
        body: "救生艇是在检查点时刻写下的存档，让被中断的运行可以被救援。冲刷它会丢弃这份存档。",
        armLabel: "查看",
        popupTitle: "冲刷救生艇检查点？",
        warning: "冲刷会覆盖在检查点时刻写下的崩溃救援检查点。此后再被中断，就没有可恢复的检查点。",
        confirmLabel: "冲刷检查点",
        done: "检查点已冲刷；宿主的回答显示在下方。",
      },
      proactive: {
        title: "丢弃一条排队中的主动消息",
        body: "主动消息是同伴自己排队想说出口的话。丢弃它，就是在它出现之前把它拿掉。",
        armLabel: "查看",
        popupTitle: "丢弃这条排队消息？",
        warning: "这条消息会丢失：它不会再被送达，本页面也无法恢复它的内容。",
        confirmLabel: "丢弃消息",
        done: "消息已丢弃；宿主的回答显示在下方。",
      },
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
    consent: "需要同意",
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
      network: "网络",
      filesystem: "文件系统",
      approval: "审批",
      terminal: "终端",
      agent: "代理",
      metrics: "指标",
      sharing: "共享",
      settings: "设置",
      classification: "分类",
    },
  },
};

/** The group's tab label: the host's own word when it is not one this page knows. */
export function groupLabel(t: SettingsText, group: string): string {
  return t.groups[group] ?? t.groups[group.trim().toLowerCase()] ?? group;
}
