import { useMemo, useState } from "react";
import { Check, ChevronDown, Copy } from "lucide-react";
import { OperationForm } from "@/components/manage/OperationForm";
import { Empty } from "@/components/page";
import { Button } from "@/components/ui/button";
import { formatTimestamp, shortId } from "@/lib/classification";
import { useLang, useText } from "@/lib/i18n";
import {
  curationGroupForHostGroup,
  MEMORY_CURATION_GROUPS,
  memoryCurationOperations,
  type MemoryCurationGroup,
  type MemoryRecord,
} from "@/lib/memory";
import { cn } from "@/lib/utils";
import { MEMORY_TEXT, memoryTypeName, type MemoryText } from "@memory/lib/strings";
import type { MemoryData } from "@memory/lib/useMemoryData";

function CopyId({ id, t }: { id: string; t: MemoryText }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label={done ? t.copied : t.copyId}
      onClick={() => {
        navigator.clipboard?.writeText(id).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        }, () => undefined);
      }}
    >
      {done ? <Check aria-hidden /> : <Copy aria-hidden />}
    </Button>
  );
}

function PendingList({ rows, t, lang }: { rows: MemoryRecord[]; t: MemoryText; lang: "en" | "zh" }) {
  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">{t.curationNoPending}</p>;
  }
  const shown = rows.slice(0, 12);
  return (
    <div>
      <h4 className="text-xs font-medium text-muted-foreground">{t.curationPendingTitle}</h4>
      <p className="mt-0.5 text-xs text-muted-foreground">{t.curationPendingDescription}</p>
      <ul aria-label={t.curationPendingTitle} className="mt-2 space-y-1.5">
        {shown.map((row) => (
          <li key={row.id} className="rounded-lg border bg-muted/20 px-2 py-1.5">
            <div className="flex items-center gap-2 text-[0.66rem] text-muted-foreground">
              <span className="font-mono">#{shortId(row.id)}</span>
              <span>{memoryTypeName(t, row.type)}</span>
              <time dateTime={row.timestamp || undefined} className="ml-auto tabular-nums">
                {formatTimestamp(lang, row.timestamp) || "—"}
              </time>
              <CopyId id={row.id} t={t} />
            </div>
            <p className="line-clamp-2 text-sm [overflow-wrap:anywhere]">{row.content || "—"}</p>
          </li>
        ))}
      </ul>
      {rows.length > shown.length && (
        <p className="mt-1 text-xs text-muted-foreground">+{rows.length - shown.length}</p>
      )}
    </div>
  );
}

function CurationGroup({
  group,
  operations,
  data,
  initialOpen,
}: {
  group: MemoryCurationGroup;
  operations: MemoryData["operations"];
  data: MemoryData;
  initialOpen: boolean;
}) {
  const t = useText(MEMORY_TEXT);
  const lang = useLang();
  const [open, setOpen] = useState(initialOpen);
  const meta = t.curationGroups[group];
  const pending = group === "review" ? data.pending : [];
  const count = operations.length + pending.length;

  return (
    <section className="rounded-xl border bg-card">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`memory-curation-${group}`}
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-start gap-2 p-3 text-left outline-none transition-colors hover:bg-muted/20 focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <ChevronDown aria-hidden className={cn("mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform", !open && "-rotate-90")} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{meta.title}</span>
          <span className="mt-0.5 block text-xs text-muted-foreground">{meta.description}</span>
        </span>
        <span className="font-mono text-[0.66rem] tabular-nums text-muted-foreground">{count}</span>
      </button>
      {open && (
        <div id={`memory-curation-${group}`} className="space-y-3 border-t p-3">
          {group === "review" && (
            <>
              <PendingList rows={pending} t={t} lang={lang} />
              {data.errors.pending && <p className="text-xs text-destructive">{data.errors.pending}</p>}
              <p className="text-xs text-muted-foreground">{t.curationPromoteNote}</p>
            </>
          )}
          {group === "conflicts" && <p className="text-xs text-muted-foreground">{t.curationConflictsNote}</p>}
          {operations.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.curationNoOperations}</p>
          ) : (
            operations.map((operation) => (
              <OperationForm key={operation.id} operation={operation} runner={data.runner} t={t} />
            ))
          )}
        </div>
      )}
    </section>
  );
}

/**
 * The curation tab. The memory, episode, knowledge, conflict, behavior and
 * companion-state operations that left Settings are grouped by what a person is
 * trying to do, not by the wire call, and every one still renders the host's own
 * fields and confirmation through the shared operation form.
 */
export function CurationPanel({ data, group }: { data: MemoryData; group: string }) {
  const t = useText(MEMORY_TEXT);
  const groups = useMemo(() => memoryCurationOperations(data.operations), [data.operations]);
  const initial = group ? curationGroupForHostGroup(group) : null;
  const total = MEMORY_CURATION_GROUPS.reduce((sum, key) => sum + groups[key].length, 0);
  const shown = MEMORY_CURATION_GROUPS.filter((key) => {
    const pending = key === "review" ? data.pending.length : 0;
    return groups[key].length > 0 || pending > 0;
  });

  if (data.loading && !data.schema) return <Empty title={t.loading} />;
  if (data.errors.schema && total === 0 && data.pending.length === 0) {
    return <Empty title={t.loadError}>{data.errors.schema}</Empty>;
  }
  if (shown.length === 0) return <Empty title={t.curationUnavailable} />;

  return (
    <section>
      <header className="mb-3">
        <h2 className="text-sm font-semibold">{t.curationTitle}</h2>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.curationDescription}</p>
        {data.errors.schema && <p className="mt-1 text-xs text-destructive">{data.errors.schema}</p>}
        {initial && !shown.includes(initial) && (
          <p className="mt-1 text-xs text-muted-foreground">{t.curationNoOperations}</p>
        )}
      </header>
      <div className="space-y-2">
        {shown.map((key) => (
          <CurationGroup
            key={key}
            group={key}
            operations={groups[key]}
            data={data}
            initialOpen={initial === key}
          />
        ))}
      </div>
    </section>
  );
}
