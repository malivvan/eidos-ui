// Grouping the builtin tools so the catalog can be read by purpose instead of
// as one flat alphabetical list. Names are the host's tool names; any tool
// added later lands in "other" until it is given a home here.

export type BuiltinGroupKey =
  | "memory"
  | "state"
  | "continuity"
  | "sharing"
  | "workspace"
  | "shell"
  | "code"
  | "agents"
  | "other";

export const BUILTIN_GROUP_ORDER: readonly BuiltinGroupKey[] = [
  "memory",
  "state",
  "continuity",
  "sharing",
  "workspace",
  "shell",
  "code",
  "agents",
  "other",
];

const BY_NAME: Record<string, BuiltinGroupKey> = {
  remember: "memory",
  recall: "memory",
  knowledge_search: "memory",
  graph_neighbors: "memory",
  decision_precedents: "memory",
  decide: "state",
  evidence: "state",
  record_failure: "state",
  feel: "state",
  checkpoint: "continuity",
  schedule: "continuity",
  propose_resolution: "continuity",
  check_shareable: "sharing",
  record_consent: "sharing",
  propose_relationship: "sharing",
  read_file: "workspace",
  write_file: "workspace",
  edit_file: "workspace",
  multi_edit: "workspace",
  move_file: "workspace",
  delete_range: "workspace",
  delete_symbol: "workspace",
  ls: "workspace",
  glob: "workspace",
  grep: "workspace",
  bash: "shell",
  web_search: "shell",
  web_fetch: "shell",
  code_index: "code",
  run_skill: "agents",
  read_skill: "agents",
  plan: "agents",
  spawn_subagent: "agents",
  subagent_status: "agents",
};

/** The category a builtin tool belongs to; unknown names stay visible under other. */
export function builtinGroupOf(name: string): BuiltinGroupKey {
  const key = name.trim().toLowerCase();
  const known = BY_NAME[key];
  if (known) return known;
  if (key.startsWith("lsp_")) return "code";
  return "other";
}

export interface BuiltinToolLike {
  name: string;
  description: string;
}

export interface BuiltinGroup<T extends BuiltinToolLike = BuiltinToolLike> {
  key: BuiltinGroupKey;
  tools: T[];
}

/** Matches a tool by name or description, case-insensitively. */
export function filterBuiltins<T extends BuiltinToolLike>(tools: readonly T[], query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...tools];
  return tools.filter((tool) => `${tool.name} ${tool.description}`.toLowerCase().includes(q));
}

/** Pair each non-empty group with its tools, in the catalog's stable group order. */
export function groupBuiltins<T extends BuiltinToolLike>(tools: readonly T[]): BuiltinGroup<T>[] {
  const buckets = new Map<BuiltinGroupKey, T[]>();
  for (const tool of tools) {
    const key = builtinGroupOf(tool.name);
    const list = buckets.get(key);
    if (list) list.push(tool);
    else buckets.set(key, [tool]);
  }
  return BUILTIN_GROUP_ORDER.flatMap((key) => {
    const list = buckets.get(key);
    return list && list.length > 0
      ? [{ key, tools: [...list].sort((a, b) => a.name.localeCompare(b.name)) }]
      : [];
  });
}
