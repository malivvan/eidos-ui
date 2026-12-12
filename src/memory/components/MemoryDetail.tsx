import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, Loader2, Pencil } from "lucide-react";
import { ConfidentialityChip, MetaChip } from "@/components/chips";
import { CopyValue } from "@/components/copy";
import { Empty } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { currentLevel, formatTimestamp, levelValue, shortId } from "@/lib/classification";
import { CLASSIFICATION_LEVELS, confidentialityName } from "@/lib/confidentiality";
import { useLang, useText } from "@/lib/i18n";
import { resultOf } from "@/lib/manage";
import type { MemoryHit } from "@/lib/memory";
import { MEMORY_TEXT, memoryImportanceName, memoryTierName, memoryTypeName, type MemoryText } from "@memory/lib/strings";
import type { MemoryData } from "@memory/lib/useMemoryData";

/**
 * One provenance row: a label and a value the operator can copy. The copy
 * affordance is read-only; nothing in this list writes to the record.
 */
function Field({
  label,
  value,
  display,
  t,
}: {
  label: string;
  /** The exact wire value the clipboard receives. */
  value: string;
  /** What the row draws, when it is not the raw value (a name, a chip, a date). */
  display?: ReactNode;
  t: MemoryText;
}) {
  return (
    <div className="flex gap-3 py-1 text-xs">
      <dt className="w-32 shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        {value ? (
          <CopyValue value={value} display={display} label={t.detailCopy(label)} copiedLabel={t.copied} />
        ) : (
          (display ?? "—")
        )}
      </dd>
    </div>
  );
}

/**
 * One memory's full exposed record. Content is the page; provenance sits beside
 * it in one smaller column and stacks under it on a narrow screen. The only
 * writes here are explicit-save edits of the content and of the confidentiality
 * level; deletion is not drawn at all (it lives in Settings → Destructive
 * Actions), and the memory's id is never an input.
 */
export function MemoryDetail({ memory, data, onBack }: { memory: MemoryHit; data: MemoryData; onBack: () => void }) {
  const t = useText(MEMORY_TEXT);
  const lang = useLang();
  const update = data.operations.find((operation) => operation.id === "memory.update") ?? null;
  const classify = data.classify;
  const hasActions = !!update || !!classify;

  // ---- Content: read-only until Edit, then one explicit save --------------
  const [editing, setEditing] = useState(false);
  const [content, setContent] = useState(memory.content);
  const [contentBusy, setContentBusy] = useState(false);
  const [contentError, setContentError] = useState("");
  const [contentSaved, setContentSaved] = useState(false);
  const contentInFlight = useRef(false);
  const editButton = useRef<HTMLButtonElement>(null);

  // A reloaded row wins over an abandoned draft.
  useEffect(() => {
    setContent(memory.content);
  }, [memory.id, memory.content]);

  const startEdit = () => {
    setContent(memory.content);
    setContentError("");
    setContentSaved(false);
    setEditing(true);
  };

  // The Edit button only exists while the editor is closed, so focus returns
  // to it after the state flips rather than during the handler.
  const focusEdit = () => window.setTimeout(() => editButton.current?.focus(), 0);

  const cancelEdit = () => {
    setContent(memory.content);
    setContentError("");
    setEditing(false);
    focusEdit();
  };

  const saveContent = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!update || contentInFlight.current) return;
    const text = content.trim();
    if (!text) {
      setContentError(t.detailContentRequired);
      return;
    }
    contentInFlight.current = true;
    setContentBusy(true);
    setContentError("");
    setContentSaved(false);
    // The host's update operation rewrites content and tags together, so the
    // tags are sent back unchanged; this surface edits the content only.
    data
      .runner(update.id, { id: memory.id, content: text, tags: memory.tags })
      .then((answer) => {
        resultOf(answer);
        setEditing(false);
        setContentSaved(true);
        data.reload();
        focusEdit();
      })
      .catch((err: unknown) => {
        setContentError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        contentInFlight.current = false;
        setContentBusy(false);
      });
  };

  // ---- Confidentiality: a settable provenance entry, saved explicitly -----
  const [levelChoice, setLevelChoice] = useState(() => currentLevel(memory));
  const [levelBusy, setLevelBusy] = useState(false);
  const [levelError, setLevelError] = useState("");
  const [levelSaved, setLevelSaved] = useState(false);
  const levelInFlight = useRef(false);

  useEffect(() => {
    setLevelChoice(currentLevel(memory));
  }, [memory.id, memory.confidentiality]);

  const nextLevel = levelValue(levelChoice);
  const levelDirty = nextLevel !== undefined && nextLevel !== memory.confidentiality;

  const saveLevel = () => {
    if (!classify || nextLevel === undefined || levelInFlight.current) return;
    levelInFlight.current = true;
    setLevelBusy(true);
    setLevelError("");
    setLevelSaved(false);
    // The classifier takes all three facets at once; the two the operator did
    // not touch are sent back as they are so the save cannot silently reset
    // them. The id is fixed: it names the record this page is showing.
    data
      .runner(classify.id, {
        id: memory.id,
        confidentiality: nextLevel,
        subject_refs: memory.subjectRefs,
        explicit_consent_required: memory.explicitConsentRequired,
      })
      .then((answer) => {
        resultOf(answer);
        setLevelSaved(true);
        data.reload();
      })
      .catch((err: unknown) => {
        setLevelError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        levelInFlight.current = false;
        setLevelBusy(false);
      });
  };

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft aria-hidden />
          {t.detailBack}
        </Button>
        <span className="font-mono text-[0.68rem] text-muted-foreground" title={memory.id}>
          #{shortId(memory.id)} · {memory.id}
        </span>
      </div>

      <header className="mt-2 flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{t.detailTitle}</h1>
        <MetaChip>{memoryTypeName(t, memory.type)}</MetaChip>
        <MetaChip>{memoryTierName(t, memory.tier)}</MetaChip>
        <MetaChip>{memoryImportanceName(t, memory.importance)}</MetaChip>
        <ConfidentialityChip
          value={memory.confidentiality}
          explicitConsentRequired={memory.explicitConsentRequired}
        />
        <MetaChip className="border-authority-operator/25 bg-authority-operator-soft text-authority-operator-ink">
          {t.sources[memory.source]}
        </MetaChip>
      </header>

      {/* Content is the wide column at every width; provenance is the smaller
          one beside it, and stacks underneath on a narrow screen. */}
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)]">
        <section className="rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 className="text-sm font-semibold">{t.detailContent}</h2>
            {update && !editing && (
              <Button ref={editButton} type="button" variant="outline" size="sm" onClick={startEdit}>
                <Pencil aria-hidden />
                {t.detailEditContent}
              </Button>
            )}
          </div>

          {editing ? (
            <form className="mt-2 space-y-2" onSubmit={saveContent} noValidate>
              <label className="block">
                <span className="sr-only">{t.detailContent}</span>
                <Textarea
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  className="min-h-40 text-sm leading-relaxed"
                  disabled={contentBusy}
                  autoFocus
                />
              </label>
              <p className="text-[0.7rem] text-muted-foreground">{t.detailEditContentHint}</p>
              {contentError && (
                <p role="alert" className="text-xs text-destructive">
                  {contentError}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" size="sm" disabled={contentBusy}>
                  {contentBusy ? <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" /> : null}
                  {contentBusy ? t.detailSaving : t.detailSave}
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={cancelEdit} disabled={contentBusy}>
                  {t.detailCancel}
                </Button>
              </div>
            </form>
          ) : (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">
              {memory.content || "—"}
            </p>
          )}

          {contentSaved && !editing && (
            <p role="status" className="mt-2 text-xs text-muted-foreground">
              {t.detailSaved}
            </p>
          )}
        </section>

        <aside className="rounded-xl border bg-card p-4">
          <h2 className="text-sm font-semibold">{t.detailProvenance}</h2>
          <p className="mt-1 text-[0.68rem] text-muted-foreground">{t.detailCopyHint}</p>
          <dl className="mt-2 divide-y divide-border/60">
            <Field label={t.detailType} value={memory.type} display={memoryTypeName(t, memory.type)} t={t} />
            <Field label={t.detailTier} value={memory.tier} display={memoryTierName(t, memory.tier)} t={t} />
            <Field
              label={t.detailImportance}
              value={memory.importance}
              display={memoryImportanceName(t, memory.importance)}
              t={t}
            />
            <Field label={t.detailSalience} value={memory.salienceScore.toFixed(2)} t={t} />
            <Field label={t.detailEmotional} value={memory.emotionalWeight.toFixed(2)} t={t} />
            <Field
              label={t.detailTimestamp}
              value={memory.timestamp}
              display={formatTimestamp(lang, memory.timestamp) || "—"}
              t={t}
            />
            <Field label={t.detailSource} value={memory.source} display={t.sources[memory.source]} t={t} />

            <div className="flex gap-3 py-1 text-xs">
              <dt className="w-32 shrink-0 text-muted-foreground">{t.detailConfidentiality}</dt>
              <dd className="min-w-0 flex-1 space-y-1.5">
                <CopyValue
                  value={String(memory.confidentiality)}
                  display={
                    <ConfidentialityChip
                      value={memory.confidentiality}
                      explicitConsentRequired={memory.explicitConsentRequired}
                    />
                  }
                  label={t.detailCopy(t.detailConfidentiality)}
                  copiedLabel={t.copied}
                />
                {classify && (
                  <>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Select
                        value={levelChoice}
                        onValueChange={(next) => {
                          setLevelChoice(next);
                          setLevelError("");
                          setLevelSaved(false);
                        }}
                        disabled={levelBusy}
                      >
                        <SelectTrigger
                          size="sm"
                          aria-label={t.detailConfidentiality}
                          className="h-7 w-full max-w-44 text-xs"
                        >
                          <SelectValue placeholder={t.detailLevelPlaceholder} />
                        </SelectTrigger>
                        <SelectContent>
                          {CLASSIFICATION_LEVELS.map((level) => (
                            <SelectItem key={level.key} value={String(level.value)}>
                              {`${confidentialityName(lang, level.value)} · ${level.value}`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {levelDirty && (
                        <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={saveLevel} disabled={levelBusy}>
                          {levelBusy ? t.detailSaving : t.detailSave}
                        </Button>
                      )}
                    </div>
                    <p className="text-[0.66rem] text-muted-foreground">{t.detailClassifyHint}</p>
                    {levelError && (
                      <p role="alert" className="text-xs text-destructive">
                        {levelError}
                      </p>
                    )}
                    {levelSaved && (
                      <p role="status" className="text-[0.66rem] text-muted-foreground">
                        {t.detailSaved}
                      </p>
                    )}
                  </>
                )}
              </dd>
            </div>

            <Field
              label={t.detailExplicitConsent}
              value={String(memory.explicitConsentRequired)}
              display={memory.explicitConsentRequired ? t.yes : t.no}
              t={t}
            />
            {memory.grade && (
              <Field
                label={t.detailGrade}
                value={memory.gradeWhy ? `${memory.grade} · ${memory.gradeWhy}` : memory.grade}
                t={t}
              />
            )}
            {memory.authorId && (
              <Field
                label={t.detailAuthor}
                value={memory.authorId}
                display={<span className="font-mono">{memory.authorId}</span>}
                t={t}
              />
            )}
            <Field label={t.detailId} value={memory.id} display={<span className="font-mono">{memory.id}</span>} t={t} />
          </dl>

          {memory.subjectRefs.length > 0 && (
            <div className="mt-2 border-t pt-2">
              <p className="text-xs font-medium text-muted-foreground">{t.detailSubjects}</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {memory.subjectRefs.map((ref) => (
                  <CopyValue
                    key={ref}
                    value={ref}
                    label={t.detailCopy(`${t.detailSubjects}: ${ref}`)}
                    copiedLabel={t.copied}
                    className="rounded-full border px-2 py-0.5 font-mono text-[0.66rem] text-muted-foreground hover:bg-muted/40"
                  />
                ))}
              </div>
            </div>
          )}
          {memory.tags.length > 0 && (
            <div className="mt-2 border-t pt-2">
              <p className="text-xs font-medium text-muted-foreground">{t.detailTags}</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {memory.tags.map((tag) => (
                  <CopyValue
                    key={tag}
                    value={tag}
                    label={t.detailCopy(`${t.detailTags}: ${tag}`)}
                    copiedLabel={t.copied}
                    className="rounded-full border px-2 py-0.5 text-[0.66rem] text-muted-foreground hover:bg-muted/40"
                  />
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      <div className="mt-4 space-y-3">
        {!hasActions && <Empty title={t.detailActionsUnavailable} />}
        <section className="rounded-xl border bg-card p-4">
          <h2 className="text-sm font-semibold">{t.detailDeleteMovedTitle}</h2>
          <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.detailDeleteMoved}</p>
        </section>
      </div>
    </section>
  );
}
