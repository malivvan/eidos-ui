// The classification review queue.
//
// The host lists every memory it tagged `needs-classification`; this page shows
// one card per memory so a reviewer can read it and set its level without
// handling raw memory ids. It is a reader of two operations the host already
// declares — no new endpoint, no rule of its own — and it lives on the settings
// console's own tab, next to the forms that used to be the only way to classify
// a memory.
//
// The level names and numbers come from the shared scale (lib/confidentiality),
// so a card says the same thing here that any other page would say about the
// same memory.

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Empty } from "@/components/page";
import { Button } from "@/components/ui/button";
import {
  CONFIDENTIALITY_LEVELS,
  confidentialityLevel,
  confidentialityName,
  confidentialityNumber,
} from "@/lib/confidentiality";
import { isAbort } from "@/lib/client";
import { useLang, useText } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { reviewQueue } from "@settings/api";
import {
  contentNeedsExpansion,
  errorMessage,
  formatTimestamp,
  isReviewTag,
  shortId,
  type ReviewMemory,
} from "@settings/lib/classification";
import { SETTINGS_TEXT } from "@settings/lib/strings";

export function ClassificationPage() {
  const t = useText(SETTINGS_TEXT);
  const [rows, setRows] = useState<ReviewMemory[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    reviewQueue({ signal: controller.signal })
      .then(setRows)
      .catch((err: unknown) => {
        if (isAbort(err)) return;
        setError(errorMessage(err));
      });
    return () => controller.abort();
  }, []);

  let body;
  if (error) {
    body = <Empty title={t.classificationError}>{error}</Empty>;
  } else if (rows === null) {
    body = <Empty title={t.classificationLoading} />;
  } else if (rows.length === 0) {
    body = <Empty title={t.classificationEmpty}>{t.classificationEmptyHint}</Empty>;
  } else {
    body = (
      <div className="space-y-3">
        {rows.map((memory) => (
          <ReviewCard key={memory.id} memory={memory} />
        ))}
      </div>
    );
  }

  return (
    <section>
      <header className="mb-4">
        <h2 className="text-sm font-semibold">{t.classificationTitle}</h2>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.classificationDescription}</p>
        <div className="mt-2">
          <LevelScale />
        </div>
      </header>
      {body}
    </section>
  );
}

/** One memory: what it says, what it is tagged as, and the level it carries now. */
function ReviewCard({ memory }: { memory: ReviewMemory }) {
  const t = useText(SETTINGS_TEXT);
  const lang = useLang();
  const [expanded, setExpanded] = useState(false);
  const long = contentNeedsExpansion(memory.content);
  const level = confidentialityLevel(memory.confidentiality);
  const unset = level.key === "unset";

  return (
    <article className="rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
        <time dateTime={memory.timestamp || undefined}>{formatTimestamp(lang, memory.timestamp) || "—"}</time>
        <span aria-hidden="true">·</span>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5",
            unset ? "border-dashed text-muted-foreground" : "border-border",
          )}
        >
          <span>{t.classificationCurrent}</span>
          <strong className="font-semibold text-foreground">
            {confidentialityName(lang, memory.confidentiality)}
          </strong>
          <span className="font-mono text-[0.68rem] tabular-nums text-muted-foreground">
            {confidentialityNumber(memory.confidentiality)}
          </span>
        </span>
        {memory.type && <span className="font-mono text-[0.68rem]">{memory.type}</span>}
      </div>

      <p
        className={cn(
          "mt-2 whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]",
          long && !expanded && "line-clamp-4",
        )}
      >
        {memory.content}
      </p>
      {long && (
        <Button
          type="button"
          variant="link"
          size="xs"
          className="mt-1 h-auto px-0"
          aria-expanded={expanded}
          onClick={() => setExpanded((current) => !current)}
        >
          {expanded ? t.showLess : t.showMore}
        </Button>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {memory.tags.map((tag) => (
          <span
            key={tag}
            className={cn(
              "rounded-full border px-2 py-0.5 text-[0.68rem]",
              isReviewTag(tag)
                ? "border-dashed border-border/70 text-muted-foreground/70"
                : "border-border text-muted-foreground",
            )}
          >
            {tag}
          </span>
        ))}
      </div>

      <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
        <span className="font-mono" title={memory.id}>
          #{shortId(memory.id)}
        </span>
        <CopyId id={memory.id} />
      </div>
    </article>
  );
}

/** Copies the full id while the card shows only a recognizable prefix. */
function CopyId({ id }: { id: string }) {
  const t = useText(SETTINGS_TEXT);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setDone(false), 1500);
    return () => clearTimeout(timer);
  }, [done]);

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label={done ? t.copied : t.copyId}
      title={id}
      onClick={() => {
        navigator.clipboard?.writeText(id).then(() => setDone(true), () => undefined);
      }}
    >
      {done ? <Check aria-hidden /> : <Copy aria-hidden />}
    </Button>
  );
}

/** The five levels, once, so the numbers on the cards are never unexplained. */
export function LevelScale() {
  const lang = useLang();
  return (
    <dl className="flex flex-wrap gap-x-4 gap-y-1 text-[0.68rem] text-muted-foreground">
      {CONFIDENTIALITY_LEVELS.map((level) => (
        <div key={level.key} className="flex items-baseline gap-1">
          <dt>{confidentialityName(lang, level.value)}</dt>
          <dd className="font-mono tabular-nums">{confidentialityNumber(level.value)}</dd>
        </div>
      ))}
    </dl>
  );
}
