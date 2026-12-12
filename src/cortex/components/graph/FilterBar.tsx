import { Boxes, Database, Gavel, Lightbulb, Link2, Unlink, Users, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GRAPH_GROUPS, hiddenNodeCount, type GraphGroup } from "@cortex/lib/graph/model";
import { GRAPH_TEXT, type GraphText } from "@cortex/lib/graphStrings";
import { useText } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useMerged } from "./hooks";
import { useGraphUI } from "./state";

const GROUP_ICON: Record<GraphGroup, LucideIcon> = {
  memory: Database,
  decision: Gavel,
  hypothesis: Lightbulb,
  entity: Boxes,
  person: Users,
};

function groupLabels(t: GraphText): Record<GraphGroup, string> {
  return {
    memory: t.memoryNodes,
    decision: t.decisionNodes,
    hypothesis: t.hypothesisNodes,
    entity: t.entityNodes,
    person: t.personNodes,
  };
}

/**
 * The graph's filter chalk: the linked-only master switch and one chip per
 * semantic group, with the count of what the filters are keeping off the
 * canvas and a one-click "show all". Filtering is display-level only; the store
 * keeps every node and edge.
 *
 * Linked-only is on by default and never hides a person node. The other five
 * groups are the page's coarse reading of the store's raw node types (see
 * lib/graph/model.groupOf).
 */
export function FilterBar() {
  const t = useText(GRAPH_TEXT);
  const g = useMerged();
  const filters = useGraphUI((s) => s.filters);
  const setLinkedOnly = useGraphUI((s) => s.setLinkedOnly);
  const toggleGroup = useGraphUI((s) => s.toggleGroup);
  const showAll = useGraphUI((s) => s.showAll);
  const hidden = hiddenNodeCount(filters, g.nodes, g.adj.degree);
  const labels = groupLabels(t);

  return (
    <div
      role="toolbar"
      aria-label={t.filters}
      className="pointer-events-auto flex max-w-full flex-wrap items-center gap-1 rounded-xl border bg-card/92 p-1 shadow-sm backdrop-blur-md"
    >
      <Button
        type="button"
        size="xs"
        variant={filters.linkedOnly ? "secondary" : "ghost"}
        aria-pressed={filters.linkedOnly}
        title={t.linkedOnlyHint}
        onClick={() => setLinkedOnly(!filters.linkedOnly)}
        className="gap-1"
      >
        {filters.linkedOnly ? <Link2 aria-hidden /> : <Unlink aria-hidden />}
        {t.linkedOnly}
      </Button>
      <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />
      {GRAPH_GROUPS.map((group) => {
        const on = !filters.hiddenGroups.has(group);
        const Icon = GROUP_ICON[group];
        return (
          <Button
            key={group}
            type="button"
            size="xs"
            variant={on ? "secondary" : "ghost"}
            aria-pressed={on}
            onClick={() => toggleGroup(group)}
            className={cn("gap-1", !on && "text-muted-foreground/60 line-through")}
          >
            <Icon aria-hidden />
            {labels[group]}
          </Button>
        );
      })}
      {hidden > 0 && (
        <>
          <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />
          <span className="px-1 text-[11px] tabular-nums text-muted-foreground">{t.hiddenNodes(hidden)}</span>
          <Button type="button" size="xs" variant="ghost" onClick={showAll}>
            {t.showAll}
          </Button>
        </>
      )}
    </div>
  );
}
