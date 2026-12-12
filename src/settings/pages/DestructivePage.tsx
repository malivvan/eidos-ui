// The Destructive Actions section.
//
// Every control here removes data or overwrites it beyond recovery, and every
// one of them is drawn here and nowhere else. The section opens with the policy
// it enforces, then one panel per operation: the panel owns the form, the
// popup's friction and the outcome, while the host owns what the operation does
// and what it refuses.
//
// Two frictions, one rule. A confirm-tier panel asks its question in a plain
// yes-popup (YesPopup). A challenge-tier panel asks for something only the
// record or the form itself can supply: the first five words of a memory's own
// content, the key and parameter of a behavior, or CURATE once a dry run has
// shown how many memories the apply would touch. The single-memory delete is
// the strictest of them: it reads the memory before it shows anything, and an
// id no readable surface resolves deletes nothing.

import { useState, type FormEvent } from "react";
import { Loader2, ShieldAlert } from "lucide-react";
import { ChallengePopup } from "@/components/danger/ChallengePopup";
import { NoticePopup } from "@/components/danger/NoticePopup";
import { YesPopup } from "@/components/danger/YesPopup";
import { ConfidentialityChip, MetaChip } from "@/components/chips";
import { encodeOperation, formatResult, initialValues, OperationFields, type Values } from "@/components/manage/OperationForm";
import { Empty } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  challengeFor,
  CURATE_PHRASE,
  destructiveOperations,
  dryRunCount,
  phraseFromValues,
  uuidIssue,
  type UuidIssue,
} from "@/lib/destructive";
import { useText } from "@/lib/i18n";
import type { MemoryRecord } from "@/lib/memory";
import { resultOf, type ConsoleOperation, type ConsoleSchema, type OperationRunner } from "@/lib/manage";
import { dangerApi } from "@settings/api";
import { lookupMemory, lookupOffers } from "@settings/lib/memoryLookup";
import { SETTINGS_TEXT, type BehaviorText, type ConfirmText, type CurateText, type DestructiveText } from "@settings/lib/strings";

/** What a panel reports after it ran. */
type Outcome =
  | { kind: "done"; text: string; result?: unknown }
  | { kind: "error"; message: string };

export function DestructivePage({ schema, runner }: { schema: ConsoleSchema; runner: OperationRunner }) {
  const t = useText(SETTINGS_TEXT).destructive;
  const operations = destructiveOperations(schema.operations);
  const find = (id: string) => operations.find((operation) => operation.id === id) ?? null;

  if (operations.length === 0) {
    return (
      <div className="space-y-4">
        <PolicyCard t={t} />
        <Empty title={t.none} />
      </div>
    );
  }

  const curate = find("memory.curate");
  const remove = find("behavior.remove");
  const removeParam = find("behavior.remove-param");

  return (
    <div className="space-y-4">
      <PolicyCard t={t} />
      {find("memory.delete") && <MemoryDeletePanel schema={schema} runner={runner} />}
      {curate && <CuratePanel operation={curate} runner={runner} />}
      {remove && <BehaviorPanel operation={remove} runner={runner} />}
      {removeParam && <BehaviorPanel operation={removeParam} runner={runner} />}
      {find("wm.clear") && <ConfirmPanel operation={find("wm.clear")!} runner={runner} copy={t.wm} />}
      {find("lifeboat.flush") && (
        <ConfirmPanel operation={find("lifeboat.flush")!} runner={runner} copy={t.lifeboat} />
      )}
      {find("proactive.discard_message") && (
        <ConfirmPanel operation={find("proactive.discard_message")!} runner={runner} copy={t.proactive} />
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

// ---- the shared panel furniture ------------------------------------------

function PanelHeader({
  operation,
  title,
  body,
}: {
  operation: ConsoleOperation;
  /** The page's own words; the host's label is the fallback. */
  title?: string;
  body?: string;
}) {
  return (
    <header>
      <h3 className="text-sm font-semibold">{title ?? operation.label}</h3>
      {operation.help && <p className="mt-1 max-w-prose text-xs text-muted-foreground">{operation.help}</p>}
      {body && <p className="mt-1 max-w-prose text-xs text-muted-foreground">{body}</p>}
      <p className="mt-1 font-mono text-[0.68rem] text-muted-foreground/70">{operation.id}</p>
    </header>
  );
}

function OutcomeNote({ outcome }: { outcome: Outcome | null }) {
  if (!outcome) return null;
  if (outcome.kind === "error") {
    return (
      <p role="alert" className="mt-2 rounded-lg border border-destructive/40 bg-destructive/5 p-2.5 text-xs text-destructive">
        {outcome.message}
      </p>
    );
  }
  return (
    <div aria-live="polite" className="mt-2">
      <p className="text-xs text-muted-foreground">{outcome.text}</p>
      {outcome.result !== undefined && (
        <pre className="mt-1 max-h-60 overflow-auto rounded-lg border bg-muted/40 p-2.5 text-[0.72rem] leading-relaxed whitespace-pre-wrap">
          {formatResult(outcome.result)}
        </pre>
      )}
    </div>
  );
}

/** What a panel needs from the host's schema and the page's runner. */
interface PanelProps {
  operation: ConsoleOperation;
  runner: OperationRunner;
}

// ---- delete one memory (challenge via the record's own content) -----------

/** A memory the page has read, and what it could read of it. */
interface Preview {
  id: string;
  content: string;
  /** The whole record, when a queue answered; absent for an ask-only answer. */
  record?: MemoryRecord;
}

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
  const [notice, setNotice] = useState<{
    id: string;
    reason: string;
    unavailable: boolean;
    missing: boolean;
  } | null>(null);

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
          unavailable: !offers.get && !offers.review && !offers.pending,
          missing: found.notFound === true,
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
      setOutcome({ kind: "done", text: t.deleteDone(id) });
    } catch (err) {
      setPreview(null);
      setOutcome({ kind: "error", message: `${t.deleteRefused} ${err instanceof Error ? err.message : String(err)}` });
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

      <OutcomeNote outcome={outcome} />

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
            <p>
              {notice.missing
                ? t.lookupMissing(notice.id)
                : notice.unavailable
                  ? t.lookupUnavailable
                  : t.lookupBody(notice.id)}
            </p>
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

// ---- curate: dry run first, then CURATE -----------------------------------

type Preflight =
  | { state: "idle" }
  | { state: "running" }
  | { state: "failed"; message: string }
  | { state: "ready"; count: number; importance: string; salience: string };

/**
 * Apply curation. The form's thresholds are configuration; what arms the apply
 * is the word CURATE, and only after a `dry_run: true` call has reported how
 * many memories would be touched. A dry run that fails or reports no count
 * leaves the action disarmed and nothing applied.
 */
function CuratePanel({ operation, runner }: PanelProps) {
  const t = useText(SETTINGS_TEXT);
  const copy: CurateText = t.destructive.curate;
  const [values, setValues] = useState<Values>(() => initialValues(operation));
  const [preflight, setPreflight] = useState<Preflight>({ state: "idle" });
  const [running, setRunning] = useState(false);
  const [applying, setApplying] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const args = () => encodeOperation(operation, values);

  const review = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (running) return;
    setOutcome(null);
    setPreflight({ state: "running" });
    setRunning(true);
    try {
      const answer = await runner(operation.id, { ...args(), dry_run: true });
      const result = resultOf(answer);
      const count = dryRunCount(result);
      if (count === null) {
        setPreflight({ state: "failed", message: copy.dryRunFailed });
        return;
      }
      setPreflight({
        state: "ready",
        count,
        importance: stringValue(values, "min_importance"),
        salience: stringValue(values, "min_salience"),
      });
    } catch (err) {
      setPreflight({
        state: "failed",
        message: `${copy.dryRunFailed} ${err instanceof Error ? err.message : String(err)}`,
      });
    } finally {
      setRunning(false);
    }
  };

  const apply = async () => {
    if (applying) return;
    setApplying(true);
    try {
      const answer = await runner(operation.id, { ...args(), dry_run: false });
      setPreflight({ state: "idle" });
      setOutcome({ kind: "done", text: copy.done, result: resultOf(answer) });
    } catch (err) {
      setPreflight({ state: "idle" });
      setOutcome({ kind: "error", message: err instanceof Error ? err.message : String(err) });
    } finally {
      setApplying(false);
    }
  };

  const ready = preflight.state === "ready" ? preflight : null;

  return (
    <section className="rounded-xl border border-destructive/30 bg-card p-4">
      <PanelHeader operation={operation} title={copy.title} body={copy.body} />
      <form className="mt-3 space-y-2" onSubmit={review}>
        <OperationFields
          operation={operation}
          values={values}
          t={t}
          omit={["dry_run"]}
          onChange={(name, next) => setValues((current) => ({ ...current, [name]: next }))}
        />
        <p className="max-w-prose text-[0.7rem] text-muted-foreground/80">{copy.fieldsNote}</p>
        <Button type="submit" size="sm" disabled={running || applying}>
          {running ? <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" /> : null}
          {running ? copy.dryRunRunning : copy.armLabel}
        </Button>
      </form>
      {preflight.state === "failed" && (
        <p role="alert" className="mt-2 rounded-lg border border-destructive/40 bg-destructive/5 p-2.5 text-xs text-destructive">
          {preflight.message}
        </p>
      )}
      <OutcomeNote outcome={outcome} />

      {ready && (
        <ChallengePopup
          open
          title={copy.popupTitle}
          phrase={CURATE_PHRASE}
          challengeLabel={copy.challengeLabel}
          challengeHint={copy.challengeHint}
          actionLabel={applying ? copy.applying : copy.action}
          cancelLabel={t.destructive.cancel}
          busy={applying}
          onCancel={() => setPreflight({ state: "idle" })}
          onConfirm={apply}
        >
          <div className="rounded-lg border bg-muted/20 p-3">
            <p className="text-xs font-medium text-foreground">{copy.dryRun}</p>
            <p className="mt-1 text-sm text-foreground">{copy.match(ready.count)}</p>
            <p className="mt-1 text-[0.7rem] text-muted-foreground">
              {copy.thresholds(ready.importance, ready.salience)}
            </p>
          </div>
          <p className="text-foreground">{copy.popupBody}</p>
        </ChallengePopup>
      )}
    </section>
  );
}

function stringValue(values: Values, name: string): string {
  const value = values[name];
  return typeof value === "string" ? value : "";
}

// ---- behavior removals (challenge via the form's own key) -----------------

/**
 * Remove a behavior or one of its parameters. The phrase is the form's own
 * text — the key, plus the parameter where there is one — so the operator has
 * to name the same target twice before the host is asked to drop it.
 */
function BehaviorPanel({ operation, runner }: PanelProps) {
  const t = useText(SETTINGS_TEXT);
  const copy: BehaviorText = t.destructive.behavior;
  const isParam = operation.id === "behavior.remove-param";
  const [values, setValues] = useState<Values>(() => initialValues(operation));
  const [open, setOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [missing, setMissing] = useState(false);

  const phrase = phraseFromValues(operation, values);

  const review = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (running) return;
    setOutcome(null);
    if (!phrase) {
      setMissing(true);
      return;
    }
    setMissing(false);
    setOpen(true);
  };

  const remove = async () => {
    if (running) return;
    setRunning(true);
    try {
      const answer = await runner(operation.id, encodeOperation(operation, values));
      setOpen(false);
      setOutcome({ kind: "done", text: copy.done, result: resultOf(answer) });
    } catch (err) {
      setOpen(false);
      setOutcome({ kind: "error", message: err instanceof Error ? err.message : String(err) });
    } finally {
      setRunning(false);
    }
  };

  return (
    <section className="rounded-xl border border-destructive/30 bg-card p-4">
      <PanelHeader operation={operation} title={copy.title} body={copy.body} />
      <form className="mt-3 space-y-2" onSubmit={review}>
        <OperationFields
          operation={operation}
          values={values}
          t={t}
          onChange={(name, next) => {
            setValues((current) => ({ ...current, [name]: next }));
            if (missing) setMissing(false);
          }}
        />
        {missing && (
          <p role="alert" className="text-xs text-destructive">
            {t.destructive.fieldsRequired}
          </p>
        )}
        <Button type="submit" size="sm" disabled={running}>
          {copy.armLabel}
        </Button>
      </form>
      <OutcomeNote outcome={outcome} />

      <ChallengePopup
        open={open}
        title={isParam ? copy.paramPopupTitle : copy.popupTitle}
        phrase={phrase}
        challengeLabel={copy.challengeLabel}
        challengeHint={copy.challengeHint}
        actionLabel={isParam ? copy.paramAction : copy.action}
        cancelLabel={t.destructive.cancel}
        busy={running}
        onCancel={() => setOpen(false)}
        onConfirm={remove}
      >
        <p className="text-foreground">{isParam ? copy.paramPopupBody : copy.popupBody}</p>
      </ChallengePopup>
    </section>
  );
}

// ---- confirm-tier panels --------------------------------------------------

/** A destructive action whose blast radius earns one plain yes-popup. */
function ConfirmPanel({ operation, runner, copy }: PanelProps & { copy: ConfirmText }) {
  const t = useText(SETTINGS_TEXT);
  const [values, setValues] = useState<Values>(() => initialValues(operation));
  const [open, setOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const confirm = async () => {
    if (running) return;
    setRunning(true);
    try {
      const answer = await runner(operation.id, encodeOperation(operation, values));
      setOpen(false);
      setOutcome({ kind: "done", text: copy.done, result: resultOf(answer) });
    } catch (err) {
      setOpen(false);
      setOutcome({ kind: "error", message: err instanceof Error ? err.message : String(err) });
    } finally {
      setRunning(false);
    }
  };

  return (
    <section className="rounded-xl border border-destructive/30 bg-card p-4">
      <PanelHeader operation={operation} title={copy.title} body={copy.body} />
      <form
        className="mt-3 space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!running) setOpen(true);
        }}
      >
        <OperationFields
          operation={operation}
          values={values}
          t={t}
          onChange={(name, next) => setValues((current) => ({ ...current, [name]: next }))}
        />
        <Button type="submit" size="sm" disabled={running}>
          {copy.armLabel}
        </Button>
      </form>
      <OutcomeNote outcome={outcome} />

      <YesPopup
        open={open}
        title={copy.popupTitle}
        confirmLabel={copy.confirmLabel}
        cancelLabel={t.destructive.cancel}
        busy={running}
        onCancel={() => setOpen(false)}
        onConfirm={confirm}
      >
        <p className="text-foreground">{copy.warning}</p>
      </YesPopup>
    </section>
  );
}
