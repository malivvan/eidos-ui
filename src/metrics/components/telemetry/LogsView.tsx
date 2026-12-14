import { useEffect, useState, type FormEvent } from "react";
import { Empty } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { TelemetryFilter, TelemetryLogQuery, TelemetryLogsPage } from "@metrics/api/telemetry";
import type { TelemetryText } from "@metrics/lib/telemetryStrings";
import { cn } from "@/lib/utils";

const ALL_LEVELS = "__all__";

function formatTime(ms: number, lang: string): string {
  return new Intl.DateTimeFormat(lang === "zh" ? "zh-CN" : "en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(ms));
}

function attrText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function LogsView({
  page,
  loading,
  error,
  reload,
  filter,
  onFilter,
  query,
  onQuery,
  t,
  lang,
}: {
  page: TelemetryLogsPage | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
  filter: TelemetryFilter;
  onFilter: (next: TelemetryFilter) => void;
  query: TelemetryLogQuery;
  onQuery: (next: TelemetryLogQuery) => void;
  t: TelemetryText;
  lang: string;
}) {
  const [source, setSource] = useState(query.source ?? "");
  const [search, setSearch] = useState(query.q ?? "");
  useEffect(() => setSource(query.source ?? ""), [query.source]);
  useEffect(() => setSearch(query.q ?? ""), [query.q]);

  const applySearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onQuery({ ...query, source: source.trim(), q: search.trim() });
  };

  if (error && !page) {
    return (
      <Empty title={t.readFailed}>
        <span className="[overflow-wrap:anywhere]">{error}</span>{" "}
        <button type="button" className="text-primary underline underline-offset-4" onClick={reload}>
          {t.retry}
        </button>
      </Empty>
    );
  }
  if (!page) {
    return (
      <div aria-busy aria-label={t.loading} className="space-y-2">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-9 rounded-lg" />
        ))}
      </div>
    );
  }
  if (!page.available) return <Empty title={t.unavailable}>{page.reason}</Empty>;

  return (
    <div className="space-y-3">
      <p className="max-w-prose text-xs text-muted-foreground">{t.logsDescription}</p>
      <form className="flex flex-wrap items-end gap-2 rounded-xl border bg-card p-3" onSubmit={applySearch}>
        <label className="min-w-32 text-xs font-medium text-muted-foreground">
          {t.level}
          <Select value={query.level || ALL_LEVELS} onValueChange={(value) => onQuery({ ...query, level: value === ALL_LEVELS ? "" : value })}>
            <SelectTrigger className="mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_LEVELS}>{t.allLevels}</SelectItem>
              <SelectItem value="debug">{t.levelNames.debug}</SelectItem>
              <SelectItem value="info">{t.levelNames.info}</SelectItem>
              <SelectItem value="warn">{t.levelNames.warn}</SelectItem>
              <SelectItem value="error">{t.levelNames.error}</SelectItem>
            </SelectContent>
          </Select>
        </label>
        <label className="min-w-36 flex-1 text-xs font-medium text-muted-foreground">
          {t.source}
          <Input value={source} onChange={(event) => setSource(event.target.value)} placeholder={t.sourcePlaceholder} className="mt-1" />
        </label>
        <label className="min-w-44 flex-1 text-xs font-medium text-muted-foreground">
          {t.search}
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t.searchPlaceholder} className="mt-1" />
        </label>
        <Button type="submit" size="sm" variant="outline">
          {t.applyFilter}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={reload}>
          {t.refresh}
        </Button>
      </form>

      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span>{t.total(String(page.total))}</span>
        {page.truncated && <span>{t.truncated}</span>}
      </div>

      {page.entries.length === 0 ? (
        <Empty title={t.noLogs}>{t.noLogsHint}</Empty>
      ) : (
        <ul className={cn("space-y-1.5", loading && "opacity-70 transition-opacity")}>
          {page.entries.map((entry) => (
            <li key={entry.id} className="rounded-lg border bg-card px-3 py-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="shrink-0 tabular-nums text-muted-foreground">{formatTime(entry.atMs, lang)}</span>
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 font-mono text-[0.68rem] uppercase",
                    entry.level === "error"
                      ? "bg-destructive/15 text-destructive"
                      : entry.level === "warn"
                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        : "bg-muted text-muted-foreground",
                  )}
                >
                  {t.levelNames[entry.level] ?? entry.level}
                </span>
                {entry.source && <span className="font-mono text-muted-foreground">{entry.source}</span>}
                {entry.traceId && (
                  <button
                    type="button"
                    className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.68rem] hover:bg-accent"
                    title={`${t.traceId}: ${entry.traceId}`}
                    onClick={() => onFilter({ traceId: entry.traceId, requestId: entry.requestId })}
                  >
                    trace {entry.traceId.slice(0, 12)}
                  </button>
                )}
                {entry.requestId && (
                  <button
                    type="button"
                    className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.68rem] text-muted-foreground hover:bg-accent"
                    title={`${t.requestId}: ${entry.requestId}`}
                    onClick={() => onFilter({ requestId: entry.requestId, traceId: entry.traceId })}
                  >
                    req {entry.requestId.slice(0, 12)}
                  </button>
                )}
              </div>
              <p className="mt-1 break-words whitespace-pre-wrap">{entry.message}</p>
              {entry.attrs && Object.keys(entry.attrs).length > 0 && (
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[0.68rem] text-muted-foreground">
                  {Object.entries(entry.attrs).map(([key, value]) => (
                    <span key={key} title={attrText(value)}>
                      {key}={attrText(value)}
                    </span>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {filter.requestId || filter.traceId ? <p className="text-xs text-muted-foreground">{t.filteredBy}</p> : null}
    </div>
  );
}
