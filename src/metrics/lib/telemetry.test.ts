import { describe, expect, it } from "vitest";
import type { TelemetryOverview } from "@metrics/api/telemetry";
import { formatTelemetryValue, gaugeLabel, latestPoint, pointTotal, telemetrySeries } from "./telemetry";
import { readState, writeState } from "./analysis";

const overview: TelemetryOverview = {
  available: true,
  days: 30,
  unit: "day",
  until: "2026-12-14",
  timezone: "UTC",
  at: 1,
  filter: {},
  gauges: [],
  logs: { total: 0, errors: 0, warnings: 0 },
  traces: [],
  series: [
    {
      name: "requests",
      unit: "requests",
      points: [
        { bucket: "2026-12-13", series: "ok", value: 4 },
        { bucket: "2026-12-13", series: "errors", value: 1 },
        { bucket: "2026-12-14", series: "ok", value: 6 },
      ],
    },
  ],
};

describe("telemetry helpers", () => {
  it("totals points by series and finds the newest point", () => {
    const requests = telemetrySeries(overview, "requests");
    expect(pointTotal(requests.points)).toBe(11);
    expect(pointTotal(requests.points, "errors")).toBe(1);
    expect(latestPoint(requests.points)?.bucket).toBe("2026-12-14");
    expect(latestPoint(requests.points, "ok")?.value).toBe(6);
    expect(telemetrySeries(overview, "missing").points).toEqual([]);
  });

  it("formats ratios, bytes, durations and plain numbers", () => {
    expect(formatTelemetryValue(0.255, "ratio", "en")).toBe("25.5%");
    expect(formatTelemetryValue(2048, "bytes", "en")).toBe("2 kB");
    expect(formatTelemetryValue(1500, "ms", "en")).toBe("1.50 s");
    expect(formatTelemetryValue(12.5, "ms", "en")).toBe("12.5 ms");
    expect(formatTelemetryValue(1234, "count", "en")).toBe("1,234");
  });

  it("labels gauges by dropping the eidos prefix", () => {
    expect(gaugeLabel("eidos_cache_hit_rate")).toBe("cache hit rate");
    expect(gaugeLabel("process_goroutines")).toBe("process goroutines");
  });
});

describe("metrics view state", () => {
  it("round-trips the telemetry and logs views in the query string", () => {
    const params = new URLSearchParams("view=telemetry&range=7&lang=en");
    const state = readState(params);
    expect(state.view).toBe("telemetry");
    expect(state.range).toBe(7);
    const next = writeState({ ...state, view: "logs" }, params);
    expect(next.get("view")).toBe("logs");
    expect(next.get("lang")).toBe("en");
    expect(readState(next).view).toBe("logs");
  });
});
