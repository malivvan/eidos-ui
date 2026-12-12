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

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Check, Copy, Loader2 } from "lucide-react";
import { Empty } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  CLASSIFICATION_LEVELS,
  CONFIDENTIALITY_LEVELS,
  confidentialityLevel,
  confidentialityName,
  confidentialityNumber,
} from "@/lib/confidentiality";
import { isAbort } from "@/lib/client";
import { useLang, useText } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { classify, reviewQueue } from "@settings/api";
import {
  contentNeedsExpansion,
  currentLevel,
  errorMessage,
  formatTimestamp,
  isReviewTag,
  levelValue,
  parseSubjects,
  shortId,
  subjectText,
  type ReviewMemory,
} from "@settings/lib/classification";
import { SETTINGS_TEXT } from "@settings/lib/strings";

export function ClassificationPage() {
  const t = useText(SETTINGS_TEXT);
  const lang = useLang();
  const [rows, setRows] = useState<ReviewMemory[] | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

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

  /** A classified memory leaves the queue, and the header says what it became. */
  const adopt = (id: string, confidentiality: number) => {
    setRows((current) => (current ? current.filter((row) => row.id !== id) : current));
    setNotice(
      t.classifiedNotice(
        confidentialityName(lang, confidentiality),
        confidentialityNumber(confidentiality),
      ),
    );
  };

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
          <ReviewCard key={memory.id} memory={memory} onClassified={adopt} />
        ))}
      </div>
    );
  }

  return (
    <section>
      <header className="mb-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="text-sm font-semibold">{t.classificationTitle}</h2>
          {rows !== null && !error && (
            <p className="text-xs font-medium tabular-nums text-muted-foreground">
              {t.remaining(rows.length)}
            </p>
          )}
        </div>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.classificationDescription}</p>
        <div className="mt-2">
          <LevelScale />
        </div>
      </header>
      {notice && (
        <p
          role="status"
          className="mb-3 rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground"
        >
          {notice}
        </p>
      )}
      {body}
    </section>
  );
}

/** One memory: what it says, what it is tagged as, and the level it carries now. */
function ReviewCard({
  memory,
  onClassified,
}: {
  memory: ReviewMemory;
  onClassified: (id: string, confidentiality: number) => void;
}) {
  const t = useText(SETTINGS_TEXT);
  const lang = useLang();
  const [expanded, setExpanded] = useState(false);
  const long = contentNeedsExpansion(memory.content);
  const level = confidentialityLevel(memory.confidentiality);
  const unset = level.key === "unset";

  const consentId = useId();
  const [levelChoice, setLevelChoice] = useState(() => currentLevel(memory));
  const [subjects, setSubjects] = useState(() => subjectText(memory.subjectRefs));
  const [consent, setConsent] = useState(memory.explicitConsentRequired);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // A state flag is one render behind a fast second click; the ref is the guard
  // that makes double-submit impossible.
  const inFlight = useRef(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlight.current) return;
    const value = levelValue(levelChoice);
    if (value === undefined) {
      setError(t.levelRequired);
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setError("");
    classify({
      id: memory.id,
      confidentiality: value,
      subjectRefs: parseSubjects(subjects),
      explicitConsentRequired: consent,
    })
      .then(() => onClassified(memory.id, value))
      .catch((err: unknown) => setError(errorMessage(err)))
      .finally(() => {
        inFlight.current = false;
        setBusy(false);
      });
  };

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

      <form
        className="mt-4 flex flex-wrap items-end gap-x-3 gap-y-2 border-t pt-3"
        aria-busy={busy}
        onSubmit={submit}
      >
        <label className="w-40 min-w-0">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            {t.level}
            <span className="ml-1 text-destructive">*</span>
          </span>
          <Select value={levelChoice} onValueChange={setLevelChoice} disabled={busy}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder={t.levelPlaceholder} />
            </SelectTrigger>
            <SelectContent>
              {CLASSIFICATION_LEVELS.map((item) => (
                <SelectItem key={item.key} value={String(item.value)}>
                  {`${confidentialityName(lang, item.value)} · ${item.value}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>

        <label className="min-w-48 flex-[2]">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">{t.subjects}</span>
          <Input
            value={subjects}
            placeholder={t.subjectsPlaceholder}
            disabled={busy}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="done"
            onChange={(event) => setSubjects(event.target.value)}
          />
        </label>

        <div className="flex h-8 items-center gap-2">
          <Switch id={consentId} checked={consent} disabled={busy} onCheckedChange={setConsent} />
          <label htmlFor={consentId} className="text-xs text-muted-foreground">
            {t.consent}
          </label>
        </div>

        <Button
          type="submit"
          size="sm"
          className="ml-auto"
          disabled={busy}
          aria-label={`${t.classify}: ${memory.content.slice(0, 80)}`}
        >
          {busy && <Loader2 aria-hidden className="animate-spin" />}
          {busy ? t.classifying : t.classify}
        </Button>
      </form>

      {error && (
        <p
          role="alert"
          className="mt-2 rounded-lg border border-destructive/40 bg-destructive/5 p-2.5 text-xs text-destructive"
        >
          {error}
        </p>
      )}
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
