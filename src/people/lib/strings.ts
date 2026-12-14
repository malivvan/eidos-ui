import type { Strings } from "@/lib/i18n";

// The people view's copy. The wire words (kinds, origins, confidentiality
// levels) are named by the shared modules; this table is the page's own
// furniture, so the roster, a person's page and the consent panel say the same
// thing in both languages.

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
  pendingCount: (n: number) => string;

  /** A person's page. */
  backToRoster: string;
  identityTitle: string;
  nameLabel: string;
  nameEditUnavailable: string;
  companionProposed: string;
  profileIdLabel: string;
  nodeIdLabel: string;
  notInGraph: string;
  graphRelationsTitle: string;
  graphRelationsDescription: string;
  graphRelationsLoading: string;
  graphRelationsEmpty: string;
  graphRelationsError: string;
  openInCortex: string;
  relationshipsTitle: string;
  relationshipsDescription: string;
  noRelationships: string;
  noProfileId: string;
  kindLabel: string;
  trustLabel: string;
  trustInvalid: string;
  updatedLabel: string;
  createdUnavailable: string;
  declareUpdate: string;
  declaring: string;
  accept: string;
  reject: string;
  remove: string;
  saving: string;
  saved: string;
  confirmRemove: string;
  confirmReject: string;
  operatorDeclareNote: string;
  pendingNote: string;
  lowStakesNote: string;
  addRelationshipTitle: string;
  addRelationshipDescription: string;
  otherPerson: string;
  otherPersonPlaceholder: string;
  otherPersonRequired: string;
  declare: string;
  addRelationshipUnavailable: string;

  /** Merging one profile into another. */
  mergeTitle: string;
  mergeDescription: string;
  mergeTarget: string;
  mergeTargetPlaceholder: string;
  mergeAction: string;
  merging: string;
  mergeChooseTarget: string;
  mergeUnavailable: string;
  mergeNoTargets: string;
  mergeConfirm: (from: string, into: string) => string;

  /** The roster's own merge panel: fold one profile into another. */
  mergeRosterTitle: string;
  mergeRosterDescription: string;
  mergeRosterFrom: string;
  mergeRosterFromPlaceholder: string;
  mergeRosterInto: string;
  mergeRosterIntoPlaceholder: string;
  mergeRosterAction: string;
  mergeRosterChooseBoth: string;
  mergeRosterDifferent: string;
  mergeRosterNoCandidates: string;
  mergeRosterDone: (from: string, into: string) => string;

  /** Consent, on a person and in the roster's panel. */
  consentTitle: string;
  consentDescription: string;
  consentScope: string;
  consentVerdict: string;
  consentMayBeToldAbout: string;
  consentAllowsPerson: string;
  consentGranted: string;
  consentRevoked: string;
  consentDate: string;
  revokePointer: string;
  noConsents: string;
  consentsUnavailable: string;
  pendingConsentTitle: string;
  pendingConsentUnavailable: string;
  consentPanelTitle: string;
  consentPanelDescription: string;
  consentFormSubject: string;
  consentFormListener: string;
  consentFormScope: string;
  consentFormScopePlaceholder: string;
  grantConsent: string;
  revokeConsent: string;
  recording: string;
  consentRecorded: string;
  consentRules: string;
  noConsentsYet: string;
  confirmRevokeConsent: string;
  consentFieldsRequired: string;

  /** Memories from the review queue. */
  memoriesTitle: string;
  memoriesDescription: string;
  openMemory: string;
  memoriesUnavailable: string;
  noMemories: string;
  noMemoriesHint: string;
  correctReferences: string;
  referencesLevel: string;
  referencesPeople: string;
  referencesConsent: string;
  saveReferences: string;
  savingReferences: string;
  showMore: string;
  showLess: string;
  referenceSaved: string;
  referenceLevelRequired: string;

  /** What could not be read. */
  sourcesUnavailable: string;
  sourceGraph: string;
  sourceInterpersonal: string;
  sourceConsents: string;
  sourceMemories: string;
  sourceSharing: string;
  sourceSchema: string;

  /** The empty state's pointer to the queue that gives memories a subject. */
  classificationLink: string;

  /** The shared generic operation form's words. */
  run: string;
  running: string;
  result: string;
  error: string;
  stringsHint: string;
  secretStored: string;
  secretMissing: string;
  confirmDefault: string;

  /** The sharing policy card that moved out of Settings. */
  sharingTitle: string;
  sharingDescription: string;
  sharingKnob: string;
  sharingOn: string;
  sharingOff: string;
  sharingSave: string;
  sharingSaving: string;
  sharingSaved: string;
  sharingUnavailable: string;
  sharingAskDefault: string;
  sharingGatedNote: string;
  sharingRestartNote: string;

  /** The profile operations that moved out of Settings. */
  peopleOpsTitle: string;
  peopleOpsDescription: string;
  peopleOpsUnavailable: string;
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
    pendingCount: (n) => `${n} awaiting the operator`,

    backToRoster: "All people",
    identityTitle: "Identity",
    nameLabel: "Name",
    nameEditUnavailable:
      "The host does not expose a person rename operation to this console yet. The name shown is the one the graph carries.",
    companionProposed: "Companion-proposed name",
    profileIdLabel: "Profile id",
    nodeIdLabel: "Graph node",
    notInGraph: "This profile has no node in the current graph.",
    graphRelationsTitle: "Graph relations",
    graphRelationsDescription:
      "What the graph already knows about this person. The trust edges below are a separate surface.",
    graphRelationsLoading: "Reading the graph relations…",
    graphRelationsEmpty: "The graph holds no relations for this person.",
    graphRelationsError: "The graph relations could not be read",
    openInCortex: "Open in Graph",
    relationshipsTitle: "Trust edges between people",
    relationshipsDescription:
      "A kind and one trust weight per pair. Partner, family and trust above 0.50 always wait for the operator.",
    noRelationships: "No trust edge names this person yet.",
    noProfileId: "This node has no profile id the host exposes; its interpersonal edges cannot be edited here.",
    kindLabel: "Kind",
    trustLabel: "Trust",
    trustInvalid: "Trust must be a number between 0 and 1.",
    updatedLabel: "Updated",
    createdUnavailable: "The host does not expose when the edge was created.",
    declareUpdate: "Declare / update",
    declaring: "Declaring…",
    accept: "Accept",
    reject: "Reject",
    remove: "Remove",
    saving: "Saving…",
    saved: "Saved.",
    confirmRemove: "Remove the trust edge between these people?",
    confirmReject: "Reject the proposed trust edge between these people?",
    operatorDeclareNote: "Updating records an operator-declared edge; the companion's proposal is replaced.",
    pendingNote: "This edge is waiting for the operator's decision.",
    lowStakesNote: "Low-stakes and companion-inferred; the companion may be allowed to self-accept it.",
    addRelationshipTitle: "Declare a relationship",
    addRelationshipDescription: "Records an operator-declared edge. Nothing is shared by declaring it.",
    otherPerson: "Other person (profile id)",
    otherPersonPlaceholder: "profile id",
    otherPersonRequired: "Choose another person's profile id.",
    declare: "Declare",
    addRelationshipUnavailable: "This person has no profile id, so a new edge cannot be keyed to them here.",

    mergeTitle: "Merge this person",
    mergeDescription:
      "Fold this profile into another person: its facts, relationship history and bound client keys move to the survivor and this profile is removed.",
    mergeTarget: "Merge into",
    mergeTargetPlaceholder: "Choose the person to keep",
    mergeAction: "Merge person",
    merging: "Merging…",
    mergeChooseTarget: "Choose who should survive the merge.",
    mergeUnavailable: "This person has no profile id, so there is nothing to merge.",
    mergeNoTargets: "There is no other person with a profile id to merge into.",
    mergeConfirm: (from, into) =>
      `Merge ${from} into ${into}? ${from} will be retired; its facts, relationship and client keys move to ${into}.`,
    mergeRosterTitle: "Merge people",
    mergeRosterDescription:
      "Fold one profile into another: its facts, relationship history and bound client keys move to the survivor, and the retired profile is removed. Anonymous profiles are the usual source.",
    mergeRosterFrom: "Retire",
    mergeRosterFromPlaceholder: "Choose the profile to retire",
    mergeRosterInto: "Keep",
    mergeRosterIntoPlaceholder: "Choose the survivor",
    mergeRosterAction: "Merge profiles",
    mergeRosterChooseBoth: "Choose both the profile to retire and the one to keep.",
    mergeRosterDifferent: "Choose two different people to merge.",
    mergeRosterNoCandidates: "At least two people with a profile id are needed to merge.",
    mergeRosterDone: (from, into) => `Merged ${from} into ${into}.`,

    consentTitle: "Consent records",
    consentDescription:
      "Every grant and revocation that names this person, read-only. Revocation is recorded in the consent panel on the roster.",
    consentScope: "Scope",
    consentVerdict: "Verdict",
    consentMayBeToldAbout: "may be told about",
    consentAllowsPerson: "allows this person to be told about",
    consentGranted: "Granted",
    consentRevoked: "Revoked",
    consentDate: "Recorded",
    revokePointer: "Revoke in the consent panel",
    noConsents: "No consent record names this person.",
    consentsUnavailable: "Consent records could not be read",
    pendingConsentTitle: "Pending consent questions",
    pendingConsentUnavailable:
      "The host does not expose pending consent questions to this console yet. When it does, the questions involving this person will appear here; answers are recorded as grants and revocations in the consent panel.",
    consentPanelTitle: "Consent records",
    consentPanelDescription:
      "Grant or revoke one subject's permission for one listener to be told a memory id, a category, or everything (*). A later revocation wins by recency.",
    consentFormSubject: "Subject (profile id)",
    consentFormListener: "Listener (profile id)",
    consentFormScope: "Scope",
    consentFormScopePlaceholder: "memory id, category, or *",
    grantConsent: "Record consent",
    revokeConsent: "Revoke consent",
    recording: "Recording…",
    consentRecorded: "The consent record was written.",
    consentRules: "Consent is the subject's answer, not the listener's report of it.",
    noConsentsYet: "No consent records yet.",
    confirmRevokeConsent: "Record a revocation for this scope?",
    consentFieldsRequired: "A subject, a listener and a scope are required.",

    memoriesTitle: "Memories that mention this person",
    openMemory: "Open the Memory page for this person",
    memoriesDescription:
      "From the classification review queue, which is the only memory read the console exposes. Classifying a memory takes it out of the queue.",
    memoriesUnavailable: "The review queue could not be read",
    noMemories: "No memory awaiting classification names this person.",
    noMemoriesHint: "The console cannot list every memory by subject yet; this section only sees the unclassified queue.",
    correctReferences: "Correct references",
    referencesLevel: "Confidentiality",
    referencesPeople: "People this is about",
    referencesConsent: "Requires consent",
    saveReferences: "Save and classify",
    savingReferences: "Saving…",
    showMore: "Show full content",
    showLess: "Show less",
    referenceSaved: "Saved; the memory left the review queue.",
    referenceLevelRequired: "Choose a confidentiality level first.",

    sourcesUnavailable: "Some surfaces did not answer. What did answer is shown below.",
    sourceGraph: "Graph",
    sourceInterpersonal: "Trust edges",
    sourceConsents: "Consent records",
    sourceMemories: "Review queue",
    sourceSharing: "Sharing policy",
    sourceSchema: "Operation schema",

    classificationLink: "Open the classification queue",

    run: "Run",
    running: "Running…",
    result: "Result",
    error: "That operation was refused",
    stringsHint: "comma separated",
    secretStored: "a value is stored",
    secretMissing: "nothing stored yet",
    confirmDefault: "Run this operation?",

    sharingTitle: "Sharing policy",
    sharingDescription:
      "The one interpersonal knob: whether a low-stakes companion inference may take effect without the operator.",
    sharingKnob: "Auto-accept low-risk relationships",
    sharingOn: "On: a low-stakes inferred edge may take effect without the operator.",
    sharingOff: "Off: the companion asks before accepting a proposed relationship.",
    sharingSave: "Save policy",
    sharingSaving: "Saving…",
    sharingSaved: "Saved; the host applies it at its next start.",
    sharingUnavailable: "The host does not expose this policy to this page.",
    sharingAskDefault: "Off by default. Turning it on is an explicit operator decision, never a silent change.",
    sharingGatedNote: "Partner, family and trust above 0.50 always wait for the operator.",
    sharingRestartNote: "A change is applied at the host's next start.",

    peopleOpsTitle: "People operations",
    peopleOpsDescription:
      "The profile operations that used to sit in Settings: meet someone, record an interaction, add a note, or forget a person.",
    peopleOpsUnavailable: "The host did not offer these operations.",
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
    pendingCount: (n) => `${n} 条等待操作者`,

    backToRoster: "所有人物",
    identityTitle: "身份",
    nameLabel: "姓名",
    nameEditUnavailable: "宿主尚未向此控制台提供重命名人物的操作。这里显示的是图谱中的姓名。",
    companionProposed: "同伴提议的姓名",
    profileIdLabel: "联系人 ID",
    nodeIdLabel: "图谱节点",
    notInGraph: "此联系人在当前图谱中没有节点。",
    graphRelationsTitle: "图谱关系",
    graphRelationsDescription: "图谱已经知道的关于此人的信息。下面的信任关系属于另一个界面。",
    graphRelationsLoading: "正在读取图谱关系…",
    graphRelationsEmpty: "图谱中没有此人的关系。",
    graphRelationsError: "无法读取图谱关系",
    openInCortex: "在图谱中打开",
    relationshipsTitle: "人与人之间的信任关系",
    relationshipsDescription: "每一对人有关系类型和一个信任权重。伴侣、家人以及高于 0.50 的信任始终等待操作者。",
    noRelationships: "还没有信任关系指向此人。",
    noProfileId: "此节点没有宿主暴露的联系人 ID，无法在这里编辑它的人际关系。",
    kindLabel: "类型",
    trustLabel: "信任",
    trustInvalid: "信任必须是 0 到 1 之间的数字。",
    updatedLabel: "更新于",
    createdUnavailable: "宿主尚未提供关系的创建时间。",
    declareUpdate: "声明 / 更新",
    declaring: "正在声明…",
    accept: "接受",
    reject: "拒绝",
    remove: "删除",
    saving: "正在保存…",
    saved: "已保存。",
    confirmRemove: "删除这两人之间的信任关系？",
    confirmReject: "拒绝这两人之间提议的信任关系？",
    operatorDeclareNote: "更新会记录一条由操作者声明的关系，同伴的提议会被替换。",
    pendingNote: "此关系正在等待操作者决定。",
    lowStakesNote: "低风险且由同伴推断；可以允许同伴自行接受。",
    addRelationshipTitle: "声明一段关系",
    addRelationshipDescription: "记录一条由操作者声明的关系。声明本身不会分享任何内容。",
    otherPerson: "另一个人（联系人 ID）",
    otherPersonPlaceholder: "联系人 ID",
    otherPersonRequired: "请选择另一个人的联系人 ID。",
    declare: "声明",
    addRelationshipUnavailable: "此人没有联系人 ID，无法在这里为它新建关系。",

    mergeTitle: "合并此人",
    mergeDescription: "把这个联系人并入另一个人：此人的记忆、关系历史和绑定的客户端键会移到保留者，此联系人随后被移除。",
    mergeTarget: "并入",
    mergeTargetPlaceholder: "选择要保留的人",
    mergeAction: "合并联系人",
    merging: "正在合并…",
    mergeChooseTarget: "请选择合并后保留的人。",
    mergeUnavailable: "此人没有联系人 ID，无法合并。",
    mergeNoTargets: "没有其他带联系人 ID 的人可以并入。",
    mergeConfirm: (from, into) => `把 ${from} 并入 ${into}？${from} 会被移除，其记忆、关系和客户端键会移到 ${into}。`,
    mergeRosterTitle: "合并联系人",
    mergeRosterDescription:
      "把一个联系人并入另一个：其记忆、关系历史和绑定的客户端键会移到保留者，被并入的联系人随后移除。被合并的通常是匿名账号。",
    mergeRosterFrom: "被并入",
    mergeRosterFromPlaceholder: "选择要被并入的联系人",
    mergeRosterInto: "保留",
    mergeRosterIntoPlaceholder: "选择保留的联系人",
    mergeRosterAction: "合并联系人",
    mergeRosterChooseBoth: "请选择被并入者和保留者。",
    mergeRosterDifferent: "请选择两个不同的联系人。",
    mergeRosterNoCandidates: "至少需要两个带联系人 ID 的人才能合并。",
    mergeRosterDone: (from, into) => `已将 ${from} 并入 ${into}。`,

    consentTitle: "同意记录",
    consentDescription: "所有涉及此人的授权与撤销，只读。撤销在名册的同意面板中记录。",
    consentScope: "范围",
    consentVerdict: "结果",
    consentMayBeToldAbout: "获准获知",
    consentAllowsPerson: "允许此人获知",
    consentGranted: "已授权",
    consentRevoked: "已撤销",
    consentDate: "记录时间",
    revokePointer: "在同意面板中撤销",
    noConsents: "没有同意记录涉及此人。",
    consentsUnavailable: "无法读取同意记录",
    pendingConsentTitle: "待处理的同意问题",
    pendingConsentUnavailable:
      "宿主尚未向此控制台提供待处理的同意问题。提供后，涉及此人的问题会显示在这里；答案会以授权和撤销的形式记录在同意面板中。",
    consentPanelTitle: "同意记录",
    consentPanelDescription:
      "授权或撤销某个主体允许某个听取者获知一条记忆 ID、一个类别或全部内容（*）。较新的撤销按时间生效。",
    consentFormSubject: "主体（联系人 ID）",
    consentFormListener: "听取者（联系人 ID）",
    consentFormScope: "范围",
    consentFormScopePlaceholder: "记忆 ID、类别或 *",
    grantConsent: "记录同意",
    revokeConsent: "撤销同意",
    recording: "正在记录…",
    consentRecorded: "同意记录已写入。",
    consentRules: "同意是主体的回答，而不是听取者的转述。",
    noConsentsYet: "还没有同意记录。",
    confirmRevokeConsent: "为此范围记录一次撤销？",
    consentFieldsRequired: "主体、听取者和范围都是必填的。",

    memoriesTitle: "提到此人的记忆",
    openMemory: "在记忆页面中查看此人",
    memoriesDescription: "来自待分类队列，这是控制台唯一暴露的记忆读取。分类后记忆会离开队列。",
    memoriesUnavailable: "无法读取待分类队列",
    noMemories: "没有等待分类的记忆提到此人。",
    noMemoriesHint: "控制台尚不能按对象列出所有记忆；这里只能看到未分类队列。",
    correctReferences: "纠正引用",
    referencesLevel: "保密等级",
    referencesPeople: "相关的联系人",
    referencesConsent: "需要同意",
    saveReferences: "保存并分类",
    savingReferences: "正在保存…",
    showMore: "显示完整内容",
    showLess: "收起",
    referenceSaved: "已保存；该记忆已离开待分类队列。",
    referenceLevelRequired: "请先选择一个保密等级。",

    sourcesUnavailable: "部分界面没有响应。下方显示的是已读取到的内容。",
    sourceGraph: "图谱",
    sourceInterpersonal: "信任关系",
    sourceConsents: "同意记录",
    sourceMemories: "待分类队列",
    sourceSharing: "分享策略",
    sourceSchema: "操作架构",

    classificationLink: "打开分类队列",

    run: "运行",
    running: "正在运行…",
    result: "结果",
    error: "该操作被拒绝",
    stringsHint: "逗号分隔",
    secretStored: "已保存一个值",
    secretMissing: "尚未保存",
    confirmDefault: "运行此操作？",

    sharingTitle: "分享策略",
    sharingDescription: "唯一的人际开关：低风险的同伴推断是否可以在没有操作者的情况下生效。",
    sharingKnob: "自动接受低风险关系",
    sharingOn: "开启：低风险的推断关系可以不经操作者直接生效。",
    sharingOff: "关闭：同伴在接受提议的关系前会先询问。",
    sharingSave: "保存策略",
    sharingSaving: "正在保存…",
    sharingSaved: "已保存；宿主会在下次启动时应用。",
    sharingUnavailable: "宿主没有向此页面提供该策略。",
    sharingAskDefault: "默认关闭。开启是操作者的明确决定，绝不会静默改变。",
    sharingGatedNote: "伴侣、家人以及高于 0.50 的信任始终等待操作者。",
    sharingRestartNote: "更改会在宿主下次启动时应用。",

    peopleOpsTitle: "人物操作",
    peopleOpsDescription: "原先位于设置中的联系人操作：认识某人、记录互动、添加备注或忘记某人。",
    peopleOpsUnavailable: "宿主没有提供这些操作。",
  },
};
