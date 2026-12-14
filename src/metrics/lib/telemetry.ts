// Pure helpers for the persisted telemetry view: metric labels, formatting and
// the series a chart asks for.

import type { TelemetryOverview, TelemetryPoint, TelemetrySeries } from "@metrics/api/telemetry";
import type { Lang } from "@/lib/i18n";

export function telemetrySeries(overview: TelemetryOverview, name: string): TelemetrySeries {
  return overview.series.find((series) => series.name === name) ?? { name, points: [] };
}

export function pointTotal(points: readonly TelemetryPoint[], series?: string): number {
  return points.reduce((total, point) => (series === undefined || point.series === series ? total + point.value : total), 0);
}

export function latestPoint(points: readonly TelemetryPoint[], series?: string): TelemetryPoint | undefined {
  let latest: TelemetryPoint | undefined;
  for (const point of points) {
    if (series !== undefined && point.series !== series) continue;
    if (!latest || point.bucket >= latest.bucket) latest = point;
  }
  return latest;
}

export function formatBytes(value: number, lang: Lang): string {
  const abs = Math.abs(value);
  const units = ["B", "kB", "MB", "GB", "TB"];
  let scaled = abs;
  let index = 0;
  while (scaled >= 1024 && index < units.length - 1) {
    scaled /= 1024;
    index++;
  }
  const digits = index === 0 ? 0 : scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
  const number = new Intl.NumberFormat(lang === "zh" ? "zh-CN" : "en-US", { maximumFractionDigits: digits }).format(scaled);
  return value < 0 ? `-${number} ${units[index]}` : `${number} ${units[index]}`;
}

export function formatTelemetryValue(value: number, unit: string | undefined, lang: Lang): string {
  if (!Number.isFinite(value)) return "—";
  switch (unit) {
    case "ratio":
      return `${(value * 100).toFixed(1)}%`;
    case "bytes":
      return formatBytes(value, lang);
    case "ms":
      if (value >= 1000) return `${(value / 1000).toFixed(2)} s`;
      if (value < 10) return `${value.toFixed(2)} ms`;
      if (value < 100) return `${value.toFixed(1)} ms`;
      return `${Math.round(value)} ms`;
    case "percent":
      return `${value.toFixed(1)}%`;
    default:
      return new Intl.NumberFormat(lang === "zh" ? "zh-CN" : "en-US", { maximumFractionDigits: value < 10 ? 2 : 0 }).format(value);
  }
}

export function gaugeLabel(name: string): string {
  return name.replace(/^eidos_/, "").replace(/_/g, " ");
}
