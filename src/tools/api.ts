// The tools page's API: the overview, the server editor, discovery, a debug
// call and a running server's log. All of them are the tools server's own
// (server/tools), asked for relative to the page's base — the page is mounted at
// /tools/ and resolves every URL against it.

import { getJSON, postJSON } from "@/lib/client";

/** One tool the agent can call without an MCP server. */
export interface BuiltinTool {
  name: string;
  description: string;
}

/** One MCP server: the stored configuration merged with the running state. */
export interface ServerInfo {
  name: string;
  description?: string;
  /** stdio | sse | streamable */
  transport?: string;
  /** A non-secret description of where it points. */
  target?: string;
  enabled: boolean;
  required?: boolean;
  /** disabled | configured | connected | unavailable | closed */
  state: string;
  /** The stored mapping: the server's own tool names, each with the name the model sees. */
  tools?: Record<string, string>;
  /** Every tool the running server advertises, mapped or not. */
  discoveredTools?: string[];
  /** The running process owns this server as a child process, so it can restart it. */
  restartable: boolean;
  /** The running manager has not picked the stored configuration up yet. */
  restartRequired: boolean;
  error?: string;
}

/** Everything the page draws. */
export interface Overview {
  builtin: BuiltinTool[];
  servers: ServerInfo[];
  /** The stored server list could not be decoded; builtin still answers. */
  mcpError?: string;
}

/**
 * One server as it is stored — the shape the edit form posts. It mirrors
 * mcp.Server, which is what the host decodes and validates.
 */
export interface ServerInput {
  name: string;
  description?: string;
  enabled: boolean;
  required?: boolean;
  transport: string;
  url?: string;
  command?: string;
  args?: string[];
  headers?: Record<string, string>;
  timeout?: string;
  /** The tool mapping: the server's own tool names, each with the name it is exposed under. */
  tools: Record<string, string>;
  allowHosts?: string[];
  allowInsecureLocal?: boolean;
}

/** One tool a server advertises, as discovery reports it. */
export interface DiscoveredTool {
  name: string;
  description?: string;
  /** The tool's input schema, when the server published one. */
  inputSchema?: unknown;
}

/** One discovery pass: the tools, a stdio server's stderr tail, and any failure. */
export interface ProbeResult {
  tools: DiscoveredTool[];
  log?: string[];
  error?: string;
}

/** One debug call's answer. A call the server rejected is still an answer. */
export interface CallResult {
  tool: string;
  result?: unknown;
  error?: string;
  durationMs: number;
}

/** A running stdio server's newest stderr lines. */
export interface LogResult {
  lines: string[];
}

type Opts = { signal?: AbortSignal };

/** The page's own endpoint, relative to the mount (server/tools.APIPath). */
const PATH = "api/tools";

const serverPath = (name: string, action: string): string =>
  `${PATH}/servers/${encodeURIComponent(name)}/${action}`;

export const toolsApi = {
  /** The catalog and the server list. */
  overview: (o: Opts = {}) => getJSON<Overview>(PATH, undefined, o.signal),

  /** Store one server; the answer is the fresh overview. */
  addServer: (input: ServerInput, o: Opts = {}) =>
    postJSON<{ overview: Overview }>(`${PATH}/servers`, input, o.signal),

  /** Replace one stored server; the answer is the fresh overview. */
  saveServer: (name: string, input: ServerInput, o: Opts = {}) =>
    postJSON<{ overview: Overview }>(`${PATH}/servers/${encodeURIComponent(name)}`, input, o.signal),

  /** The stored server an edit form starts from. */
  serverConfig: (name: string, o: Opts = {}) =>
    getJSON<{ server: ServerInput }>(serverPath(name, "config"), undefined, o.signal),

  /** Drop one server; the answer is the fresh overview. */
  removeServer: (name: string, o: Opts = {}) =>
    postJSON<{ overview: Overview }>(serverPath(name, "remove"), {}, o.signal),

  /** Reconnect a stdio server with its stored configuration. */
  restartServer: (name: string, o: Opts = {}) =>
    postJSON<{ overview: Overview }>(serverPath(name, "restart"), {}, o.signal),

  /** Probe a stored server: initialize it, list its tools, close. */
  testServer: (name: string, o: Opts = {}) =>
    postJSON<ProbeResult>(serverPath(name, "test"), {}, o.signal),

  /** Probe a server that is still being edited. Nothing is saved. */
  discover: (input: ServerInput, o: Opts = {}) =>
    postJSON<ProbeResult>(`${PATH}/discover`, input, o.signal),

  /** Invoke one allowlisted tool on a running server. */
  callTool: (name: string, tool: string, args: unknown, o: Opts = {}) =>
    postJSON<CallResult>(serverPath(name, "call"), { tool, args }, o.signal),

  /** A running stdio server's newest stderr lines. */
  serverLog: (name: string, o: Opts = {}) =>
    getJSON<LogResult>(serverPath(name, "log"), undefined, o.signal),
};
