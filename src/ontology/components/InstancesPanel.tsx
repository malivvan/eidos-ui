import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ExternalLink, Search } from "lucide-react";
import { useSearchParams } from "react-router";
import { Markdown } from "@/components/ai/markdown";
import { MetaChip } from "@/components/chips";
import { Empty } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getJSON, isAbort } from "@/lib/client";
import type { EntityView, GraphHistory, Node, Payload, RecordDetail } from "@/lib/cortex-types";
import { useText } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { filterGroups, findInstance, groupInstances, instanceType } from "@ontology/lib/instances";
import { ONTOLOGY_PAGE_TEXT } from "@ontology/lib/strings";
import { useInstanceDetail, type InstanceDetailData } from "@ontology/lib/useInstanceDetail";

function message(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function RelationGroups({
  title,
  groups,
  labels,
}: {
  title: string;
  groups: EntityView["out"];
  labels: ReadonlyMap<string, string>;
}) {
  if (groups.length === 0) return null;
  return (
    <div>
      <h4 className="text-xs font-medium text-muted-foreground">{title}</h4>
      <ul className="mt-1 space-y-1.5">
        {groups.map((group) => (
          <li key={group.predicate} className="rounded-lg border bg-muted/20 px-2 py-1.5">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-mono text-muted-foreground">{group.predicate}</span>
              <span className="ml-auto font-mono text-[0.66rem] tabular-nums text-muted-foreground">
                {group.edges.length}
              </span>
            </div>
            <ul className="mt-1 flex flex-wrap gap-1">
              {group.edges.slice(0, 6).map((edge) => (
                <li key={edge.edge_id} className="rounded-full border px-1.5 py-0.5 text-[0.66rem]">
                  {edge.other.label || labels.get(edge.other.id) || edge.other.id}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Record({ record }: { record: RecordDetail | null }) {
  const t = useText(ONTOLOGY_PAGE_TEXT);
  if (!record) return <p className="text-xs text-muted-foreground">{t.record}: —</p>;
  if (!record.available) {
    return <p className="text-xs text-muted-foreground">{t.record}: {record.reason ?? "—"}</p>;
  }
  if (!record.found) return <p className="text-xs text-muted-foreground">{t.record}: {t.notFound}</p>;
  const content = record.content ?? record.memory?.content ?? "";
  return (
    <div>
      <h4 className="text-xs font-medium text-muted-foreground">{t.record}</h4>
      {content && (
        <div className="mt-1 rounded-lg border bg-muted/20 p-2">
          <Markdown>{content}</Markdown>
        </div>
      )}
      <dl className="mt-1 grid grid-cols-[7rem_1fr] gap-x-2 gap-y-0.5 text-xs">
        {record.grade && <><dt className="text-muted-foreground">{t.grade}</dt><dd>{record.grade}</dd></>}
        {record.why && <><dt className="text-muted-foreground">{t.why}</dt><dd>{record.why}</dd></>}
        {record.source && <><dt className="text-muted-foreground">{t.source}</dt><dd>{record.source}</dd></>}
        {record.producer && <><dt className="text-muted-foreground">{t.producer}</dt><dd>{record.producer}</dd></>}
        {record.at && <><dt className="text-muted-foreground">{t.at}</dt><dd>{record.at}</dd></>}
        {(record.fields ?? []).map((field) => (
          <div key={field.key} className="contents">
            <dt className="text-muted-foreground">{field.key}</dt>
            <dd className="[overflow-wrap:anywhere]">{field.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function History({ history }: { history: GraphHistory | null }) {
  const t = useText(ONTOLOGY_PAGE_TEXT);
  if (!history) return <p className="text-xs text-muted-foreground">{t.history}: —</p>;
  return (
    <div>
      <h4 className="text-xs font-medium text-muted-foreground">{t.history}</h4>
      <p className="mt-1 text-xs text-muted-foreground">
        {t.historySummary(history.lines.length, history.node_versions?.length ?? 0)}
      </p>
      {history.lines.length > 0 && (
        <ul className="mt-1 flex flex-wrap gap-1">
          {history.lines.slice(0, 8).map((line) => (
            <li key={`${line.direction}:${line.predicate}:${line.subject}`} className="rounded-full border px-1.5 py-0.5 font-mono text-[0.62rem] text-muted-foreground">
              {line.direction === "in" ? "←" : "→"} {line.predicate}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function InstanceDetailView({
  node,
  detail,
  nodes,
  onClear,
}: {
  node: Node;
  detail: InstanceDetailData;
  nodes: readonly Node[];
  onClear: () => void;
}) {
  const t = useText(ONTOLOGY_PAGE_TEXT);
  const labels = useMemo(() => new Map(nodes.map((row) => [row.id, row.label])), [nodes]);
  const out = detail.entity?.out ?? [];
  const inn = detail.entity?.in ?? [];
  const noRelations = out.length === 0 && inn.length === 0;

  return (
    <section className="rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-base font-semibold [overflow-wrap:anywhere]">{node.label || node.id}</h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <MetaChip>{node.type || t.instancesTitle}</MetaChip>
            {node.grade && <MetaChip>{node.grade}</MetaChip>}
            <span className="font-mono [overflow-wrap:anywhere]">{node.id}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Button type="button" variant="outline" size="sm" asChild>
            <a href={`../cortex/?focus=${encodeURIComponent(node.id)}`}>
              <ExternalLink aria-hidden />
              {t.openInCortex}
            </a>
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onClear}>
            {t.clearSelection}
          </Button>
        </div>
      </div>

      {detail.loading && <p className="mt-3 text-sm text-muted-foreground">{t.loading}</p>}
      {!detail.loading && detail.error && (
        <p className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-xs text-destructive">
          {t.detailError}: {detail.error}
        </p>
      )}
      {!detail.loading && !detail.error && (
        <div className="mt-3 space-y-3">
          {noRelations ? (
            <p className="text-xs text-muted-foreground">{t.noRelations}</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <RelationGroups title={t.outgoing} groups={out} labels={labels} />
              <RelationGroups title={t.incoming} groups={inn} labels={labels} />
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Record record={detail.record} />
            <History history={detail.history} />
          </div>
        </div>
      )}
    </section>
  );
}

/**
 * The instance half of the ontology page: the graph's records grouped by type,
 * with a detail panel that reads the existing entity, record and history routes.
 * It replaces the old Cortex /entity page; the deep inspector is one link away.
 */
export function InstancesPanel() {
  const t = useText(ONTOLOGY_PAGE_TEXT);
  const [params, setParams] = useSearchParams();
  const id = params.get("id") ?? "";
  const [payload, setPayload] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const detail = useInstanceDetail(id || null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    getJSON<Payload>("../cortex/api/graph", undefined, controller.signal)
      .then((next) => setPayload(next))
      .catch((err: unknown) => {
        if (isAbort(err)) return;
        setError(message(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);

  const groups = useMemo(() => groupInstances(payload?.nodes ?? []), [payload]);
  const filtered = useMemo(() => filterGroups(groups, query), [groups, query]);
  const selected = id ? findInstance(payload?.nodes ?? [], id) : undefined;
  const activeType = selected ? instanceType(selected) : type || filtered[0]?.type || "";
  const instances = filtered.find((group) => group.type === activeType)?.nodes ?? [];

  const selectType = (next: string) => {
    setType(next);
    setParams((current) => {
      const q = new URLSearchParams(current);
      q.set("tab", "instances");
      q.delete("id");
      return q;
    });
  };
  const selectInstance = (next: string) =>
    setParams((current) => {
      const q = new URLSearchParams(current);
      q.set("tab", "instances");
      q.set("id", next);
      return q;
    });
  const clear = () =>
    setParams((current) => {
      const q = new URLSearchParams(current);
      q.delete("id");
      return q;
    });

  let body;
  if (loading && !payload) {
    body = <Empty title={t.loading} />;
  } else if (error) {
    body = (
      <Empty title={t.error}>
        {error}{" "}
        <button type="button" className="text-primary underline underline-offset-4" onClick={() => setAttempt((n) => n + 1)}>
          {t.retry}
        </button>
      </Empty>
    );
  } else if (!payload || payload.nodes.length === 0) {
    body = <Empty title={t.empty} />;
  } else if (filtered.length === 0) {
    body = <Empty title={t.noMatch} />;
  } else {
    body = (
      <div className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="rounded-xl border bg-card p-2">
          <p className="px-2 py-1 text-xs font-medium text-muted-foreground">{t.types}</p>
          <div role="group" aria-label={t.types} className="flex flex-wrap gap-1 lg:flex-col">
            {filtered.map((group) => (
              <button
                key={group.type}
                type="button"
                aria-pressed={group.type === activeType}
                onClick={() => selectType(group.type)}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50",
                  group.type === activeType
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                <span className="min-w-0 truncate">{group.type}</span>
                <span className="font-mono text-[0.66rem] tabular-nums">{group.count}</span>
              </button>
            ))}
          </div>
        </aside>

        <div className="min-w-0 space-y-3">
          <label className="relative block">
            <span className="sr-only">{t.searchPlaceholder}</span>
            <Search aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.searchPlaceholder} className="pl-8" />
          </label>

          <section className="rounded-xl border bg-card">
            <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
              <h3 className="min-w-0 truncate text-sm font-semibold">{activeType}</h3>
              <span className="font-mono text-[0.66rem] tabular-nums text-muted-foreground">
                {t.instanceCount(instances.length)}
              </span>
            </div>
            {instances.length === 0 ? (
              <div className="p-3"><Empty title={t.noMatch} /></div>
            ) : (
              <ul aria-label={t.instancesTitle} className="max-h-[24rem] divide-y overflow-auto">
                {instances.slice(0, 200).map((node) => (
                  <li key={node.id}>
                    <button
                      type="button"
                      aria-pressed={node.id === id}
                      onClick={() => selectInstance(node.id)}
                      className={cn(
                        "flex w-full items-center gap-2 px-3 py-2 text-left text-sm outline-none transition-colors hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring/50",
                        node.id === id && "bg-accent/60",
                      )}
                    >
                      <ArrowRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 flex-1 truncate">{node.label || node.id}</span>
                      {node.grade && <MetaChip>{node.grade}</MetaChip>}
                      <span className="max-w-[40%] truncate font-mono text-[0.64rem] text-muted-foreground">{node.id}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {instances.length > 200 && (
              <p className="border-t px-3 py-1.5 text-xs text-muted-foreground">+{instances.length - 200}</p>
            )}
          </section>

          {id ? (
            selected ? (
              <InstanceDetailView node={selected} detail={detail} nodes={payload.nodes} onClear={clear} />
            ) : (
              <Empty title={t.notFound}>{id}</Empty>
            )
          ) : (
            <p className="rounded-xl border border-dashed px-3 py-4 text-sm text-muted-foreground">{t.selectInstance}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="max-w-prose text-sm text-muted-foreground">{t.instancesDescription}</p>
      {body}
    </div>
  );
}
