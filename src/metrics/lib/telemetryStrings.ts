import type { Strings } from "@/lib/i18n";

export interface TelemetryText {
  runtime: string;
  logs: string;
  loading: string;
  readFailed: string;
  retry: string;
  unavailable: string;
  filterTitle: string;
  requestId: string;
  traceId: string;
  requestIdPlaceholder: string;
  traceIdPlaceholder: string;
  applyFilter: string;
  clearFilter: string;
  filteredBy: string;
  requests: string;
  errors: string;
  latency: string;
  modelCalls: string;
  tokens: string;
  cacheHit: string;
  tools: string;
  logEntries: string;
  warnings: string;
  gauges: string;
  recentTraces: string;
  trace: string;
  request: string;
  status: string;
  duration: string;
  events: string;
  noTraces: string;
  requestsTitle: string;
  latencyTitle: string;
  modelCallsTitle: string;
  modelTokensTitle: string;
  modelTpsTitle: string;
  modelDurationTitle: string;
  toolCallsTitle: string;
  toolDurationTitle: string;
  logsTitle: string;
  noChartData: string;
  logsDescription: string;
  level: string;
  allLevels: string;
  source: string;
  sourcePlaceholder: string;
  search: string;
  searchPlaceholder: string;
  refresh: string;
  total: (n: string) => string;
  truncated: string;
  noLogs: string;
  noLogsHint: string;
  attrs: string;
  openLogs: string;
  levelNames: Record<string, string>;
}

export const TELEMETRY_TEXT: Strings<TelemetryText> = {
  en: {
    runtime: "Runtime",
    logs: "Logs",
    loading: "Reading telemetry…",
    readFailed: "Telemetry could not be read",
    retry: "Try again",
    unavailable: "Telemetry is unavailable on this host",
    filterTitle: "Correlation filter",
    requestId: "Request id",
    traceId: "Trace id",
    requestIdPlaceholder: "x-request-id",
    traceIdPlaceholder: "trace id",
    applyFilter: "Filter",
    clearFilter: "Clear",
    filteredBy: "Filtered",
    requests: "HTTP requests",
    errors: "Errors",
    latency: "P95 latency",
    modelCalls: "Model calls",
    tokens: "Tokens (prompt / cached / completion)",
    cacheHit: "Prompt cache hit",
    tools: "Tool calls",
    logEntries: "Log lines",
    warnings: "Warnings",
    gauges: "Current gauges",
    recentTraces: "Recent correlated activity",
    trace: "Trace",
    request: "Request",
    status: "Status",
    duration: "Duration",
    events: "Events",
    noTraces: "No correlated traces in this range.",
    requestsTitle: "HTTP requests",
    latencyTitle: "HTTP latency",
    modelCallsTitle: "Model calls",
    modelTokensTitle: "Model tokens",
    modelTpsTitle: "Model throughput",
    modelDurationTitle: "Model call duration",
    toolCallsTitle: "Tool calls",
    toolDurationTitle: "Tool call duration",
    logsTitle: "Log volume",
    noChartData: "No samples in this range.",
    logsDescription: "Structured log lines stored in the companion's tempest file, correlated to metrics by request and trace id.",
    level: "Level",
    allLevels: "All levels",
    source: "Source",
    sourcePlaceholder: "server, model, tool, http",
    search: "Search",
    searchPlaceholder: "message or attribute text",
    refresh: "Refresh",
    total: (n) => `${n} lines`,
    truncated: "Showing the newest entries; more matched.",
    noLogs: "No logs match",
    noLogsHint: "Change the range, clear the correlation filter, or adjust the search.",
    attrs: "Attributes",
    openLogs: "Open logs",
    levelNames: { debug: "debug", info: "info", warn: "warn", error: "error" },
  },
  zh: {
    runtime: "运行时",
    logs: "日志",
    loading: "正在读取遥测数据…",
    readFailed: "无法读取遥测数据",
    retry: "重试",
    unavailable: "此主机上没有遥测数据",
    filterTitle: "关联过滤",
    requestId: "请求 ID",
    traceId: "跟踪 ID",
    requestIdPlaceholder: "x-request-id",
    traceIdPlaceholder: "trace id",
    applyFilter: "过滤",
    clearFilter: "清除",
    filteredBy: "正在过滤",
    requests: "HTTP 请求",
    errors: "错误",
    latency: "P95 延迟",
    modelCalls: "模型调用",
    tokens: "Token（提示 / 缓存 / 完成）",
    cacheHit: "提示缓存命中",
    tools: "工具调用",
    logEntries: "日志行",
    warnings: "警告",
    gauges: "当前指标",
    recentTraces: "最近关联活动",
    trace: "跟踪",
    request: "请求",
    status: "状态",
    duration: "耗时",
    events: "事件",
    noTraces: "该范围内没有关联跟踪。",
    requestsTitle: "HTTP 请求",
    latencyTitle: "HTTP 延迟",
    modelCallsTitle: "模型调用",
    modelTokensTitle: "模型 Token",
    modelTpsTitle: "模型吞吐",
    modelDurationTitle: "模型调用耗时",
    toolCallsTitle: "工具调用",
    toolDurationTitle: "工具调用耗时",
    logsTitle: "日志数量",
    noChartData: "该范围内没有样本。",
    logsDescription: "存储在同伴 tempest 文件中的结构化日志，通过请求与跟踪 ID 与指标关联。",
    level: "级别",
    allLevels: "全部级别",
    source: "来源",
    sourcePlaceholder: "server、model、tool、http",
    search: "搜索",
    searchPlaceholder: "消息或属性文本",
    refresh: "刷新",
    total: (n) => `${n} 行`,
    truncated: "仅显示最新条目；还有更多匹配。",
    noLogs: "没有匹配的日志",
    noLogsHint: "请调整范围、清除关联过滤或修改搜索条件。",
    attrs: "属性",
    openLogs: "打开日志",
    levelNames: { debug: "调试", info: "信息", warn: "警告", error: "错误" },
  },
};
