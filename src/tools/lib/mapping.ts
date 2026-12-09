// The tool mapping: what a server calls its tools, and what the model calls the
// same tools. The editor keeps it as ordered rows (an input per row), while the
// configuration stores it as an object, so both directions live here.
//
// Two rules make an editor usable:
//
//   - an empty exposed name means "unchanged" in the configuration, but the
//     editor shows the effective name, so the operator sees what the model will
//     actually call; and
//   - discovery rewrites the rows from what the server advertises: a mapping for
//     a tool that no longer exists is dropped, a tool that appeared is added, and
//     an unfilled name is filled in with the remote one.

import type { ServerInput } from "@tools/api";

/** One mapping row: the server's own tool name and the name it is exposed under. */
export type ToolRow = { remote: string; exposed: string };

/** rowsFromTools turns a stored mapping into editor rows, in a stable order. */
export function rowsFromTools(tools: Record<string, string> | undefined): ToolRow[] {
  return Object.entries(tools ?? {})
    .map(([remote, exposed]) => ({ remote: remote.trim(), exposed: (exposed ?? "").trim() || remote.trim() }))
    .filter((row) => row.remote !== "")
    .sort((a, b) => a.remote.localeCompare(b.remote));
}

/** toolsFromRows turns editor rows back into the stored map. */
export function toolsFromRows(rows: readonly ToolRow[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const row of rows) {
    const remote = row.remote.trim();
    if (remote === "") continue;
    // An exposed name equal to the remote name is written as an explicit value:
    // the stored form reads the same either way, and the operator typed it.
    out[remote] = row.exposed.trim();
  }
  return out;
}

/**
 * applyDiscovery reconciles the editor's rows with the tools a server actually
 * advertises: rows for tools that disappeared are dropped, tools that appeared
 * are added, and every unfilled exposed name becomes its remote name.
 */
export function applyDiscovery(rows: readonly ToolRow[], discovered: readonly string[]): ToolRow[] {
  const names = new Set(discovered.map((name) => name.trim()).filter(Boolean));
  const kept = new Map<string, string>();
  for (const row of rows) {
    const remote = row.remote.trim();
    if (!names.has(remote)) continue;
    kept.set(remote, row.exposed.trim() || remote);
  }
  for (const remote of names) {
    if (!kept.has(remote)) kept.set(remote, remote);
  }
  return [...kept.entries()]
    .map(([remote, exposed]) => ({ remote, exposed }))
    .sort((a, b) => a.remote.localeCompare(b.remote));
}

/**
 * skeletonArgs renders a starting argument object from a tool's input schema, so
 * a debug call starts from the tool's own shape instead of an empty brace: one
 * empty value per property, typed by the schema.
 */
export function skeletonArgs(schema: unknown): string {
  const properties = propertyMap(schema);
  if (!properties) return "{}";
  const out: Record<string, unknown> = {};
  for (const [name, spec] of Object.entries(properties)) {
    out[name] = placeholderFor(spec);
  }
  return JSON.stringify(out, null, 2);
}

function propertyMap(schema: unknown): Record<string, unknown> | undefined {
  if (!schema || typeof schema !== "object") return undefined;
  const properties = (schema as { properties?: unknown }).properties;
  if (!properties || typeof properties !== "object" || Array.isArray(properties)) return undefined;
  return properties as Record<string, unknown>;
}

function placeholderFor(spec: unknown): unknown {
  if (!spec || typeof spec !== "object") return "";
  const typed = spec as { type?: unknown; default?: unknown; properties?: unknown; items?: unknown; anyOf?: unknown };
  if (typed.default !== undefined) return typed.default;
  if (Array.isArray(typed.anyOf) && typed.anyOf.length > 0) return placeholderFor(typed.anyOf[0]);
  switch (typed.type) {
    case "number":
    case "integer":
      return 0;
    case "boolean":
      return false;
    case "array":
      return [];
    case "object": {
      const nested = propertyMap(typed);
      if (!nested) return {};
      const out: Record<string, unknown> = {};
      for (const [name, inner] of Object.entries(nested)) out[name] = placeholderFor(inner);
      return out;
    }
    default:
      return "";
  }
}

/**
 * normalizedServerInput fills in every optional field with the value the form
 * would submit for it.
 *
 * The host omits an empty field (`omitempty`), so a server read back from
 * `/config` and the same server built from the form are structurally different
 * unless both sides are normalized first — which is exactly the comparison the
 * save warning makes.
 */
export function normalizedServerInput(input: ServerInput): ServerInput {
  return {
    name: (input.name ?? "").trim(),
    description: (input.description ?? "").trim(),
    enabled: input.enabled,
    required: input.required ?? false,
    transport: (input.transport || "streamable").trim(),
    url: (input.url ?? "").trim(),
    command: (input.command ?? "").trim(),
    args: [...(input.args ?? [])],
    headers: { ...(input.headers ?? {}) },
    timeout: (input.timeout ?? "").trim(),
    tools: { ...(input.tools ?? {}) },
    allowHosts: [...(input.allowHosts ?? [])],
    allowInsecureLocal: input.allowInsecureLocal ?? false,
  };
}

/**
 * sameServer reports whether two form inputs describe the same server. Both are
 * normalized first (a stored server omits its empty fields), and the result is
 * canonical — object keys sorted — because the maps a form builds carry whatever
 * order their rows had.
 */
export function sameServer(a: ServerInput, b: ServerInput): boolean {
  return canonical(normalizedServerInput(a)) === canonical(normalizedServerInput(b));
}

/**
 * needsStdioWarning reports whether saving an edit would leave a child process
 * on the old configuration: the server was, or becomes, a stdio server, and the
 * form says something different from what is stored.
 */
export function needsStdioWarning(stored: ServerInput, next: ServerInput): boolean {
  if (sameServer(stored, next)) return false;
  return (stored.transport || "streamable") === "stdio" || next.transport === "stdio";
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([left], [right]) => left.localeCompare(right));
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`).join(",")}}`;
  }
  return JSON.stringify(value ?? null);
}

/** The editor's own starting point for a new server. */
export function blankServer(): ServerInput {
  return {
    name: "",
    description: "",
    enabled: true,
    required: false,
    transport: "streamable",
    url: "",
    command: "",
    args: [],
    timeout: "",
    tools: {},
    allowHosts: [],
    allowInsecureLocal: false,
    headers: {},
  };
}
