// The metrics page: brain activity, the persisted runtime telemetry and its
// structured logs, and a builder over aggregate_metadata. Which view, which
// range, the correlation filter and the whole of a builder question live in the
// address where practical, so what is on screen is a link.

import { useCallback, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { useSearchParams } from "react-router";
import { Empty, Page, PageHeader } from "@/components/page";
import { Explore } from "@metrics/components/analysis/Explore";
import { Overview, OverviewSkeleton, RangeControl } from "@metrics/components/analysis/Overview";
import { FilterBar, filterSummary } from "@metrics/components/telemetry/FilterBar";
import { LogsView } from "@metrics/components/telemetry/LogsView";
import { TelemetryView } from "@metrics/components/telemetry/TelemetryView";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { TelemetryFilter, TelemetryLogQuery } from "@metrics/api/telemetry";
import { readState, writeState, type AnalysisState, type AnalysisView } from "@metrics/lib/analysis";
import { ANALYSIS_TEXT } from "@metrics/lib/analysisStrings";
import { TELEMETRY_TEXT } from "@metrics/lib/telemetryStrings";
import { useAnswer, useFields, useOverview } from "@metrics/lib/useAnalysis";
import { useTelemetryLogs, useTelemetryOverview } from "@metrics/lib/useTelemetry";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function MetricsPage() {
  const lang = useLang();
  const t = ANALYSIS_TEXT[lang];
  const tt = TELEMETRY_TEXT[lang];
  const [params, setParams] = useSearchParams();
  const state = useMemo(() => readState(params), [params]);
  const [filter, setFilter] = useState<TelemetryFilter>(() => ({
    requestId: params.get("request_id") ?? "",
    traceId: params.get("trace_id") ?? "",
  }));
  const [logQuery, setLogQuery] = useState<TelemetryLogQuery>({ level: "", source: "", q: "" });

  const update = useCallback(
    (patch: Partial<AnalysisState>) => setParams((current) => writeState({ ...readState(current), ...patch }, current), { replace: true }),
    [setParams],
  );
  const setQuery = useCallback(
    (patch: Partial<AnalysisState["query"]>) =>
      setParams(
        (current) => {
          const now = readState(current);
          return writeState({ ...now, query: { ...now.query, ...patch } }, current);
        },
        { replace: true },
      ),
    [setParams],
  );

  // The analysis overview is read on both analysis tabs; it also tells whether
  // the builder can be used. Runtime and Logs read the persisted telemetry.
  const overview = useOverview(state.range, true);
  const telemetry = useTelemetryOverview(state.range, filter, state.view === "telemetry");
  const logs = useTelemetryLogs(state.range, filter, logQuery, state.view === "logs");

  const exploring = state.view === "explore";
  const usable = overview.data?.explore ?? false;
  const fields = useFields(state.query.collection, exploring && usable);
  const answer = useAnswer(state.query, exploring && usable);

  const o = overview.data;
  const activeLoading =
    state.view === "telemetry" ? telemetry.loading : state.view === "logs" ? logs.loading : exploring ? answer.loading : overview.loading;
  const activeReload =
    state.view === "telemetry" ? telemetry.reload : state.view === "logs" ? logs.reload : exploring ? answer.reload : overview.reload;

  const analysisProblem = !o ? (
    overview.error ? (
      <Empty title={t.readFailed}>
        <span className="[overflow-wrap:anywhere]">{overview.error}</span>{" "}
        <button type="button" className="text-primary underline underline-offset-4" onClick={overview.reload}>
          {t.retry}
        </button>
      </Empty>
    ) : (
      <OverviewSkeleton label={t.loading} />
    )
  ) : !o.available ? (
    <Empty title={t.unavailableTitle}>{o.reason}</Empty>
  ) : null;

  const note = filterSummary(filter, tt);

  return (
    <Page className="max-w-7xl">
      <PageHeader
        title={t.title}
        description={t.description}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <a href="../metrics" target="_blank" rel="noreferrer">{t.prometheus}</a>
            </Button>
            <Button variant="outline" size="sm" onClick={activeReload} disabled={activeLoading}>
              <RefreshCw aria-hidden className={cn(activeLoading && "animate-spin")} />
              {t.refresh}
            </Button>
          </div>
        }
      />
      <Tabs
        value={state.view}
        onValueChange={(v) => {
          const view: AnalysisView = v === "explore" || v === "telemetry" || v === "logs" ? v : "overview";
          update({ view });
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="overview">{t.overview}</TabsTrigger>
            <TabsTrigger value="telemetry">{tt.runtime}</TabsTrigger>
            <TabsTrigger value="logs">{tt.logs}</TabsTrigger>
            <TabsTrigger value="explore">{t.explore}</TabsTrigger>
          </TabsList>
          {!exploring && <RangeControl value={state.range} onChange={(range) => update({ range })} t={t} />}
        </div>

        <TabsContent value="overview" className="mt-3 space-y-3">
          {analysisProblem ?? (
            <div className={cn("transition-opacity", overview.loading && o?.days !== state.range && "opacity-60")}>
              {o && <Overview overview={o} t={t} lang={lang} />}
            </div>
          )}
        </TabsContent>

        <TabsContent value="telemetry" className="mt-3 space-y-3">
          <FilterBar filter={filter} onChange={setFilter} t={tt} />
          {note && <p className="text-xs text-muted-foreground">{note}</p>}
          <TelemetryView
            overview={telemetry.data}
            loading={telemetry.loading}
            error={telemetry.error}
            reload={telemetry.reload}
            onFilter={setFilter}
            onOpenLogs={() => update({ view: "logs" })}
            t={tt}
            lang={lang}
          />
        </TabsContent>

        <TabsContent value="logs" className="mt-3 space-y-3">
          <FilterBar filter={filter} onChange={setFilter} t={tt} />
          {note && <p className="text-xs text-muted-foreground">{note}</p>}
          <LogsView
            page={logs.data}
            loading={logs.loading}
            error={logs.error}
            reload={logs.reload}
            filter={filter}
            onFilter={setFilter}
            query={logQuery}
            onQuery={setLogQuery}
            t={tt}
            lang={lang}
          />
        </TabsContent>

        <TabsContent value="explore" className="mt-4">
          {analysisProblem ?? (
            o && (
              <Explore q={state.query} set={setQuery} fields={fields} result={answer} usable={usable} t={t} lang={lang} />
            )
          )}
        </TabsContent>
      </Tabs>
    </Page>
  );
}
