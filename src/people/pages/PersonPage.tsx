import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, Check, ExternalLink, HelpCircle, Loader2, Lock } from "lucide-react";
import { Link, useNavigate } from "react-router";
import {
  AuthorityChip,
  ConfidentialityChip,
  ConsentVerdictChip,
  GatedChip,
  KindChip,
  ProposedNameChip,
  TypeChip,
} from "@/components/chips";
import { Empty, Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  classify,
  contentNeedsExpansion,
  currentLevel,
  formatTimestamp,
  levelValue,
  parseSubjects,
  shortId,
  subjectText,
  type ReviewMemory,
} from "@/lib/classification";
import { CLASSIFICATION_LEVELS, confidentialityName } from "@/lib/confidentiality";
import { useLang, useText } from "@/lib/i18n";
import {
  INTERPERSONAL_KINDS,
  acceptInterpersonal,
  authorityOf,
  companionMaySelfAccept,
  consentsFor,
  formatTrust,
  isProposedName,
  memoriesFor,
  mergeCandidates,
  mergePerson,
  operatorGated,
  rejectInterpersonal,
  removeInterpersonal,
  setInterpersonal,
  type InterpersonalEdge,
  type PersonRow,
} from "@/lib/people";
import { kindName } from "@/lib/peopleText";
import { cn } from "@/lib/utils";
import { PEOPLE_TEXT } from "@people/lib/strings";
import type { PeopleData } from "@people/lib/usePeopleData";
import { usePersonGraph } from "@people/lib/usePersonGraph";

function message(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function Note({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "bad" }) {
  return (
    <p
      className={cn(
        "mt-2 rounded-lg border px-3 py-2 text-sm",
        tone === "bad"
          ? "border-destructive/40 bg-destructive/5 text-destructive"
          : "border-dashed text-muted-foreground",
      )}
    >
      {children}
    </p>
  );
}

function BackLink() {
  const t = useText(PEOPLE_TEXT);
  return (
    <Link
      to="./"
      className="inline-flex items-center gap-1 text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      <ArrowLeft aria-hidden className="size-3.5" />
      {t.backToRoster}
    </Link>
  );
}

/** One interpersonal edge, with the operator's kind/trust controls and its provenance. */
function EdgeEditor({ edge, row, data }: { edge: InterpersonalEdge; row: PersonRow; data: PeopleData }) {
  const t = useText(PEOPLE_TEXT);
  const lang = useLang();
  const [kind, setKind] = useState(edge.kind);
  const [trust, setTrust] = useState(edge.trust.toFixed(2));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const inFlight = useRef(false);

  const other = edge.a === row.profileId ? edge.b : edge.a;
  const otherRow = data.rows.find((candidate) => candidate.profileId === other);
  const otherKey = otherRow?.key ?? `profile:${other}`;

  const runAction = (action: () => Promise<unknown>) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    action()
      .then(() => {
        setNotice(t.saved);
        data.reload();
      })
      .catch((err: unknown) => setError(message(err)))
      .finally(() => {
        inFlight.current = false;
        setBusy(false);
      });
  };

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = Number(trust);
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      setError(t.trustInvalid);
      return;
    }
    runAction(() => setInterpersonal(data.runner, { a: edge.a, b: edge.b, kind, trust: value }));
  };

  return (
    <article className="rounded-xl border bg-card p-4">
      <header className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <Link
            to={`./?id=${encodeURIComponent(otherKey)}`}
            className="font-medium underline decoration-transparent underline-offset-2 outline-none transition-colors hover:text-primary hover:decoration-primary/40 focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            {otherRow?.name ?? other}
          </Link>
          <KindChip kind={edge.kind} />
          <AuthorityChip authority={authorityOf(edge)} />
          {operatorGated(edge) && <GatedChip />}
        </div>
        <time
          dateTime={edge.updatedAt || undefined}
          title={t.createdUnavailable}
          className="shrink-0 text-[0.68rem] text-muted-foreground"
        >
          {t.updatedLabel}: {formatTimestamp(lang, edge.updatedAt) || "—"}
        </time>
      </header>

      <form className="mt-2 grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_7rem_auto]" onSubmit={save}>
        <label className="block min-w-0">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">{t.kindLabel}</span>
          <Select value={kind} onValueChange={setKind} disabled={busy}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {INTERPERSONAL_KINDS.map((value) => (
                <SelectItem key={value} value={value}>
                  {kindName(lang, value)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <label className="block min-w-0">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">{t.trustLabel}</span>
          <Input
            type="number"
            min="0"
            max="1"
            step="0.05"
            value={trust}
            onChange={(event) => setTrust(event.target.value)}
            disabled={busy}
          />
        </label>
        <Button type="submit" size="sm" disabled={busy}>
          {busy ? <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" /> : <Check aria-hidden />}
          {busy ? t.declaring : t.declareUpdate}
        </Button>
      </form>

      <p className="mt-1 text-[0.68rem] text-muted-foreground">{t.operatorDeclareNote}</p>
      {edge.pending && <p className="mt-1 text-[0.68rem] text-authority-pending-ink">{t.pendingNote}</p>}
      {companionMaySelfAccept(edge) && <p className="mt-1 text-[0.68rem] text-muted-foreground">{t.lowStakesNote}</p>}

      <div className="mt-2 flex flex-wrap gap-1.5">
        {edge.pending && (
          <Button
            type="button"
            size="sm"
            disabled={busy}
            onClick={() => runAction(() => acceptInterpersonal(data.runner, edge.a, edge.b))}
          >
            {t.accept}
          </Button>
        )}
        {edge.pending && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => {
              if (window.confirm(t.confirmReject)) {
                runAction(() => rejectInterpersonal(data.runner, edge.a, edge.b));
              }
            }}
          >
            {t.reject}
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={busy}
          onClick={() => {
            if (window.confirm(t.confirmRemove)) {
              runAction(() => removeInterpersonal(data.runner, edge.a, edge.b));
            }
          }}
        >
          {t.remove}
        </Button>
      </div>

      {error && <p className="mt-2 rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-xs text-destructive">{error}</p>}
      {notice && <p role="status" className="mt-2 text-xs text-muted-foreground">{notice}</p>}
    </article>
  );
}

/** A new operator-declared edge, keyed to this person's profile id. */
function AddRelationship({ row, data }: { row: PersonRow; data: PeopleData }) {
  const t = useText(PEOPLE_TEXT);
  const lang = useLang();
  const listId = useId();
  const [other, setOther] = useState("");
  const [kind, setKind] = useState("friend");
  const [trust, setTrust] = useState("0.50");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const inFlight = useRef(false);

  if (!row.profileId) {
    return (
      <p className="mt-3 rounded-lg border border-dashed px-3 py-2 text-sm text-muted-foreground">
        {t.addRelationshipUnavailable}
      </p>
    );
  }
  const profileId = row.profileId;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlight.current) return;
    const target = other.trim();
    const value = Number(trust);
    if (!target || target === profileId) {
      setError(t.otherPersonRequired);
      return;
    }
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      setError(t.trustInvalid);
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    setInterpersonal(data.runner, { a: profileId, b: target, kind, trust: value })
      .then(() => {
        setNotice(t.saved);
        setOther("");
        data.reload();
      })
      .catch((err: unknown) => setError(message(err)))
      .finally(() => {
        inFlight.current = false;
        setBusy(false);
      });
  };

  return (
    <form className="mt-3 rounded-xl border bg-card p-3" onSubmit={submit}>
      <h3 className="text-sm font-semibold">{t.addRelationshipTitle}</h3>
      <p className="mt-0.5 text-xs text-muted-foreground">{t.addRelationshipDescription}</p>
      <div className="mt-2 grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_10rem_7rem_auto]">
        <label className="block min-w-0">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">{t.otherPerson}</span>
          <Input
            value={other}
            onChange={(event) => setOther(event.target.value)}
            list={listId}
            placeholder={t.otherPersonPlaceholder}
            autoComplete="off"
            disabled={busy}
          />
          <datalist id={listId}>
            {data.rows
              .filter((candidate) => candidate.profileId && candidate.profileId !== profileId)
              .map((candidate) => (
                <option key={candidate.key} value={candidate.profileId ?? ""}>
                  {candidate.name}
                </option>
              ))}
          </datalist>
        </label>
        <label className="block min-w-0">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">{t.kindLabel}</span>
          <Select value={kind} onValueChange={setKind} disabled={busy}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {INTERPERSONAL_KINDS.map((value) => (
                <SelectItem key={value} value={value}>
                  {kindName(lang, value)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <label className="block min-w-0">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">{t.trustLabel}</span>
          <Input
            type="number"
            min="0"
            max="1"
            step="0.05"
            value={trust}
            onChange={(event) => setTrust(event.target.value)}
            disabled={busy}
          />
        </label>
        <Button type="submit" size="sm" disabled={busy}>
          {busy ? <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" /> : <Check aria-hidden />}
          {t.declare}
        </Button>
      </div>
      {error && <p className="mt-2 rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-xs text-destructive">{error}</p>}
      {notice && <p role="status" className="mt-2 text-xs text-muted-foreground">{notice}</p>}
    </form>
  );
}

/** One memory from the review queue, with the reference-correction form. */
function MemoryCard({ memory, data }: { memory: ReviewMemory; data: PeopleData }) {
  const t = useText(PEOPLE_TEXT);
  const lang = useLang();
  const [expanded, setExpanded] = useState(false);
  const [open, setOpen] = useState(false);
  const [levelChoice, setLevelChoice] = useState(() => currentLevel(memory));
  const [subjects, setSubjects] = useState(() => subjectText(memory.subjectRefs));
  const [consent, setConsent] = useState(memory.explicitConsentRequired);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const inFlight = useRef(false);
  const long = contentNeedsExpansion(memory.content);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlight.current) return;
    const value = levelValue(levelChoice);
    if (value === undefined) {
      setError(t.referenceLevelRequired);
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    classify(
      {
        id: memory.id,
        confidentiality: value,
        subjectRefs: parseSubjects(subjects),
        explicitConsentRequired: consent,
      },
      {},
      data.runner,
    )
      .then(() => {
        setNotice(t.referenceSaved);
        data.reload();
      })
      .catch((err: unknown) => setError(message(err)))
      .finally(() => {
        inFlight.current = false;
        setBusy(false);
      });
  };

  return (
    <article className="rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <time dateTime={memory.timestamp || undefined}>{formatTimestamp(lang, memory.timestamp) || "—"}</time>
        <ConfidentialityChip
          value={memory.confidentiality}
          explicitConsentRequired={memory.explicitConsentRequired}
        />
        {memory.type && <span className="font-mono text-[0.66rem]">{memory.type}</span>}
        <span className="font-mono text-[0.66rem]" title={memory.id}>#{shortId(memory.id)}</span>
      </div>
      <p className={cn("mt-2 whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]", long && !expanded && "line-clamp-4")}>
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
      {memory.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {memory.tags.map((tag) => (
            <span key={tag} className="rounded-full border px-2 py-0.5 text-[0.62rem] text-muted-foreground">
              {tag}
            </span>
          ))}
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-2"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {t.correctReferences}
      </Button>

      {open && (
        <form className="mt-2 grid gap-2 rounded-lg border bg-muted/20 p-2 sm:grid-cols-[10rem_minmax(0,1fr)_auto]" onSubmit={submit}>
          <label className="block min-w-0">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">{t.referencesLevel}</span>
            <Select value={levelChoice} onValueChange={setLevelChoice} disabled={busy}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t.referencesLevel} />
              </SelectTrigger>
              <SelectContent>
                {CLASSIFICATION_LEVELS.map((level) => (
                  <SelectItem key={level.key} value={String(level.value)}>
                    {`${confidentialityName(lang, level.value)} · ${level.value}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <label className="block min-w-0">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">{t.referencesPeople}</span>
            <Input value={subjects} onChange={(event) => setSubjects(event.target.value)} disabled={busy} />
          </label>
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex items-center gap-2 pb-1 text-xs text-muted-foreground">
              <Switch checked={consent} onCheckedChange={setConsent} disabled={busy} aria-label={t.referencesConsent} />
              {t.referencesConsent}
            </label>
            <Button type="submit" size="sm" disabled={busy}>
              {busy ? <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" /> : <Check aria-hidden />}
              {busy ? t.savingReferences : t.saveReferences}
            </Button>
          </div>
        </form>
      )}
      {error && <p className="mt-2 rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-xs text-destructive">{error}</p>}
      {notice && <p role="status" className="mt-2 text-xs text-muted-foreground">{notice}</p>}
    </article>
  );
}

/** Fold this profile into another person, then open the survivor. */
function MergePerson({ row, data }: { row: PersonRow; data: PeopleData }) {
  const t = useText(PEOPLE_TEXT);
  const navigate = useNavigate();
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  if (!row.profileId) return <Note>{t.mergeUnavailable}</Note>;
  const fromProfile = row.profileId;
  const candidates = mergeCandidates(data.rows).filter((candidate) => candidate.profileId !== fromProfile);
  if (candidates.length === 0) return <Note>{t.mergeNoTargets}</Note>;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlight.current) return;
    const targetRow = candidates.find((candidate) => candidate.profileId === target);
    if (!targetRow || !targetRow.profileId) {
      setError(t.mergeChooseTarget);
      return;
    }
    if (!window.confirm(t.mergeConfirm(row.name, targetRow.name))) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    mergePerson(data.runner, fromProfile, targetRow.profileId)
      .then(() => {
        data.reload();
        navigate(`?id=${encodeURIComponent(targetRow.key)}`, { replace: true });
      })
      .catch((err: unknown) => setError(message(err)))
      .finally(() => {
        inFlight.current = false;
        setBusy(false);
      });
  };

  return (
    <form className="mt-3 rounded-xl border bg-card p-3" onSubmit={submit}>
      <label className="block min-w-0">
        <span className="mb-1 block text-xs font-medium text-muted-foreground">{t.mergeTarget}</span>
        <Select value={target} onValueChange={setTarget} disabled={busy}>
          <SelectTrigger className="w-full sm:max-w-md">
            <SelectValue placeholder={t.mergeTargetPlaceholder} />
          </SelectTrigger>
          <SelectContent>
            {candidates.map((candidate) => (
              <SelectItem key={candidate.key} value={candidate.profileId ?? candidate.key}>
                {candidate.name} · {candidate.profileId ?? candidate.key}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </label>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button type="submit" size="sm" variant="outline" disabled={busy || !target}>
          {busy ? <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" /> : <Check aria-hidden />}
          {busy ? t.merging : t.mergeAction}
        </Button>
        {error && <span role="alert" className="text-xs text-destructive">{error}</span>}
      </div>
    </form>
  );
}

/** What a person's page draws: identity, trust edges, consent, memories, graph relations. */
export function PersonPage({ id, data }: { id: string; data: PeopleData }) {
  const t = useText(PEOPLE_TEXT);
  const lang = useLang();
  const row = data.rows.find((candidate) => candidate.key === id) ?? null;
  const graph = usePersonGraph(row?.nodeId ?? null);
  const records = consentsFor(data.consents, row?.profileId ?? null);
  const memories = memoriesFor(data.memories, row?.profileId ?? null, row?.nodeId ?? null);

  if (!row) {
    return (
      <Page className="max-w-6xl">
        <BackLink />
        <div className="mt-4">
          <Empty title={data.loading ? t.loading : t.loadError}>{data.loading ? undefined : id}</Empty>
        </div>
      </Page>
    );
  }

  const outGroups = graph.entity?.out ?? [];
  const inGroups = graph.entity?.in ?? [];
  const outCount = outGroups.reduce((total, group) => total + group.edges.length, 0);
  const inCount = inGroups.reduce((total, group) => total + group.edges.length, 0);
  const nameOf = (profileId: string) => data.rows.find((candidate) => candidate.profileId === profileId)?.name ?? profileId;

  return (
    <Page className="max-w-6xl">
      <header>
        <BackLink />
        <div className="mt-2 flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">{row.name}</h1>
              {row.type && <TypeChip type={row.type} />}
              <AuthorityChip authority={row.authority} />
              {row.gated && <GatedChip />}
              {isProposedName(row.name) && <ProposedNameChip />}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {row.kinds.length > 0 ? row.kinds.map((kind) => kindName(lang, kind)).join(" · ") : "—"}
              {" · "}
              {t.trustLabel} {formatTrust(row.currentTrust)}
              {row.maxTrust !== null && row.currentTrust !== null && row.maxTrust !== row.currentTrust && (
                <> ({t.trustMax(formatTrust(row.maxTrust))})</>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <span className="rounded-full border px-2.5 py-0.5 text-xs tabular-nums text-muted-foreground">
              {row.edges.length} {t.colEdges.toLowerCase()}
            </span>
            {row.pendingCount > 0 && (
              <span className="rounded-full border border-authority-pending/40 bg-authority-pending-soft px-2.5 py-0.5 text-xs tabular-nums text-authority-pending-ink">
                {t.pendingCount(row.pendingCount)}
              </span>
            )}
          </div>
        </div>
      </header>

      <section className="mt-6 rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">{t.identityTitle}</h2>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <label className="block min-w-0">
            <span className="mb-1 flex items-center gap-1 text-xs font-medium text-muted-foreground">
              {t.nameLabel}
              <span title={t.nameEditUnavailable}><Lock aria-hidden className="size-3" /></span>
            </span>
            <Input value={row.name} readOnly disabled aria-describedby="person-name-note" className="bg-muted/40" />
          </label>
          <dl className="grid gap-1 text-xs">
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-muted-foreground">{t.profileIdLabel}</dt>
              <dd className="min-w-0 font-mono [overflow-wrap:anywhere]">{row.profileId ?? "—"}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-muted-foreground">{t.nodeIdLabel}</dt>
              <dd className="min-w-0 font-mono [overflow-wrap:anywhere]">{row.nodeId ?? "—"}</dd>
            </div>
          </dl>
        </div>
        <p id="person-name-note" className="mt-2 text-xs text-muted-foreground">{t.nameEditUnavailable}</p>
        {!row.nodeId && <Note>{t.notInGraph}</Note>}
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-semibold">{t.mergeTitle}</h2>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.mergeDescription}</p>
        <MergePerson row={row} data={data} />
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-semibold">{t.relationshipsTitle}</h2>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.relationshipsDescription}</p>
        {!row.profileId ? (
          <Note>{t.noProfileId}</Note>
        ) : row.edges.length === 0 ? (
          <Note>{t.noRelationships}</Note>
        ) : (
          <div className="mt-3 space-y-3">
            {row.edges.map((edge) => (
              <EdgeEditor key={`${edge.a}|${edge.b}`} edge={edge} row={row} data={data} />
            ))}
          </div>
        )}
        <AddRelationship row={row} data={data} />
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-semibold">{t.consentTitle}</h2>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.consentDescription}</p>
        {data.errors.consents && (
          <Note tone="bad">
            {t.consentsUnavailable}: {data.errors.consents}
          </Note>
        )}
        {records.length === 0 ? (
          <Note>{t.noConsents}</Note>
        ) : (
          <ul className="mt-3 divide-y rounded-xl border bg-card">
            {records.map((record) => {
              const isSubject = record.subject === row.profileId;
              const other = isSubject ? record.listener : record.subject;
              return (
                <li key={record.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="font-medium">{nameOf(other)}</span>
                    <span className="text-muted-foreground">
                      {" "}
                      {isSubject ? t.consentMayBeToldAbout : t.consentAllowsPerson}
                    </span>{" "}
                    <code className="rounded bg-muted/60 px-1.5 py-0.5 text-xs [overflow-wrap:anywhere]">{record.scope}</code>
                  </span>
                  <ConsentVerdictChip granted={record.granted} />
                  <time dateTime={record.at || undefined} className="text-xs text-muted-foreground">
                    {formatTimestamp(lang, record.at) || "—"}
                  </time>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-2 text-sm">
          <a
            href="./#consent"
            className="text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            {t.revokePointer}
          </a>
        </p>
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-semibold">{t.pendingConsentTitle}</h2>
        <div
          className="mt-2 flex gap-2 rounded-xl border border-dashed p-3 text-sm text-muted-foreground"
          title={t.pendingConsentUnavailable}
        >
          <HelpCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
          <p>{t.pendingConsentUnavailable}</p>
        </div>
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-semibold">{t.memoriesTitle}</h2>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.memoriesDescription}</p>
        {(row.profileId || row.nodeId) && (
          <p className="mt-2 text-sm">
            <a
              href={`../memory/?subject=${encodeURIComponent(row.profileId ?? row.nodeId ?? "")}`}
              className="text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              {t.openMemory}
            </a>
          </p>
        )}
        {data.errors.memories && (
          <Note tone="bad">
            {t.memoriesUnavailable}: {data.errors.memories}
          </Note>
        )}
        {memories.length === 0 ? (
          <Note>
            {t.noMemories} {t.noMemoriesHint}
          </Note>
        ) : (
          <div className="mt-3 space-y-3">
            {memories.map((memory) => (
              <MemoryCard key={memory.id} memory={memory} data={data} />
            ))}
          </div>
        )}
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-semibold">{t.graphRelationsTitle}</h2>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.graphRelationsDescription}</p>
        {!row.nodeId ? (
          <Note>{t.notInGraph}</Note>
        ) : graph.loading ? (
          <Note>{t.graphRelationsLoading}</Note>
        ) : graph.error ? (
          <Note tone="bad">
            {t.graphRelationsError}: {graph.error}
          </Note>
        ) : (
          <>
            {outCount + inCount === 0 ? (
              <Note>{t.graphRelationsEmpty}</Note>
            ) : (
              <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
                {outGroups.map((group) => (
                  <li key={`out-${group.predicate}`} className="flex items-center justify-between gap-2 rounded-lg border bg-card px-2 py-1">
                    <span className="truncate">{group.predicate}</span>
                    <span className="font-mono text-xs tabular-nums text-muted-foreground">{group.edges.length}</span>
                  </li>
                ))}
                {inGroups.map((group) => (
                  <li key={`in-${group.predicate}`} className="flex items-center justify-between gap-2 rounded-lg border bg-card px-2 py-1">
                    <span className="truncate">{group.predicate}</span>
                    <span className="font-mono text-xs tabular-nums text-muted-foreground">{group.edges.length}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2">
              <a
                href={`../cortex/entity?id=${encodeURIComponent(row.nodeId)}`}
                className="inline-flex items-center gap-1 text-sm text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                {t.openInCortex}
                <ExternalLink aria-hidden className="size-3" />
              </a>
            </p>
          </>
        )}
      </section>
    </Page>
  );
}
