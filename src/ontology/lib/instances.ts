import type { Node } from "@/lib/cortex-types";

export const UNTYPED_INSTANCE = "(untyped)";

export interface InstanceGroup {
  type: string;
  count: number;
  nodes: Node[];
}

export function instanceType(node: Pick<Node, "type">): string {
  return node.type.trim() || UNTYPED_INSTANCE;
}

/** Every node, grouped by its type; biggest group first, then by type name. */
export function groupInstances(nodes: readonly Node[]): InstanceGroup[] {
  const map = new Map<string, Node[]>();
  for (const node of nodes) {
    const type = instanceType(node);
    const list = map.get(type);
    if (list) list.push(node);
    else map.set(type, [node]);
  }
  return [...map.entries()]
    .map(([type, rows]) => ({ type, count: rows.length, nodes: rows }))
    .sort((a, b) => b.count - a.count || a.type.localeCompare(b.type));
}

/** The groups a search keeps; a type matches by its name, a node by label or id. */
export function filterGroups(groups: readonly InstanceGroup[], query: string): InstanceGroup[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...groups];
  const out: InstanceGroup[] = [];
  for (const group of groups) {
    const typeMatch = group.type.toLowerCase().includes(q);
    const nodes = typeMatch
      ? group.nodes
      : group.nodes.filter(
          (node) => node.label.toLowerCase().includes(q) || node.id.toLowerCase().includes(q),
        );
    if (nodes.length > 0) out.push({ type: group.type, count: nodes.length, nodes });
  }
  return out;
}

export function findInstance(nodes: readonly Node[], id: string): Node | undefined {
  return nodes.find((node) => node.id === id);
}
