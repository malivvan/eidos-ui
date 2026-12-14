import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { TelemetryFilter } from "@metrics/api/telemetry";
import type { TelemetryText } from "@metrics/lib/telemetryStrings";

export function FilterBar({
  filter,
  onChange,
  t,
}: {
  filter: TelemetryFilter;
  onChange: (next: TelemetryFilter) => void;
  t: TelemetryText;
}) {
  const [requestId, setRequestId] = useState(filter.requestId ?? "");
  const [traceId, setTraceId] = useState(filter.traceId ?? "");
  useEffect(() => {
    setRequestId(filter.requestId ?? "");
    setTraceId(filter.traceId ?? "");
  }, [filter.requestId, filter.traceId]);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onChange({ requestId: requestId.trim(), traceId: traceId.trim() });
  };
  return (
    <form className="flex flex-wrap items-end gap-2 rounded-xl border bg-card p-3" onSubmit={submit}>
      <label className="min-w-40 flex-1 text-xs font-medium text-muted-foreground">
        {t.requestId}
        <Input
          value={requestId}
          onChange={(event) => setRequestId(event.target.value)}
          placeholder={t.requestIdPlaceholder}
          className="mt-1 font-mono text-xs"
        />
      </label>
      <label className="min-w-40 flex-1 text-xs font-medium text-muted-foreground">
        {t.traceId}
        <Input
          value={traceId}
          onChange={(event) => setTraceId(event.target.value)}
          placeholder={t.traceIdPlaceholder}
          className="mt-1 font-mono text-xs"
        />
      </label>
      <Button type="submit" size="sm" variant="outline">
        {t.applyFilter}
      </Button>
      {(filter.requestId || filter.traceId) && (
        <Button type="button" size="sm" variant="ghost" onClick={() => onChange({})}>
          {t.clearFilter}
        </Button>
      )}
    </form>
  );
}

export function filterSummary(filter: TelemetryFilter, t: TelemetryText): string {
  const parts = [
    filter.traceId ? `${t.traceId}: ${filter.traceId}` : "",
    filter.requestId ? `${t.requestId}: ${filter.requestId}` : "",
  ].filter(Boolean);
  return parts.length > 0 ? `${t.filteredBy}: ${parts.join(" · ")}` : "";
}
