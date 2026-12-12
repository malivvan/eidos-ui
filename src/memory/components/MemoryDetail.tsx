import { useState, type ReactNode } from "react";
import { ArrowLeft, Check, Copy } from "lucide-react";
import { OperationForm } from "@/components/manage/OperationForm";
import { ConfidentialityChip, MetaChip } from "@/components/chips";
import { Empty } from "@/components/page";
import { Button } from "@/components/ui/button";
import { formatTimestamp, shortId } from "@/lib/classification";
import { useLang, useText } from "@/lib/i18n";
import type { MemoryHit } from "@/lib/memory";
import { MEMORY_TEXT, memoryImportanceName, memoryTierName, memoryTypeName } from "@memory/lib/strings";
import type { MemoryData } from "@memory/lib/useMemoryData";

function Field({ label, children }: { label: string; children?: ReactNode }) {
  if (children === undefined || children === null || children === "") return null;
  return (
    <div className="flex gap-3 py-1 text-sm">
      <dt className="w-36 shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 flex-1 [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

/** One memory's full exposed record, with its explicit edit/classify/delete actions. */
export function MemoryDetail({ memory, data, onBack }: { memory: MemoryHit; data: MemoryData; onBack: () => void }) {
  const t = useText(MEMORY_TEXT);
  const lang = useLang();
  const update = data.operations.find((operation) => operation.id === "memory.update") ?? null;
  const classify = data.classify;
  const hasActions = !!update || !!classify;
  const [copied, setCopied] = useState(false);
  const copyId = () => {
    navigator.clipboard?.writeText(memory.id).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      },
      () => undefined,
    );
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

      <section className="mt-4 rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">{t.detailContent}</h2>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">
          {memory.content || "—"}
        </p>
      </section>

      <section className="mt-4 rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">{t.detailProvenance}</h2>
        <dl className="mt-2 divide-y divide-border/60">
          <Field label={t.detailType}>{memoryTypeName(t, memory.type)}</Field>
          <Field label={t.detailTier}>{memoryTierName(t, memory.tier)}</Field>
          <Field label={t.detailImportance}>{memoryImportanceName(t, memory.importance)}</Field>
          <Field label={t.detailSalience}>{memory.salienceScore.toFixed(2)}</Field>
          <Field label={t.detailEmotional}>{memory.emotionalWeight.toFixed(2)}</Field>
          <Field label={t.detailTimestamp}>
            <time dateTime={memory.timestamp || undefined}>{formatTimestamp(lang, memory.timestamp) || "—"}</time>
          </Field>
          <Field label={t.detailSource}>{t.sources[memory.source]}</Field>
          <Field label={t.detailConfidentiality}>
            <ConfidentialityChip
              value={memory.confidentiality}
              explicitConsentRequired={memory.explicitConsentRequired}
            />
          </Field>
          <Field label={t.detailExplicitConsent}>{memory.explicitConsentRequired ? t.yes : t.no}</Field>
          {memory.grade && <Field label={t.detailGrade}>{memory.grade}{memory.gradeWhy ? ` · ${memory.gradeWhy}` : ""}</Field>}
          {memory.authorId && <Field label={t.detailAuthor}><span className="font-mono text-xs">{memory.authorId}</span></Field>}
          <Field label={t.detailId}><span className="font-mono text-xs">{memory.id}</span></Field>
        </dl>
        {memory.subjectRefs.length > 0 && (
          <div className="mt-2 border-t pt-2">
            <p className="text-xs font-medium text-muted-foreground">{t.detailSubjects}</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {memory.subjectRefs.map((ref) => (
                <span key={ref} className="rounded-full border px-2 py-0.5 font-mono text-[0.66rem] text-muted-foreground">
                  {ref}
                </span>
              ))}
            </div>
          </div>
        )}
        {memory.tags.length > 0 && (
          <div className="mt-2 border-t pt-2">
            <p className="text-xs font-medium text-muted-foreground">{t.detailTags}</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {memory.tags.map((tag) => (
                <span key={tag} className="rounded-full border px-2 py-0.5 text-[0.66rem] text-muted-foreground">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      <div className="mt-4 space-y-3">
        {!hasActions && <Empty title={t.detailActionsUnavailable} />}
        {update && (
          <section className="rounded-xl border bg-card p-4">
            <h2 className="text-sm font-semibold">{t.detailEditTitle}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{t.detailEditDescription}</p>
            <div className="mt-3">
              <OperationForm
                key={`update-${memory.id}`}
                operation={update}
                runner={data.runner}
                t={t}
                defaults={{ id: memory.id, content: memory.content, tags: memory.tags.join(", ") }}
                onResult={() => data.reload()}
              />
            </div>
          </section>
        )}
        {classify && (
          <section className="rounded-xl border bg-card p-4">
            <h2 className="text-sm font-semibold">{t.detailClassifyTitle}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{t.detailClassifyDescription}</p>
            <div className="mt-3">
              <OperationForm
                key={`classify-${memory.id}`}
                operation={classify}
                runner={data.runner}
                t={t}
                defaults={{
                  id: memory.id,
                  confidentiality: String(memory.confidentiality),
                  subject_refs: memory.subjectRefs.join(", "),
                  explicit_consent_required: memory.explicitConsentRequired,
                }}
                onResult={() => data.reload()}
              />
            </div>
          </section>
        )}
        <section className="rounded-xl border bg-card p-4">
          <h2 className="text-sm font-semibold">{t.detailCopyUuid}</h2>
          <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.detailDeleteMoved}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={copyId}>
              {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
              {copied ? t.copied : t.detailCopyUuid}
            </Button>
            <span aria-live="polite" className="text-xs text-muted-foreground">
              {copied ? t.copied : ""}
            </span>
          </div>
        </section>
      </div>
    </section>
  );
}
