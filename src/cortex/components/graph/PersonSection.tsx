import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Check, ExternalLink, Loader2, Lock } from "lucide-react";
import { AuthorityChip, GatedChip, KindChip } from "@/components/chips";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLang, useText } from "@/lib/i18n";
import { makeRunner, type OperationRunner } from "@/lib/manage";
import {
  INTERPERSONAL_KINDS,
  acceptInterpersonal,
  authorityOf,
  companionMaySelfAccept,
  isPersonNode,
  listInterpersonal,
  operatorGated,
  profileIdOfNode,
  rejectInterpersonal,
  removeInterpersonal,
  setInterpersonal,
  type InterpersonalEdge,
} from "@/lib/people";
import { kindName } from "@/lib/peopleText";
import type { Node } from "@/lib/cortex-types";
import { GRAPH_TEXT } from "@cortex/lib/graphStrings";
import { Hint, SectionTitle } from "./primitives";

function message(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/** One trust edge, with the compact kind/trust controls the graph panel can hold. */
function PersonEdgeRow({
  edge,
  profileId,
  runner,
  onChanged,
  labelOf,
}: {
  edge: InterpersonalEdge;
  profileId: string;
  runner: OperationRunner;
  onChanged: () => void;
  labelOf: (profileId: string) => string;
}) {
  const t = useText(GRAPH_TEXT);
  const lang = useLang();
  const [kind, setKind] = useState(edge.kind);
  const [trust, setTrust] = useState(edge.trust.toFixed(2));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const other = edge.a === profileId ? edge.b : edge.a;

  const run = (action: () => Promise<unknown>) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    action()
      .then(() => onChanged())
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
      setError(t.personTrustInvalid);
      return;
    }
    run(() => setInterpersonal(runner, { a: edge.a, b: edge.b, kind, trust: value }));
  };

  return (
    <div className="rounded-lg border p-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="min-w-0 flex-1 truncate text-[13px] font-medium" title={labelOf(other)}>{labelOf(other)}</span>
        <KindChip kind={edge.kind} />
        <AuthorityChip authority={authorityOf(edge)} />
        {operatorGated(edge) && <GatedChip />}
      </div>

      <form className="mt-1.5 grid grid-cols-2 gap-1.5" onSubmit={save}>
        <label className="col-span-2 block min-w-0">
          <span className="mb-0.5 block text-[11px] text-muted-foreground">{t.personKind}</span>
          <Select value={kind} onValueChange={setKind} disabled={busy}>
            <SelectTrigger className="h-7 w-full text-xs">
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
          <span className="mb-0.5 block text-[11px] text-muted-foreground">{t.personTrust}</span>
          <Input
            type="number"
            min="0"
            max="1"
            step="0.05"
            value={trust}
            onChange={(event) => setTrust(event.target.value)}
            disabled={busy}
            className="h-7 text-xs"
          />
        </label>
        <Button type="submit" size="sm" className="self-end" disabled={busy}>
          {busy ? <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" /> : <Check aria-hidden />}
          {t.personDeclare}
        </Button>
      </form>

      {edge.pending && <p className="mt-1 text-[11px] text-authority-pending-ink">{t.personPending}</p>}
      {companionMaySelfAccept(edge) && <p className="mt-1 text-[11px] text-muted-foreground">{t.personLowStakes}</p>}

      <div className="mt-1 flex flex-wrap gap-1">
        {edge.pending && (
          <Button
            type="button"
            size="xs"
            disabled={busy}
            onClick={() => run(() => acceptInterpersonal(runner, edge.a, edge.b))}
          >
            {t.personAccept}
          </Button>
        )}
        {edge.pending && (
          <Button
            type="button"
            size="xs"
            variant="outline"
            disabled={busy}
            onClick={() => {
              if (window.confirm(t.personConfirmReject)) run(() => rejectInterpersonal(runner, edge.a, edge.b));
            }}
          >
            {t.personReject}
          </Button>
        )}
        <Button
          type="button"
          size="xs"
          variant="ghost"
          disabled={busy}
          onClick={() => {
            if (window.confirm(t.personConfirmRemove)) run(() => removeInterpersonal(runner, edge.a, edge.b));
          }}
        >
          {t.personRemove}
        </Button>
      </div>

      {error && <p className="mt-1 rounded border border-destructive/40 bg-destructive/5 p-1.5 text-[11px] text-destructive">{error}</p>}
    </div>
  );
}

/**
 * The graph's person panel.
 *
 * A person node already opens the inspector's relations, changes and record;
 * this adds the one surface those three do not carry — the trust edge between
 * two people, which the console's `rel.interpersonal.*` operations own. It
 * shows the node's name as the graph carries it (a rename is annotated as
 * unavailable), the kind and trust controls for the first few edges, and a
 * link to the full People page where the rest and the person's consent and
 * memories live.
 */
export function PersonSection({
  id,
  node,
  labelOf,
}: {
  id: string;
  node: Node | undefined;
  labelOf: (nodeId: string) => string;
}) {
  const t = useText(GRAPH_TEXT);
  const runner = useMemo(() => makeRunner("cortex"), []);
  const profileId = node ? profileIdOfNode(node) : null;
  const [all, setAll] = useState<InterpersonalEdge[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [token, setToken] = useState(0);

  useEffect(() => {
    if (!profileId) {
      setAll([]);
      setLoading(false);
      setError("");
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError("");
    listInterpersonal(runner, { signal: controller.signal })
      .then((edges) => setAll(edges))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(message(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [profileId, runner, token]);

  if (!node || !isPersonNode(node)) return null;

  const edges = profileId ? all.filter((edge) => edge.a === profileId || edge.b === profileId) : [];
  const shown = edges.slice(0, 3);
  const personLink = `../people/?id=${encodeURIComponent(id)}`;
  const labelForProfile = (other: string) => labelOf(`person:${other}`);

  return (
    <section>
      <SectionTitle
        aside={
          <a
            href={personLink}
            className="inline-flex items-center gap-1 text-[11px] font-normal text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            {t.personOpen}
            <ExternalLink aria-hidden className="size-3" />
          </a>
        }
      >
        {t.personTitle}
      </SectionTitle>

      <label className="block min-w-0">
        <span className="mb-1 flex items-center gap-1 text-xs text-muted-foreground">
          {t.personName}
          <span title={t.personNameLocked}><Lock aria-hidden className="size-3" /></span>
        </span>
        <Input value={node.label} readOnly disabled className="h-7 bg-muted/40 text-xs" title={t.personNameLocked} />
      </label>
      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{t.personNameLocked}</p>

      {!profileId ? (
        <p className="mt-2"><Hint>{t.personNoProfile}</Hint></p>
      ) : loading && edges.length === 0 ? (
        <p className="mt-2"><Hint>{t.readingRecord}</Hint></p>
      ) : error ? (
        <p className="mt-2"><Hint tone="bad">{t.personUnavailable}</Hint></p>
      ) : shown.length === 0 ? (
        <p className="mt-2"><Hint>{t.personNoEdges}</Hint></p>
      ) : (
        <>
          <p className="mb-1.5 mt-2 text-[11px] text-muted-foreground">{t.personGatedNote}</p>
          <div className="space-y-1.5">
            {shown.map((edge) => (
              <PersonEdgeRow
                key={`${edge.a}|${edge.b}`}
                edge={edge}
                profileId={profileId}
                runner={runner}
                onChanged={() => setToken((value) => value + 1)}
                labelOf={labelForProfile}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
