// The ontology page: not what is in the brain, but what the brain is allowed
// to talk about, held against what it actually holds.
//
// Nothing here decides what is true. Which finding the page shows is the
// report's state, computed in Go; the page picks a status by it and never
// infers one from an empty list. The drawing is lib/ontologyLayout's lanes,
// for the reasons written at the top of that file, and a draft goes through
// the same renderer as a saved schema because the overlay is what makes a
// draft judgeable.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { DRAFT_STATES, ONTOLOGY_STATES, isDraft, type OntologyAnswer } from "@ontology/api/ontology";
import { Button } from "@/components/ui/button";
import { Against, Decisions } from "@ontology/components/ontology/Decisions";
import { Detail } from "@ontology/components/ontology/Detail";
import { Diagram } from "@ontology/components/ontology/Diagram";
import { Controls } from "@ontology/components/ontology/Controls";
import { Finding } from "@ontology/components/ontology/Finding";
import { Legend } from "@ontology/components/ontology/Legend";
import { Outside } from "@ontology/components/ontology/Outside";
import { usePalette } from "@ontology/components/ontology/usePalette";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { pageParts, readOntologyOptions, versionsSchema, writeOntologyOptions, type OntologyOptions } from "@ontology/lib/ontology";
import { finding, headerOf, outsideTheModel, type Pill } from "@ontology/lib/ontologyFinding";
import { drawsDiagram, type Selection } from "@ontology/lib/ontologyLayout";
import type { OntologyPalette } from "@ontology/lib/ontologyPalette";
import { useOntology } from "@ontology/lib/useOntology";
import { cn } from "@/lib/utils";
import { useLang, type Lang } from "@/lib/i18n";
import { ONTOLOGY_TEXT } from "@ontology/lib/ontologyStrings";
import { ONTOLOGY_PAGE_TEXT } from "@ontology/lib/strings";

function PillBadge({ p, pal }: { p: Pill; pal: OntologyPalette }) {
  const style =
    p.tone === "draft"
      ? { borderColor: pal.draft, color: pal.draftInk, background: `color-mix(in oklab, ${pal.draft} 12%, var(--card))` }
      : p.tone === "warn"
        ? { borderColor: `color-mix(in oklab, ${pal.status} 50%, var(--border))`, color: pal.status }
        : undefined;
  return (
    <Badge variant="outline" data-pill={p.tone} className={cn("font-medium uppercase tracking-wide text-[10px]", p.tone === "cold" && "text-muted-foreground", p.tone === "on" && "border-foreground/30")} style={style}>
      {p.label}
    </Badge>
  );
}

function HeaderLine({ rep, pal, lang }: { rep: OntologyAnswer | null; pal: OntologyPalette; lang: Lang }) {
  if (!rep) return <span className="text-muted-foreground">{ONTOLOGY_TEXT[lang].reading}</span>;
  const h = headerOf(rep, lang);
  return (
    <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
      {h.title && <b className="font-semibold text-foreground">{h.title}</b>}
      {h.title && h.detail && <span aria-hidden>·</span>}
      {h.detail && <span>{h.detail}</span>}
      {h.pills.map((p) => (
        <PillBadge key={p.label} p={p} pal={pal} />
      ))}
    </span>
  );
}

function Skeletons({ label }: { label: string }) {
  return (
    <div className="space-y-4" aria-busy aria-label={label}>
      <Skeleton className="h-16 w-full rounded-xl" />
      <div className="space-y-3 rounded-xl border bg-card p-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-4">
            <Skeleton className="hidden h-14 w-36 shrink-0 rounded-lg sm:block" />
            <Skeleton className="h-16 w-44 rounded-lg" />
            <Skeleton className="hidden h-16 w-44 rounded-lg md:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * The ontology tab. `onVersionsSchema` is told which schema the versions tab
 * should open on: the saved schema on screen, or the one a draft was held
 * against.
 */
export function OntologyPanel({ onVersionsSchema }: { onVersionsSchema?: (schema: string) => void }) {
  const [params, setParams] = useSearchParams();
  const opts = useMemo(() => readOntologyOptions(params), [params]);
  const set = useCallback((patch: Partial<OntologyOptions>) => setParams(writeOntologyOptions({ ...opts, ...patch }, params), { replace: true }), [opts, params, setParams]);
  const pal = usePalette();
  const { rep, loading, reload } = useOntology(opts);
  const lang = useLang();
  const t = ONTOLOGY_TEXT[lang];
  const page = ONTOLOGY_PAGE_TEXT[lang];

  // A selection survives a refresh, or every poll would close the panel a
  // reader had open on the type they were studying. It does not survive the
  // draft switch: a draft's schema is a different one, and the panel would
  // reopen on a name that now means something else.
  const [sel, setSel] = useState<Selection | null>(null);
  const draftWas = useRef(opts.draft);
  useEffect(() => {
    if (draftWas.current !== opts.draft) setSel(null);
    draftWas.current = opts.draft;
  }, [opts.draft]);

  const versionsOf = versionsSchema(rep);
  useEffect(() => onVersionsSchema?.(versionsOf), [onVersionsSchema, versionsOf]);

  const parts = pageParts(opts);
  const f = rep ? finding(rep, lang, opts.gap) : null;
  const band = rep ? outsideTheModel(rep, parts.outside, lang) : null;
  const draft = rep && isDraft(rep) ? rep : null;

  const absent = rep !== null && !isDraft(rep) && rep.state === ONTOLOGY_STATES.absent;
  const failed =
    rep !== null &&
    (!rep.available || (isDraft(rep) && rep.state === DRAFT_STATES.undraftable));

  return (
    <div className="min-h-full" style={opts.bg ? { background: opts.bg } : undefined}>
      <div className="space-y-4">
        {parts.header && (
          <div className="rounded-xl border bg-card px-4 py-2.5 text-sm" aria-live="polite">
            <HeaderLine rep={rep} pal={pal} lang={lang} />
          </div>
        )}
        {parts.controls && <Controls opts={opts} set={set} rep={rep} loading={loading} reload={reload} pal={pal} />}
        {parts.controls && rep && !opts.draft && !absent && (
          <p className="max-w-prose text-xs text-muted-foreground">{page.controlsHint}</p>
        )}

        {!rep || !f ? (
          <Skeletons label={t.reading.replace("…", "")} />
        ) : (
          <>
            {absent && (
              <section className="rounded-xl border bg-card p-4">
                <h2 className="text-sm font-semibold">{page.emptyModelTitle}</h2>
                <p className="mt-1 max-w-prose text-sm text-muted-foreground">{page.emptyModelBody}</p>
                <Button type="button" size="sm" className="mt-3" onClick={() => set({ draft: true })}>
                  {page.startDraft}
                </Button>
              </section>
            )}
            {!absent && parts.finding && <Finding f={f} draftColor={pal.draft} />}
            {failed && (
              <div>
                <Button type="button" variant="outline" size="sm" onClick={reload}>
                  {page.retry}
                </Button>
              </div>
            )}
            {draft && draft.state === DRAFT_STATES.drafted && (
              <section
                aria-label={page.draftTitle}
                className="rounded-xl border px-4 py-3"
                style={{
                  borderColor: `color-mix(in oklab, ${pal.draft} 35%, var(--border))`,
                  background: `color-mix(in oklab, ${pal.draft} 4%, var(--card))`,
                }}
                data-draft-guide
              >
                <h2 className="text-sm font-semibold" style={{ color: pal.draftInk }}>{page.draftTitle}</h2>
                <p className="mt-1 max-w-prose text-xs leading-relaxed text-muted-foreground">{page.draftWhat}</p>
                <p className="mt-1 max-w-prose text-xs leading-relaxed text-muted-foreground">{page.draftHow}</p>
                {draft.notes?.length > 0 && (
                  <div className="mt-2 border-t pt-2" style={{ borderColor: `color-mix(in oklab, ${pal.draft} 25%, var(--border))` }}>
                    <h3 className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: pal.draftInk }}>
                      {page.draftNotesTitle}
                    </h3>
                    <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs text-muted-foreground">
                      {draft.notes.map((note, i) => (
                        <li key={`${i}-${note}`}>{note}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}
            {parts.diagram && drawsDiagram(rep) && <Diagram rep={rep} pal={pal} sel={sel} onSelect={setSel} />}
            {band && <Outside band={band} pal={pal} />}
            {parts.review && draft && <Decisions key={draft.schema_id ?? "draft"} rep={draft} pal={pal} />}
            {parts.review && draft && <Against rep={draft} pal={pal} />}
            {parts.key && drawsDiagram(rep) && <Legend pal={pal} />}
            {parts.detail && <Detail rep={rep} sel={sel} pal={pal} onClose={() => setSel(null)} />}
          </>
        )}
      </div>
    </div>
  );
}
