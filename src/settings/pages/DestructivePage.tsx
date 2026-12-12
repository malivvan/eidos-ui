// The Destructive Actions section.
//
// Every control here removes data or overwrites it beyond recovery, and every
// one of them is drawn here and nowhere else. The section opens with the policy
// it enforces, then one panel per operation: the panel owns the form, the
// popup's friction and the outcome, while the host owns what the operation does
// and what it refuses.
//
// The single-memory delete is the section's strictest flow. It reads the memory
// first (there is no read-by-id route, so lib/memoryLookup tries the two queues
// and the ask surface), shows the record verbatim, and only then asks for a
// phrase taken from that record's own content. Nothing is deleted until the
// phrase matches; a lookup that resolves nothing deletes nothing.

import { useState, type FormEvent } from "react";
import { Loader2, ShieldAlert } from "lucide-react";
import { ChallengePopup } from "@/components/danger/ChallengePopup";
import { NoticePopup } from "@/components/danger/NoticePopup";
import { ConfidentialityChip, MetaChip } from "@/components/chips";
import { Empty } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { challengeFor, destructiveOperations, uuidIssue, type UuidIssue } from "@/lib/destructive";
import { useText } from "@/lib/i18n";
import type { MemoryRecord } from "@/lib/memory";
import { resultOf, type ConsoleSchema, type OperationRunner } from "@/lib/manage";
import { dangerApi } from "@settings/api";
import { lookupMemory, lookupOffers } from "@settings/lib/memoryLookup";
import { SETTINGS_TEXT, type DestructiveText } from "@settings/lib/strings";

export function DestructivePage({ schema, runner }: { schema: ConsoleSchema; runner: OperationRunner }) {
  const t = useText(SETTINGS_TEXT).destructive;
  const operations = destructiveOperations(schema.operations);
  const offered = (id: string) => operations.some((operation) => operation.id === id);

  return (
    <div className="space-y-4">
      <PolicyCard t={t} />
      {operations.length === 0 ? (
        <Empty title={t.none} />
      ) : (
        <>
          {offered("memory.delete") && <MemoryDeletePanel schema={schema} runner={runner} />}
        </>
      )}
    </div>
  );
}

/** Why these controls live here, and what the two levels of friction mean. */
function PolicyCard({ t }: { t: DestructiveText }) {
  return (
    <section className="rounded-xl border bg-card p-4">
      <h3 className="flex items-center gap-1.5 text-sm font-semibold">
        <ShieldAlert aria-hidden className="size-4 text-destructive" />
        {t.policyTitle}
      </h3>
      <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.policyBody}</p>
      <p className="mt-3 text-xs font-medium">{t.tiersTitle}</p>
      <dl className="mt-1 grid gap-2 sm:grid-cols-2">
        <div className="rounded-lg border bg-muted/20 p-2">
          <dt className="text-xs font-medium">{t.tierConfirmName}</dt>
          <dd className="mt-0.5 text-[0.7rem] text-muted-foreground">{t.tierConfirm}</dd>
        </div>
        <div className="rounded-lg border bg-muted/20 p-2">
          <dt className="text-xs font-medium">{t.tierChallengeName}</dt>
          <dd className="mt-0.5 text-[0.7rem] text-muted-foreground">{t.tierChallenge}</dd>
        </div>
      </dl>
      <p className="mt-3 max-w-prose text-[0.7rem] text-muted-foreground/80">{t.policyNote}</p>
    </section>
  );
}

/** A memory the page has read, and what it could read of it. */
interface Preview {
  id: string;
  content: string;
  /** The whole record, when a queue answered; absent for an ask-only answer. */
  record?: MemoryRecord;
}

type Outcome = { kind: "deleted"; id: string } | { kind: "error"; message: string };

/**
 * Delete one memory by id. The flow is deliberately three steps — read, show,
 * arm — so an id typed by hand can never become a deletion the operator has not
 * seen: the popup draws the record, and the phrase it asks for comes from that
 * record's own text.
 */
function MemoryDeletePanel({ schema, runner }: { schema: ConsoleSchema; runner: OperationRunner }) {
  const t = useText(SETTINGS_TEXT).destructive;
  const [typed, setTyped] = useState("");
  const [issue, setIssue] = useState<UuidIssue>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [notice, setNotice] = useState<{ id: string; reason: string; unavailable: boolean } | null>(null);

  const review = async (id: string) => {
    setBusy(true);
    setOutcome(null);
    const offers = lookupOffers(schema);
    try {
      const found = await lookupMemory(id, {
        run: runner,
        offer: offers,
        ask: (q, signal) => dangerApi.ask(q, signal),
      });
      if (found.memory) {
        setPreview({ id: found.memory.id, content: found.memory.content, record: found.memory });
      } else if (found.content !== undefined) {
        setPreview({ id, content: found.content });
      } else {
        setNotice({
          id,
          reason: found.reason ?? "",
          unavailable: !offers.review && !offers.pending,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const problem = uuidIssue(typed);
    setIssue(problem);
    setOutcome(null);
    if (problem) return;
    void review(typed.trim());
  };

  const remove = async () => {
    if (!preview || deleting) return;
    const id = preview.id;
    setDeleting(true);
    try {
      const answer = await runner("memory.delete", { id });
      resultOf(answer);
      setPreview(null);
      setTyped("");
      setIssue(null);
      setOutcome({ kind: "deleted", id });
    } catch (err) {
      setPreview(null);
      setOutcome({ kind: "error", message: err instanceof Error ? err.message : String(err) });
    } finally {
      setDeleting(false);
    }
  };

  const challenge = preview ? challengeFor(preview.content, preview.id) : null;

  return (
    <section className="rounded-xl border border-destructive/30 bg-card p-4">
      <header>
        <h3 className="text-sm font-semibold">{t.deleteTitle}</h3>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.deleteBody}</p>
      </header>
      <form className="mt-3 space-y-2" onSubmit={submit} noValidate>
        <label className="block max-w-xl">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">{t.deleteIdLabel}</span>
          <Input
            value={typed}
            onChange={(event) => {
              setTyped(event.target.value);
              if (issue) setIssue(null);
            }}
            placeholder={t.deleteIdPlaceholder}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={issue === "format"}
            aria-describedby="memory-delete-id-help"
            className="font-mono"
          />
          <span id="memory-delete-id-help" className="mt-1 block text-[0.68rem] text-muted-foreground/80">
            {t.deleteIdHelp}
          </span>
        </label>
        {issue && (
          <p role="alert" className="text-xs text-destructive">
            {issue === "empty" ? t.deleteIdEmpty : t.deleteIdFormat}
          </p>
        )}
        <Button type="submit" size="sm" disabled={busy || deleting}>
          {busy ? <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" /> : null}
          {busy ? t.deleteReviewing : t.deleteReview}
        </Button>
      </form>

      <div aria-live="polite" className="mt-3">
        {outcome?.kind === "deleted" && <p className="text-xs text-muted-foreground">{t.deleteDone(outcome.id)}</p>}
      </div>
      {outcome?.kind === "error" && (
        <p role="alert" className="mt-2 rounded-lg border border-destructive/40 bg-destructive/5 p-2.5 text-xs text-destructive">
          {t.deleteRefused} {outcome.message}
        </p>
      )}

      {challenge && preview && (
        <ChallengePopup
          open
          title={t.deletePopupTitle}
          phrase={challenge.phrase}
          challengeLabel={challengeLabel(t, challenge.kind)}
          challengeHint={challengeHint(t, challenge.kind)}
          actionLabel={deleting ? t.deleteDeleting : t.deleteAction}
          cancelLabel={t.cancel}
          busy={deleting}
          onCancel={() => setPreview(null)}
          onConfirm={remove}
        >
          <RecordPreview preview={preview} t={t} />
          <p className="text-foreground">{t.deletePopupBody}</p>
        </ChallengePopup>
      )}

      <NoticePopup
        open={notice !== null}
        title={t.lookupTitle}
        closeLabel={t.close}
        onClose={() => setNotice(null)}
      >
        {notice && (
          <>
            <p>{notice.unavailable ? t.lookupUnavailable : t.lookupBody(notice.id)}</p>
            {notice.reason && <p className="font-mono text-[0.7rem]">{notice.reason}</p>}
          </>
        )}
      </NoticePopup>
    </section>
  );
}

/** The record as the page read it, verbatim, with every mark a memory carries. */
function RecordPreview({ preview, t }: { preview: Preview; t: DestructiveText }) {
  const record = preview.record;
  return (
    <div className="rounded-lg border bg-muted/20 p-3">
      <p className="text-xs font-medium text-foreground">{t.deletePreviewTitle}</p>
      <p className="mt-1 whitespace-pre-wrap text-sm text-foreground [overflow-wrap:anywhere]">
        {preview.content || t.deleteContentEmpty}
      </p>
      {record ? (
        <>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {record.type && <MetaChip>{t.deleteType}: {record.type}</MetaChip>}
            {record.importance && <MetaChip>{t.deleteImportance}: {record.importance}</MetaChip>}
            <ConfidentialityChip
              value={record.confidentiality}
              explicitConsentRequired={record.explicitConsentRequired}
            />
          </div>
          {record.tags.length > 0 && (
            <p className="mt-2 text-[0.7rem] text-muted-foreground">
              {t.deleteTags}: {record.tags.join(", ")}
            </p>
          )}
        </>
      ) : (
        <p className="mt-2 text-[0.7rem] text-muted-foreground">{t.deleteContentOnly}</p>
      )}
      <p className="mt-2 font-mono text-[0.68rem] text-muted-foreground [overflow-wrap:anywhere]">{preview.id}</p>
    </div>
  );
}

function challengeLabel(t: DestructiveText, kind: "prefix" | "whole" | "id"): string {
  if (kind === "id") return t.deleteChallengeId;
  if (kind === "whole") return t.deleteChallengeWhole;
  return t.deleteChallengePrefix;
}

function challengeHint(t: DestructiveText, kind: "prefix" | "whole" | "id"): string {
  if (kind === "id") return t.deleteHintId;
  if (kind === "whole") return t.deleteHintWhole;
  return t.deleteHintPrefix;
}
