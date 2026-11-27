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

  serversTitle: string;
  serversHelp: string;
  noServers: string;
  mcpBroken: string;

  /** The stored list and the running manager disagree: a restart would apply it. */
  restartRequired: string;
  allowed: string;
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

  addTitle: string;
  addHelp: string;
  add: string;
  adding: string;

  fieldName: string;
  fieldDescription: string;
  fieldTransport: string;
  fieldUrl: string;
  fieldCommand: string;
  fieldArgs: string;
  fieldHeaders: string;
  fieldTimeout: string;
  fieldTools: string;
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

  /** The state words: the running manager's, plus "configured" for a stored one. */
  state: Record<string, string>;
}

export const TOOLS_TEXT: Strings<ToolsText> = {
  en: {
    title: "Tools",
    description:
      "Everything the agent can call: its own tools, and the MCP servers an operator configured. Servers are edited here; they connect on the next start.",
    loading: "Reading the tools…",
    error: "That request was refused",

    builtinTitle: "Builtin tools",
    builtinHelp: "The tools the companion has without any MCP server.",
    noBuiltin: "This build exposes no builtin tools.",

    serversTitle: "MCP servers",
    serversHelp:
      "Each server's stored configuration beside what the running process connected, and the tools it may expose to the agent.",
    noServers: "No MCP server is configured. Add one below; it connects on the next start.",
    mcpBroken: "The stored server list does not decode. Add or remove a server to replace it.",

    restartRequired: "Restart required — the running process still has the old configuration",
    allowed: "Allowed",
    discovered: "Discovered",
    noTools: "No tool is advertised",
    enabledFlag: "enabled",
    requiredFlag: "required",
    disabledFlag: "disabled",

    test: "Test connection",
    testing: "Testing…",
    testPassed: "Connected; the tool list is above.",
    testFailed: "The probe failed",
    remove: "Remove",
    removing: "Removing…",
    confirmRemove: (name) => `Remove the MCP server "${name}"? Connections and tools go with it.`,

    addTitle: "Add an MCP server",
    addHelp:
      "Validated exactly as the stored list is before it is saved, and applied on the next start.",
    add: "Add server",
    adding: "Adding…",

    fieldName: "Name",
    fieldDescription: "Description",
    fieldTransport: "Transport",
    fieldUrl: "URL",
    fieldCommand: "Command",
    fieldArgs: "Arguments",
    fieldHeaders: "Headers",
    fieldTimeout: "Timeout",
    fieldTools: "Tool allowlist",
    fieldAllowHosts: "Allowed hosts",
    fieldAllowInsecureLocal: "Allow plain http to a loopback endpoint",
    fieldEnabled: "Enabled",
    fieldRequired: "Required",
    headerName: "Header",
    headerValue: "Value",
    headerAdd: "Add header",
    headerRemove: "Remove header",
    hintList: "comma separated",
    hintSecret: "a credential must be a ${ENV_VAR} reference",
    hintTimeout: "30s when empty",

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
      "同伴可以调用的一切：它自带的工具，以及操作者配置的 MCP 服务器。服务器在这里编辑，下次启动时连接。",
    loading: "正在读取工具…",
    error: "该请求被拒绝",

    builtinTitle: "内置工具",
    builtinHelp: "不依赖任何 MCP 服务器时，同伴就有的工具。",
    noBuiltin: "此构建没有暴露内置工具。",

    serversTitle: "MCP 服务器",
    serversHelp: "每个服务器已保存的配置、运行进程实际连接到的状态，以及它可以暴露给同伴的工具。",
    noServers: "尚未配置 MCP 服务器。在下方添加，下次启动时连接。",
    mcpBroken: "已保存的服务器列表无法解析。添加或移除一个服务器以替换它。",

    restartRequired: "需要重启——运行中的进程仍是旧配置",
    allowed: "允许",
    discovered: "已发现",
    noTools: "没有公布任何工具",
    enabledFlag: "已启用",
    requiredFlag: "必需",
    disabledFlag: "已停用",

    test: "测试连接",
    testing: "正在测试…",
    testPassed: "已连接；工具列表见上。",
    testFailed: "探测失败",
    remove: "移除",
    removing: "正在移除…",
    confirmRemove: (name) => `移除 MCP 服务器“${name}”？连接和工具会一并消失。`,

    addTitle: "添加 MCP 服务器",
    addHelp: "保存前按与已保存列表相同的规则校验，下次启动时生效。",
    add: "添加服务器",
    adding: "正在添加…",

    fieldName: "名称",
    fieldDescription: "描述",
    fieldTransport: "传输",
    fieldUrl: "地址",
    fieldCommand: "命令",
    fieldArgs: "参数",
    fieldHeaders: "请求头",
    fieldTimeout: "超时",
    fieldTools: "工具白名单",
    fieldAllowHosts: "允许的主机",
    fieldAllowInsecureLocal: "允许对回环地址使用明文 http",
    fieldEnabled: "启用",
    fieldRequired: "必需",
    headerName: "请求头",
    headerValue: "值",
    headerAdd: "添加请求头",
    headerRemove: "移除请求头",
    hintList: "逗号分隔",
    hintSecret: "凭据必须写成 ${ENV_VAR} 引用",
    hintTimeout: "留空为 30s",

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
