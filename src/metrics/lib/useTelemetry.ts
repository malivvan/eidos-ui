import { telemetryApi, type TelemetryFilter, type TelemetryLogQuery } from "@metrics/api/telemetry";
import { useLoaded, type Loaded } from "@metrics/lib/useAnalysis";
import type { TelemetryLogsPage, TelemetryOverview } from "@metrics/api/telemetry";
import type { RangeDays } from "@metrics/lib/analysis";

const OVERVIEW_MS = 30_000;

export function useTelemetryOverview(range: RangeDays, filter: TelemetryFilter, enabled: boolean): Loaded<TelemetryOverview> {
  const key = `telemetry:${range}:${filter.requestId ?? ""}:${filter.traceId ?? ""}`;
  return useLoaded(key, enabled, (signal) => telemetryApi.overview(range, filter, { signal }), OVERVIEW_MS);
}

export function useTelemetryLogs(
  range: RangeDays,
  filter: TelemetryFilter,
  query: TelemetryLogQuery,
  enabled: boolean,
): Loaded<TelemetryLogsPage> {
  const key = `logs:${range}:${filter.requestId ?? ""}:${filter.traceId ?? ""}:${query.level ?? ""}:${query.source ?? ""}:${query.q ?? ""}`;
  return useLoaded(key, enabled && true, (signal) => telemetryApi.logs(range, filter, query, { signal }));
}
