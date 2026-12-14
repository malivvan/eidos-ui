// Wire types and fetchers for the persisted telemetry view: metric samples and
// structured logs stored in the companion's tempest file, correlated by request
// id and trace id. Paths are relative to the page's mount.

import { getJSON } from "@/lib/client";
import { browserZone, type BucketUnit } from "./analysis";

export interface TelemetryPoint {
  bucket: string;
  series?: string;
  value: number;
}

export interface TelemetrySeries {
  name: string;
  unit?: string;
  points: TelemetryPoint[];
}

export interface TelemetryGauge {
  name: string;
  value: number;
  unit?: string;
  atMs: number;
}

export interface TelemetryCount {
  name: string;
  count: number;
}

export interface TelemetryLogSummary {
  total: number;
  errors: number;
  warnings: number;
  levels?: TelemetryCount[];
  sources?: TelemetryCount[];
}

export interface TelemetryTrace {
  traceId?: string;
  requestId?: string;
  atMs: number;
  at?: string;
  durationMs?: number;
  status?: number;
  logs: number;
  errors: number;
  metrics: number;
}

export interface TelemetryFilter {
  requestId?: string;
  traceId?: string;
}

export interface TelemetryOverview {
  available: boolean;
  reason?: string;
  days: number;
  unit: BucketUnit;
  since?: string;
  until: string;
  timezone: string;
  at: number;
  filter: TelemetryFilter;
  series: TelemetrySeries[];
  gauges: TelemetryGauge[];
  logs: TelemetryLogSummary;
  traces: TelemetryTrace[];
}

export interface TelemetryLogEntry {
  id: string;
  atMs: number;
  at: string;
  level: string;
  source?: string;
  message: string;
  requestId?: string;
  traceId?: string;
  spanId?: string;
  attrs?: Record<string, unknown>;
}

export interface TelemetryLogsPage {
  available: boolean;
  reason?: string;
  total: number;
  truncated?: boolean;
  days: number;
  since?: string;
  until: string;
  timezone: string;
  filter: TelemetryFilter;
  entries: TelemetryLogEntry[];
}

export interface TelemetryLogQuery {
  level?: string;
  source?: string;
  q?: string;
}

type Opts = { signal?: AbortSignal };

export const telemetryApi = {
  overview: (days: number, filter: TelemetryFilter, o: Opts = {}) =>
    getJSON<TelemetryOverview>(
      "api/telemetry/overview",
      { days: String(days), tz: browserZone(), request_id: filter.requestId, trace_id: filter.traceId },
      o.signal,
    ),

  logs: (days: number, filter: TelemetryFilter, query: TelemetryLogQuery, o: Opts = {}) =>
    getJSON<TelemetryLogsPage>(
      "api/telemetry/logs",
      {
        days: String(days),
        tz: browserZone(),
        request_id: filter.requestId,
        trace_id: filter.traceId,
        level: query.level,
        source: query.source,
        q: query.q,
        limit: "200",
      },
      o.signal,
    ),
};
