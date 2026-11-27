// The tools page's API: the overview, and the three actions behind it. All of
// them are the tools server's own (server/tools), asked for relative to the
// page's base — the page is mounted at /tools/ and resolves every URL against
// it.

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
  allowedTools?: string[];
  discoveredTools?: string[];
  error?: string;
  /** The running manager has not picked the stored configuration up yet. */
  restartRequired: boolean;
}

/** Everything the page draws. */
export interface Overview {
  builtin: BuiltinTool[];
  servers: ServerInfo[];
  /** The stored server list could not be decoded; builtin still answers. */
  mcpError?: string;
}

/** The Add form's payload, one field per mcp.Server field. */
export interface AddServerInput {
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
  tools: string[];
  allowHosts?: string[];
  allowInsecureLocal?: boolean;
}

/** One server's runtime state, as a probe reports it. */
export interface ServerStatus {
  name: string;
  state: string;
  transport?: string;
  target?: string;
  enabled: boolean;
  required?: boolean;
  allowedTools?: string[];
  discoveredTools?: string[];
  error?: string;
}

/** A probe's answer. A failed handshake is reported here, not as a failed request. */
export interface TestResult {
  servers: ServerStatus[];
  error?: string;
  closeError?: string;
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
  addServer: (input: AddServerInput, o: Opts = {}) =>
    postJSON<{ overview: Overview }>(`${PATH}/servers`, input, o.signal),

  /** Drop one server; the answer is the fresh overview. */
  removeServer: (name: string, o: Opts = {}) =>
    postJSON<{ overview: Overview }>(serverPath(name, "remove"), {}, o.signal),

  /** Initialize one server, list its tools, close. Nothing is saved. */
  testServer: (name: string, o: Opts = {}) =>
    postJSON<TestResult>(serverPath(name, "test"), {}, o.signal),
};
