// The words and colours of a schema diff: added, removed, changed, and
// breaking on top of any of them. The tone names are the ontology's own; the
// colour classes come from the same op tokens the Changes page uses, so
// "added" is the same green here as there.
//
// The words are the diff's own (lib/versionsStrings), not the change ops':
// "added" between two versions of a schema means something else than a new
// record. The keys are kept apart from the change ops' so a chip never picks
// up their sentence.

import { Minus, Pencil, Plus, TriangleAlert, type LucideIcon } from "lucide-react";
import { useLang, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { DIFF_CLASS_ORDER, type DiffClass, type DiffCounts } from "@ontology/lib/ontologyHistoryDiff";
import { VERSIONS_TEXT } from "@ontology/lib/versionsStrings";

interface DiffTone {
  label: string;
  means: string;
  icon: LucideIcon;
  chip: string;
  dot: string;
  text: string;
}

const TONES: Record<Lang, Record<DiffClass, DiffTone>> = {
  en: tonesIn("en"),
  zh: tonesIn("zh"),
};

function tonesIn(lang: Lang): Record<DiffClass, DiffTone> {
  const t = VERSIONS_TEXT[lang];
  return {
    added: {
      label: t.added,
      means: t.addedMeans,
      icon: Plus,
      chip: "bg-op-added-soft text-op-added-ink",
      dot: "bg-op-added",
      text: "text-op-added",
    },
    removed: {
      label: t.removed,
      means: t.removedMeans,
      icon: Minus,
      chip: "bg-op-retracted-soft text-op-retracted-ink",
      dot: "bg-op-retracted",
      text: "text-op-retracted",
    },
    changed: {
      label: t.changed,
      means: t.changedMeans,
      icon: Pencil,
      chip: "bg-op-updated-soft text-op-updated-ink",
      dot: "bg-op-updated",
      text: "text-op-updated",
    },
  };
}

/** The three classes' colours and words, in English. */
export const DIFF_TONES: Record<DiffClass, DiffTone> = TONES.en;

function breakingIn(lang: Lang): DiffTone {
  return {
    label: VERSIONS_TEXT[lang].breaking,
    means: VERSIONS_TEXT[lang].breakingMeans,
    icon: TriangleAlert,
    // Outlined where the three classes are filled, so a breaking removal does
    // not read as two chips of one red.
    chip: "border border-destructive/45 bg-transparent text-destructive",
    dot: "bg-destructive",
    text: "text-destructive",
  } as DiffTone;
}

const BREAKING: Record<Lang, DiffTone> = { en: breakingIn("en"), zh: breakingIn("zh") };

export const BREAKING_TONE: DiffTone = BREAKING.en;

function DiffChip({ tone, label, className }: { tone: DiffTone; label?: string; className?: string }) {
  const Icon = tone.icon;
  return (
    <span
      title={tone.means}
      className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.68rem] font-medium", tone.chip, className)}
    >
      <Icon aria-hidden className="size-3" />
      {label ?? tone.label}
    </span>
  );
}

export function ClassChip({ cls, label, className }: { cls: DiffClass; label?: string; className?: string }) {
  return <DiffChip tone={TONES[useLang()][cls]} label={label} className={className} />;
}

export function BreakingChip({ label, className }: { label?: string; className?: string }) {
  return <DiffChip tone={BREAKING[useLang()]} label={label} className={className} />;
}

/** "2 added", "1 removed", "3 changed", "1 breaking": only the ones that are not zero. */
export function CountChips({ counts, className }: { counts: DiffCounts; className?: string }) {
  const lang = useLang();
  const t = VERSIONS_TEXT[lang];
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-1", className)}>
      {DIFF_CLASS_ORDER.map((cls) =>
        counts[cls] > 0 ? <ClassChip key={cls} cls={cls} label={t.countOf(counts[cls], TONES[lang][cls].label)} /> : null,
      )}
      {counts.breaking > 0 && <BreakingChip label={t.countOf(counts.breaking, t.breaking)} />}
    </span>
  );
}
