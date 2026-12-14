import type { Strings } from "@/lib/i18n";

// The tools page's copy. The host sends names, descriptions and states; what is
// translated here is the frame and the labels around them.

export interface ToolsText {
  title: string;
  description: string;
  loading: string;
  error: string;

  builtinTitle: string;
  builtinHelp: string;
  noBuiltin: string;
  builtinSearch: string;
  builtinNoMatch: string;
  builtinCount: (n: number) => string;
  groups: Record<string, { title: string; help: string }>;

  serversTitle: string;
  serversHelp: string;
  noServers: string;
  mcpBroken: string;

  /** The stored list and the running manager disagree: a restart would apply it. */
  restartRequired: string;
  /** The model's catalog is read when eidos starts; a stdio restart applies the connection. */
  restartHint: string;
  mappingTitle: string;
  mappingHelp: string;
  mappingEmpty: string;
  discovered: string;
  noTools: string;
  enabledFlag: string;
  requiredFlag: string;
  disabledFlag: string;

  test: string;
  testing: string;
  testPassed: string;
  testFailed: string;
  remove: string;
  removing: string;
  confirmRemove: (name: string) => string;
  edit: string;
  restart: string;
  restarting: string;

  debugTitle: string;
  debugHelp: string;
  debugTool: string;
  debugArgs: string;
  debugCall: string;
  debugCalling: string;
  debugResult: string;
  debugNoTools: string;

  logTitle: string;
  logHelp: string;
  logEmpty: string;

  addTitle: string;
  addHelp: string;
  add: string;
  editTitle: string;
  editHelp: string;
  save: string;
  saving: string;
  cancel: string;
  /** Saving a changed stdio server leaves its process on the old configuration. */
  confirmStdioRestart: string;

  fieldName: string;
  fieldDescription: string;
  fieldTransport: string;
  fieldUrl: string;
  fieldCommand: string;
  fieldArgs: string;
  fieldHeaders: string;
  fieldTimeout: string;
  fieldAllowHosts: string;
  fieldAllowInsecureLocal: string;
  fieldEnabled: string;
  fieldRequired: string;
  headerName: string;
  headerValue: string;
  headerAdd: string;
  headerRemove: string;
  hintList: string;
  hintSecret: string;
  hintTimeout: string;

  mappingRemote: string;
  mappingExposed: string;
  mappingAdd: string;
  mappingRemove: string;
  discover: string;
  discovering: string;
  discoveredCount: (n: number) => string;
  discoverFailed: string;
  discoverLog: string;

  /** The state words: the running manager's, plus "configured" for a stored one. */
  state: Record<string, string>;
}

export const TOOLS_TEXT: Strings<ToolsText> = {
  en: {
    title: "Tools",
    description:
      "Everything the agent can call: its own tools, and the MCP servers an operator configured. Servers are edited here; a stdio server can restart in place, everything else connects on the next start.",
    loading: "Reading the tools…",
    error: "That request was refused",

    builtinTitle: "Builtin tools",
    builtinHelp: "The tools the companion has without any MCP server, grouped by what they are for.",
    noBuiltin: "This build exposes no builtin tools.",
    builtinSearch: "Filter builtin tools",
    builtinNoMatch: "No builtin tool matches that filter.",
    builtinCount: (n) => `${n} tool${n === 1 ? "" : "s"}`,
    groups: {
      memory: { title: "Memory & knowledge", help: "Store, recall and look things up" },
      state: { title: "Feelings & learning", help: "Decisions, evidence and failures" },
      continuity: { title: "Continuity", help: "Checkpoints, reminders and conflict proposals" },
      sharing: { title: "Privacy & sharing", help: "Shareability, consent and relationships" },
      workspace: { title: "Workspace files", help: "Read, write and search files in the workspace" },
      shell: { title: "Shell & web", help: "Commands and network reads" },
      code: { title: "Code intelligence", help: "Language servers and the code index" },
      agents: { title: "Agents & skills", help: "Skills, plans and subagents" },
      other: { title: "Other tools", help: "Tools without a group yet" },
    },

    serversTitle: "MCP servers",
    serversHelp:
      "Each server's stored configuration beside what the running process connected, the tools it advertises, and the names the model calls them by.",
    noServers: "No MCP server is configured. Add one; it connects on the next start.",
    mcpBroken: "The stored server list does not decode. Add or remove a server to replace it.",

    restartRequired: "Restart required — the running process still has the old configuration",
    restartHint:
      "The model's tool catalog is read when eidos starts, so a new or renamed tool reaches it after a restart of the server process. A stdio restart applies the connection now.",
    mappingTitle: "Mapping",
    mappingHelp: "The server's own tool names on the left, the names the model calls on the right.",
    mappingEmpty: "No tool is mapped yet. Discover the server and name its tools.",
    discovered: "Advertised",
    noTools: "No tool is advertised",
    enabledFlag: "enabled",
    requiredFlag: "required",
    disabledFlag: "disabled",

    test: "Test",
    testing: "Testing…",
    testPassed: "Connected; the server's tools are listed below.",
    testFailed: "The probe failed",
    remove: "Remove",
    removing: "Removing…",
    confirmRemove: (name) => `Remove the MCP server "${name}"? Connections and tools go with it.`,
    edit: "Edit",
    restart: "Restart",
    restarting: "Restarting…",

    debugTitle: "Debug call",
    debugHelp: "Invoke one of the server's tools directly. The call goes to the running server, not the model.",
    debugTool: "Tool",
    debugArgs: "Arguments (JSON)",
    debugCall: "Call tool",
    debugCalling: "Calling…",
    debugResult: "Result",
    debugNoTools: "Connect the server to list its tools.",

    logTitle: "Live log",
    logHelp: "The newest stderr lines of the running process, capped at 100.",
    logEmpty: "The process has written nothing yet.",

    addTitle: "Add an MCP server",
    addHelp:
      "Validated exactly as the stored list is before it is saved, and applied on the next start.",
    add: "Add server",
    editTitle: "Edit MCP server",
    editHelp:
      "Saved immediately. A stdio server can then be restarted to apply its connection; the model's tool names are read when eidos starts.",
    save: "Save server",
    saving: "Saving…",
    cancel: "Cancel",
    confirmStdioRestart:
      "This stdio server runs as its own process, so the running copy keeps the old configuration until you restart it. Save the change now?",

    fieldName: "Name",
    fieldDescription: "Description",
    fieldTransport: "Transport",
    fieldUrl: "URL",
    fieldCommand: "Command",
    fieldArgs: "Arguments",
    fieldHeaders: "Headers",
    fieldTimeout: "Timeout",
    fieldAllowHosts: "Allowed hosts",
    fieldAllowInsecureLocal: "Allow http to localhost",
    fieldEnabled: "Enabled",
    fieldRequired: "Required",
    headerName: "Header",
    headerValue: "Value",
    headerAdd: "Add header",
    headerRemove: "Remove header",
    hintList: "comma separated",
    hintSecret: "a credential must be a ${ENV_VAR} reference",
    hintTimeout: "30s when empty",

    mappingRemote: "Server tool",
    mappingExposed: "Model name",
    mappingAdd: "Add tool",
    mappingRemove: "Remove tool",
    discover: "Discover",
    discovering: "Discovering…",
    discoveredCount: (n) => `${n} tool${n === 1 ? "" : "s"} discovered`,
    discoverFailed: "Discovery failed",
    discoverLog: "Server stderr",

    state: {
      connected: "Connected",
      unavailable: "Unavailable",
      configured: "Configured",
      disabled: "Disabled",
      closed: "Closed",
    },
  },
  zh: {
    title: "工具",
    description:
      "同伴可以调用的一切：它自带的工具，以及操作者配置的 MCP 服务器。服务器在这里编辑；stdio 服务器可以就地重启，其余的在下次启动时连接。",
    loading: "正在读取工具…",
    error: "该请求被拒绝",

    builtinTitle: "内置工具",
    builtinHelp: "不依赖任何 MCP 服务器时，同伴就有的工具，按用途分组。",
    noBuiltin: "此构建没有暴露内置工具。",
    builtinSearch: "筛选内置工具",
    builtinNoMatch: "没有符合筛选条件的内置工具。",
    builtinCount: (n) => `${n} 个工具`,
    groups: {
      memory: { title: "记忆与知识", help: "存储、召回与查询" },
      state: { title: "感受与学习", help: "决定、证据与失败" },
      continuity: { title: "连续性", help: "检查点、提醒与冲突提议" },
      sharing: { title: "隐私与分享", help: "可分享性、同意与关系" },
      workspace: { title: "工作区文件", help: "读写与搜索工作区文件" },
      shell: { title: "Shell 与网络", help: "命令与网络读取" },
      code: { title: "代码智能", help: "语言服务器与代码索引" },
      agents: { title: "代理与技能", help: "技能、计划与子代理" },
      other: { title: "其他工具", help: "尚未归类的工具" },
    },

    serversTitle: "MCP 服务器",
    serversHelp: "每个服务器已保存的配置、运行进程实际连接到的状态、它公布的每个工具，以及同伴调用它们时使用的名字。",
    noServers: "尚未配置 MCP 服务器。添加一个，下次启动时连接。",
    mcpBroken: "已保存的服务器列表无法解析。添加或移除一个服务器以替换它。",

    restartRequired: "需要重启——运行中的进程仍是旧配置",
    restartHint:
      "同伴的工具目录在 eidos 启动时读取，因此新增或改名的工具要等服务器进程重启后才会到达它。stdio 重启会立即应用连接配置。",
    mappingTitle: "映射",
    mappingHelp: "左边是服务器自己的工具名，右边是同伴调用时使用的名字。",
    mappingEmpty: "尚未映射任何工具。先发现服务器的工具，再为它们命名。",
    discovered: "已公布",
    noTools: "没有公布任何工具",
    enabledFlag: "已启用",
    requiredFlag: "必需",
    disabledFlag: "已停用",

    test: "测试",
    testing: "正在测试…",
    testPassed: "已连接；服务器的工具见下。",
    testFailed: "探测失败",
    remove: "移除",
    removing: "正在移除…",
    confirmRemove: (name) => `移除 MCP 服务器“${name}”？连接和工具会一并消失。`,
    edit: "编辑",
    restart: "重启",
    restarting: "正在重启…",

    debugTitle: "调试调用",
    debugHelp: "直接调用服务器的一个工具。调用发给运行中的服务器，而不是模型。",
    debugTool: "工具",
    debugArgs: "参数（JSON）",
    debugCall: "调用工具",
    debugCalling: "正在调用…",
    debugResult: "结果",
    debugNoTools: "先连接服务器，才能列出它的工具。",

    logTitle: "实时日志",
    logHelp: "运行中进程最新的标准错误输出，最多 100 行。",
    logEmpty: "该进程还没有输出。",

    addTitle: "添加 MCP 服务器",
    addHelp: "保存前按与已保存列表相同的规则校验，下次启动时生效。",
    add: "添加服务器",
    editTitle: "编辑 MCP 服务器",
    editHelp: "立即保存。之后可以重启 stdio 服务器以应用连接配置；同伴看到的工具名在 eidos 启动时读取。",
    save: "保存服务器",
    saving: "正在保存…",
    cancel: "取消",
    confirmStdioRestart:
      "stdio 服务器是独立进程，运行中的副本会保持旧配置，直到你重启它。现在保存吗？",

    fieldName: "名称",
    fieldDescription: "描述",
    fieldTransport: "传输",
    fieldUrl: "地址",
    fieldCommand: "命令",
    fieldArgs: "参数",
    fieldHeaders: "请求头",
    fieldTimeout: "超时",
    fieldAllowHosts: "允许的主机",
    fieldAllowInsecureLocal: "允许对 localhost 使用 http",
    fieldEnabled: "启用",
    fieldRequired: "必需",
    headerName: "请求头",
    headerValue: "值",
    headerAdd: "添加请求头",
    headerRemove: "移除请求头",
    hintList: "逗号分隔",
    hintSecret: "凭据必须写成 ${ENV_VAR} 引用",
    hintTimeout: "留空为 30s",

    mappingRemote: "服务器工具",
    mappingExposed: "同伴名称",
    mappingAdd: "添加工具",
    mappingRemove: "移除工具",
    discover: "发现",
    discovering: "正在发现…",
    discoveredCount: (n) => `已发现 ${n} 个工具`,
    discoverFailed: "发现失败",
    discoverLog: "服务器错误输出",

    state: {
      connected: "已连接",
      unavailable: "不可用",
      configured: "已配置",
      disabled: "已停用",
      closed: "已关闭",
    },
  },
};

/** A state's word: the host's own when this page has not translated it. */
export function stateLabel(t: ToolsText, state: string): string {
  return t.state[state] ?? state;
}
