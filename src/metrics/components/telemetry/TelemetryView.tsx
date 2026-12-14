import { useMemo, type ReactNode } from "react";
import { Empty } from "@/components/page";
import { Skeleton } from "@/components/ui/skeleton";
import type { BucketUnit } from "@metrics/api/analysis";
import type { TelemetryFilter, TelemetryOverview, TelemetrySeries } from "@metrics/api/telemetry";
import {
  OTHER,
  axisBuckets,
  bucketLabel,
  foldSeries,
  formatNumber,
  formatTick,
  layOut,
  seriesColors,
} from "@metrics/lib/analysis";
import {
  formatTelemetryValue,
  gaugeLabel,
  latestPoint,
  pointTotal,
  telemetrySeries,
} from "@metrics/lib/telemetry";
import type { TelemetryText } from "@metrics/lib/telemetryStrings";
import { localeOf, type Lang } from "@/lib/i18n";
import { BarList, ChartCard, ChartEmpty, Stat, type Bar } from "../analysis/parts";
import { ChartLegend, TimeChart, type TimeSeries } from "../analysis/TimeChart";

type SeriesMode = "bars" | "lines";

function formatSeriesValue(value: number, unit: string | undefined, lang: Lang): string {
  switch (unit) {
    case "ms":
    case "tokens/s":
    case "ratio":
    case "bytes":
      return formatTelemetryValue(value, unit, lang);
    default:
      return formatNumber(value, lang);
  }
}

function SeriesCard({
  overview,
  name,
  title,
  mode,
  unit,
  t,
  lang,
  className,
}: {
  overview: TelemetryOverview;
  name: string;
  title: string;
  mode: SeriesMode;
  unit?: string;
  t: TelemetryText;
  lang: Lang;
  className?: string;
}) {
  const series = telemetrySeries(overview, name);
  const chart = useMemo(() => {
    const unitName = overview.unit as BucketUnit;
    const buckets = axisBuckets(series.points.map((p) => p.bucket), unitName, overview.since, overview.until);
    const laid = layOut(series.points, buckets, mode === "bars" ? 0 : null);
    const folded = foldSeries(laid, mode === "bars");
    const colors = seriesColors(folded.series.map((s) => s.key));
    const lines: TimeSeries[] = folded.series.map((s) => ({
      key: s.key,
      label: s.key === OTHER ? `${t.events} (${folded.folded})` : s.key || title,
      color: colors.get(s.key) as string,
      values: s.values,
    }));
    return { buckets, lines, unitName };
  }, [series.points, overview.unit, overview.since, overview.until, mode, title, t.events]);

  let body: ReactNode;
  if (series.points.length === 0 || chart.buckets.length === 0) body = <ChartEmpty title={t.noChartData} />;
  else {
    const first = chart.buckets[0] as string;
    const last = chart.buckets[chart.buckets.length - 1] as string;
    body = (
      <>
        <TimeChart
          title={title}
          buckets={chart.buckets}
          unit={chart.unitName}
          series={chart.lines}
          mode={mode}
          lang={lang}
          whole={mode === "bars"}
          format={(v) => formatSeriesValue(v, unit, lang)}
          tick={(v) => formatTick(v, lang)}
          totalLabel={t.events}
          noValue={t.noChartData}
          summary={`${title}: ${bucketLabel(first, chart.unitName, lang, true)} – ${bucketLabel(last, chart.unitName, lang, true)}`}
          hint=""
        />
        {chart.lines.length > 0 && <ChartLegend series={chart.lines} />}
      </>
    );
  }
  return (
    <ChartCard title={title} className={className}>
      {body}
    </ChartCard>
  );
}

function lastValue(series: TelemetrySeries, name: string): number | null {
  return latestPoint(series.points, name)?.value ?? null;
}

export function TelemetryView({
  overview,
  loading,
  error,
  reload,
  onFilter,
  onOpenLogs,
  t,
  lang,
}: {
  overview: TelemetryOverview | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
  onFilter: (filter: TelemetryFilter) => void;
  onOpenLogs: () => void;
  t: TelemetryText;
  lang: Lang;
}) {
  if (!overview) {
    if (error) {
      return (
        <Empty title={t.readFailed}>
          <span className="[overflow-wrap:anywhere]">{error}</span>{" "}
          <button type="button" className="text-primary underline underline-offset-4" onClick={reload}>
            {t.retry}
          </button>
        </Empty>
      );
    }
    return (
      <div aria-busy aria-label={t.loading} className="space-y-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-[5.25rem] rounded-xl" />
          ))}
        </div>
      </div>
    );
  }
  if (!overview.available) return <Empty title={t.unavailable}>{overview.reason}</Empty>;

  const requests = telemetrySeries(overview, "requests");
  const latency = telemetrySeries(overview, "latency_ms");
  const modelCalls = telemetrySeries(overview, "model_calls");
  const modelTokens = telemetrySeries(overview, "model_tokens");
  const toolCalls = telemetrySeries(overview, "tool_calls");
  const requestCount = pointTotal(requests.points);
  const requestErrors = pointTotal(requests.points, "errors");
  const p95 = lastValue(latency, "p95");
  const prompt = pointTotal(modelTokens.points, "prompt");
  const cached = pointTotal(modelTokens.points, "cached");
  const completion = pointTotal(modelTokens.points, "completion");
  const cacheHit = prompt > 0 ? (cached / prompt) * 100 : null;
  const toolCount = pointTotal(toolCalls.points);
  const toolErrors = pointTotal(toolCalls.points, "errors");

  const gauges: Bar[] = overview.gauges.slice(0, 12).map((gauge) => ({
    key: gauge.name,
    label: gaugeLabel(gauge.name),
    value: gauge.value,
    text: formatTelemetryValue(gauge.value, gauge.unit, lang),
  }));

  const traces = overview.traces;
  const timeFmt = new Intl.DateTimeFormat(localeOf(lang), { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  return (
    <div className={loading ? "space-y-4 opacity-70 transition-opacity" : "space-y-4"}>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={t.requests} value={formatNumber(requestCount, lang)} detail={`${formatNumber(requestErrors, lang)} ${t.errors.toLowerCase()}`} />
        <Stat label={t.latency} value={p95 === null ? "—" : formatTelemetryValue(p95, "ms", lang)} detail={t.requestsTitle} />
        <Stat label={t.modelCalls} value={formatNumber(pointTotal(modelCalls.points, "calls"), lang)} detail={`${formatNumber(pointTotal(modelCalls.points, "errors"), lang)} ${t.errors.toLowerCase()}`} />
        <Stat label={t.cacheHit} value={cacheHit === null ? "—" : `${cacheHit.toFixed(1)}%`} detail={`${formatNumber(prompt, lang)} / ${formatNumber(cached, lang)} ${t.tokens.toLowerCase()}`} />
        <Stat label={t.tokens} value={`${formatNumber(prompt, lang)} / ${formatNumber(cached, lang)} / ${formatNumber(completion, lang)}`} detail={t.tokens} />
        <Stat label={t.tools} value={formatNumber(toolCount, lang)} detail={`${formatNumber(toolErrors, lang)} ${t.errors.toLowerCase()}`} />
        <Stat label={t.logEntries} value={formatNumber(overview.logs.total, lang)} detail={`${formatNumber(overview.logs.errors, lang)} ${t.errors.toLowerCase()} · ${formatNumber(overview.logs.warnings, lang)} ${t.warnings.toLowerCase()}`} />
        <Stat label={t.recentTraces} value={formatNumber(traces.length, lang)} detail={t.events} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SeriesCard overview={overview} name="requests" title={t.requestsTitle} mode="bars" t={t} lang={lang} />
        <SeriesCard overview={overview} name="latency_ms" title={t.latencyTitle} mode="lines" unit="ms" t={t} lang={lang} />
        <SeriesCard overview={overview} name="model_calls" title={t.modelCallsTitle} mode="lines" t={t} lang={lang} />
        <SeriesCard overview={overview} name="model_tokens" title={t.modelTokensTitle} mode="lines" t={t} lang={lang} />
        <SeriesCard overview={overview} name="model_tps" title={t.modelTpsTitle} mode="lines" unit="tokens/s" t={t} lang={lang} />
        <SeriesCard overview={overview} name="model_duration_ms" title={t.modelDurationTitle} mode="lines" unit="ms" t={t} lang={lang} />
        <SeriesCard overview={overview} name="tool_calls" title={t.toolCallsTitle} mode="bars" t={t} lang={lang} />
        <SeriesCard overview={overview} name="tool_duration_ms" title={t.toolDurationTitle} mode="lines" unit="ms" t={t} lang={lang} />
        <SeriesCard overview={overview} name="logs" title={t.logsTitle} mode="lines" t={t} lang={lang} className="lg:col-span-2" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title={t.recentTraces}
          action={
            <button type="button" className="text-xs text-primary underline underline-offset-4" onClick={onOpenLogs}>
              {t.openLogs}
            </button>
          }
        >
          {traces.length === 0 ? (
            <ChartEmpty title={t.noTraces} />
          ) : (
            <ul className="divide-y text-xs">
              {traces.map((trace, i) => {
                const key = trace.traceId || trace.requestId || String(i);
                return (
                  <li key={key} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                    <span className="w-16 shrink-0 tabular-nums text-muted-foreground">
                      {trace.at ? timeFmt.format(new Date(trace.at)) : ""}
                    </span>
                    {trace.traceId && (
                      <button
                        type="button"
                        className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.68rem] text-foreground hover:bg-accent"
                        title={`${t.trace}: ${trace.traceId}`}
                        onClick={() => onFilter({ traceId: trace.traceId, requestId: trace.requestId })}
                      >
                        trace {trace.traceId.slice(0, 12)}
                      </button>
                    )}
                    {trace.requestId && (
                      <button
                        type="button"
                        className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.68rem] text-muted-foreground hover:bg-accent"
                        title={`${t.request}: ${trace.requestId}`}
                        onClick={() => onFilter({ traceId: trace.traceId, requestId: trace.requestId })}
                      >
                        req {trace.requestId.slice(0, 12)}
                      </button>
                    )}
                    {trace.status ? (
                      <span className="font-mono text-muted-foreground">{trace.status}</span>
                    ) : null}
                    {trace.durationMs ? (
                      <span className="font-mono text-muted-foreground">{formatTelemetryValue(trace.durationMs, "ms", lang)}</span>
                    ) : null}
                    <span className="ml-auto tabular-nums text-muted-foreground">
                      {trace.metrics} {t.events} · {trace.logs} {t.logs.toLowerCase()}
                      {trace.errors > 0 ? ` · ${trace.errors} ${t.errors.toLowerCase()}` : ""}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </ChartCard>
        <ChartCard title={t.gauges}>
          {gauges.length === 0 ? <ChartEmpty title={t.noChartData} /> : <BarList bars={gauges} label={t.gauges} />}
        </ChartCard>
      </div>
    </div>
  );
}
