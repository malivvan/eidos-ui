import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { ConfidentialityChip } from "@/components/chips";
import { Empty } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatTimestamp, shortId } from "@/lib/classification";
import { CONFIDENTIALITY_LEVELS, confidentialityName } from "@/lib/confidentiality";
import { useLang, useText } from "@/lib/i18n";
import {
  filterMemories,
  memoryTags,
  memoryValues,
  type MemoryHit,
} from "@/lib/memory";
import { cn } from "@/lib/utils";
import { MEMORY_TEXT, memoryImportanceName, memoryTierName, memoryTypeName } from "@memory/lib/strings";
import type { MemoryData } from "@memory/lib/useMemoryData";

const chip = "rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[0.66rem] text-muted-foreground";

function startOf(day: string): number | undefined {
  if (!day) return undefined;
  const ms = new Date(`${day}T00:00:00`).getTime();
  return Number.isFinite(ms) ? ms : undefined;
}

function endOf(day: string): number | undefined {
  if (!day) return undefined;
  const ms = new Date(`${day}T23:59:59.999`).getTime();
  return Number.isFinite(ms) ? ms : undefined;
}

function MemoryRow({ memory, onOpen }: { memory: MemoryHit; onOpen: (id: string) => void }) {
  const t = useText(MEMORY_TEXT);
  const lang = useLang();
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(memory.id)}
        aria-label={`${t.browseOpen}: ${memory.id}`}
        className="w-full rounded-xl border bg-card p-4 text-left outline-none transition-colors hover:border-primary/40 hover:bg-muted/20 focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span className={chip}>{memoryTypeName(t, memory.type)}</span>
          <span className={chip}>{memoryTierName(t, memory.tier)}</span>
          <span className={chip}>{memoryImportanceName(t, memory.importance)}</span>
          <span className={cn(chip, "border-authority-operator/25 bg-authority-operator-soft text-authority-operator-ink")}>
            {t.sources[memory.source]}
          </span>
          <ConfidentialityChip
            value={memory.confidentiality}
            explicitConsentRequired={memory.explicitConsentRequired}
          />
          <time dateTime={memory.timestamp || undefined} className="ml-auto tabular-nums">
            {formatTimestamp(lang, memory.timestamp) || "—"}
          </time>
        </div>
        <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">
          {memory.content || "—"}
        </p>
        {memory.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {memory.tags.slice(0, 8).map((tag) => (
              <span key={tag} className="rounded-full border px-1.5 py-0.5 text-[0.62rem] text-muted-foreground">
                {tag}
              </span>
            ))}
          </div>
        )}
        <p className="mt-2 font-mono text-[0.64rem] text-muted-foreground/70">#{shortId(memory.id)}</p>
      </button>
    </li>
  );
}

/** The listable memory rows, with client-side filters. */
export function BrowsePanel({
  data,
  subject,
  onOpen,
  onClearSubject,
}: {
  data: MemoryData;
  subject: string;
  onOpen: (id: string) => void;
  onClearSubject: () => void;
}) {
  const t = useText(MEMORY_TEXT);
  const lang = useLang();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [tier, setTier] = useState("all");
  const [importance, setImportance] = useState("all");
  const [tag, setTag] = useState("all");
  const [confidentiality, setConfidentiality] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const types = useMemo(() => memoryValues(data.memories, "type"), [data.memories]);
  const tiers = useMemo(() => memoryValues(data.memories, "tier"), [data.memories]);
  const importances = useMemo(() => memoryValues(data.memories, "importance"), [data.memories]);
  const tags = useMemo(() => memoryTags(data.memories), [data.memories]);
  const rows = useMemo(
    () =>
      filterMemories(data.memories, {
        query,
        type,
        tier,
        importance,
        tag,
        confidentiality,
        from: startOf(from),
        to: endOf(to),
        subject: subject || undefined,
      }),
    [data.memories, query, type, tier, importance, tag, confidentiality, from, to, subject],
  );

  const active =
    !!query ||
    type !== "all" ||
    tier !== "all" ||
    importance !== "all" ||
    tag !== "all" ||
    confidentiality !== "all" ||
    !!from ||
    !!to ||
    !!subject;

  const clear = () => {
    setQuery("");
    setType("all");
    setTier("all");
    setImportance("all");
    setTag("all");
    setConfidentiality("all");
    setFrom("");
    setTo("");
    if (subject) onClearSubject();
  };

  let body;
  if (data.loading && data.memories.length === 0) {
    body = <Empty title={t.loading} />;
  } else if (data.errors.schema && data.memories.length === 0) {
    body = <Empty title={t.loadError}>{data.errors.schema}</Empty>;
  } else if (data.memories.length === 0) {
    body = <Empty title={t.browseEmpty}>{t.browseEmptyHint}</Empty>;
  } else if (rows.length === 0) {
    body = <Empty title={t.browseNoMatch}>{t.browseNoMatchHint}</Empty>;
  } else {
    body = (
      <ul className="mt-3 space-y-2">
        {rows.map((memory) => (
          <MemoryRow key={memory.id} memory={memory} onOpen={onOpen} />
        ))}
      </ul>
    );
  }

  return (
    <section>
      <header className="mb-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="text-sm font-semibold">{t.browseTitle}</h2>
          <p className="text-xs text-muted-foreground">
            {rows.length} / {data.memories.length}
          </p>
        </div>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.browseDescription}</p>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.browseSourceNote}</p>
        {(data.errors.review || data.errors.pending) && (
          <p className="mt-1 text-xs text-destructive">
            {[data.errors.review, data.errors.pending].filter(Boolean).join(" · ")}
          </p>
        )}
      </header>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <label className="relative block min-w-0 sm:col-span-2 lg:col-span-4">
          <span className="sr-only">{t.browseSearchPlaceholder}</span>
          <Search aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.browseSearchPlaceholder}
            className="pl-8"
          />
        </label>
        <label className="block min-w-0">
          <span className="sr-only">{t.browseType}</span>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger className="w-full"><SelectValue placeholder={t.browseAllTypes} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.browseAllTypes}</SelectItem>
              {types.map((value) => (
                <SelectItem key={value} value={value}>{memoryTypeName(t, value)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <label className="block min-w-0">
          <span className="sr-only">{t.browseTier}</span>
          <Select value={tier} onValueChange={setTier}>
            <SelectTrigger className="w-full"><SelectValue placeholder={t.browseAllTiers} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.browseAllTiers}</SelectItem>
              {tiers.map((value) => (
                <SelectItem key={value} value={value}>{memoryTierName(t, value)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <label className="block min-w-0">
          <span className="sr-only">{t.browseImportance}</span>
          <Select value={importance} onValueChange={setImportance}>
            <SelectTrigger className="w-full"><SelectValue placeholder={t.browseAllImportance} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.browseAllImportance}</SelectItem>
              {importances.map((value) => (
                <SelectItem key={value} value={value}>{memoryImportanceName(t, value)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <label className="block min-w-0">
          <span className="sr-only">{t.browseTag}</span>
          <Select value={tag} onValueChange={setTag}>
            <SelectTrigger className="w-full"><SelectValue placeholder={t.browseAllTags} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.browseAllTags}</SelectItem>
              {tags.map((value) => (
                <SelectItem key={value} value={value}>{value}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <label className="block min-w-0">
          <span className="sr-only">{t.browseConfidentiality}</span>
          <Select value={confidentiality} onValueChange={setConfidentiality}>
            <SelectTrigger className="w-full"><SelectValue placeholder={t.browseAllConfidentiality} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.browseAllConfidentiality}</SelectItem>
              {CONFIDENTIALITY_LEVELS.map((level) => (
                <SelectItem key={level.key} value={String(level.value)}>
                  {confidentialityName(lang, level.value)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <label className="block min-w-0">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">{t.browseFrom}</span>
          <Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
        </label>
        <label className="block min-w-0">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">{t.browseTo}</span>
          <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        </label>
      </div>

      {subject && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className={chip}>
            {t.browseSubject}: <span className="font-mono text-foreground">{subject}</span>
          </span>
          <Button type="button" variant="ghost" size="xs" onClick={onClearSubject}>
            <X aria-hidden />
            {t.browseClearSubject}
          </Button>
        </div>
      )}
      {active && (
        <div className="mt-2">
          <Button type="button" variant="ghost" size="xs" onClick={clear}>{t.browseClear}</Button>
        </div>
      )}

      {body}
    </section>
  );
}
