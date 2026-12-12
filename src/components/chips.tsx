import type { ReactNode } from "react";
import { HelpCircle, Lock, ShieldAlert, ShieldCheck, ShieldX, Sparkles, UserCheck } from "lucide-react";
import { confidentialityLevel, confidentialityName } from "@/lib/confidentiality";
import { useLang } from "@/lib/i18n";
import type { Authority } from "@/lib/people";
import { AUTHORITY_TEXT, kindName, personTypeName } from "@/lib/peopleText";
import { cn } from "@/lib/utils";

/**
 * The small marks the people view and the graph's person panel share.
 *
 * Authority, the operator gate, a relationship kind, a person type and the
 * confidentiality scale each have one chip here, drawn from the shared tokens
 * (index.css), so the same meaning is the same shape and colour on both pages.
 * A chip is not a control: it never carries a click and never invents an
 * action the host does not offer.
 */

const BASE =
  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.68rem] font-medium whitespace-nowrap";

const AUTHORITY_STYLE: Record<Authority, string> = {
  operator: "border-authority-operator/30 bg-authority-operator-soft text-authority-operator-ink",
  companion: "border-authority-companion/30 bg-authority-companion-soft text-authority-companion-ink",
  pending: "border-authority-pending/40 bg-authority-pending-soft text-authority-pending-ink",
  none: "border-authority-none/30 bg-authority-none-soft text-authority-none-ink",
};

const AUTHORITY_ICON = {
  operator: UserCheck,
  companion: Sparkles,
  pending: Lock,
  none: HelpCircle,
} as const;

/** Who stands behind a relationship: operator, companion, or a waiting proposal. */
export function AuthorityChip({ authority, className }: { authority: Authority; className?: string }) {
  const lang = useLang();
  const text = AUTHORITY_TEXT[lang];
  const Icon = AUTHORITY_ICON[authority];
  return (
    <span className={cn(BASE, AUTHORITY_STYLE[authority], className)} title={text.descriptions[authority]}>
      <Icon aria-hidden className="size-3" />
      {text.labels[authority]}
    </span>
  );
}

/** The lock for partner/family and trust above the auto-accept ceiling. */
export function GatedChip({ className }: { className?: string }) {
  const lang = useLang();
  const text = AUTHORITY_TEXT[lang];
  return (
    <span
      className={cn(BASE, "border-authority-pending/40 bg-authority-pending-soft text-authority-pending-ink", className)}
      title={text.gatedDescription}
    >
      <Lock aria-hidden className="size-3" />
      {text.gated}
    </span>
  );
}

/** One kind of relationship, in the page's language. */
export function KindChip({ kind, className }: { kind: string; className?: string }) {
  const lang = useLang();
  return (
    <span className={cn(BASE, "border-border bg-muted/50 text-muted-foreground", className)}>
      <span aria-hidden className="size-1.5 rounded-full bg-current opacity-60" />
      {kindName(lang, kind)}
    </span>
  );
}

/** What kind of node the companion tracks: a person, an agent, an entity. */
export function TypeChip({ type, className }: { type: string; className?: string }) {
  const lang = useLang();
  return (
    <span className={cn(BASE, "border-border text-muted-foreground", className)}>{personTypeName(lang, type)}</span>
  );
}

/** A neutral metadata chip: a memory type/tier/importance, an instance type, a grade. */
export function MetaChip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn(BASE, "border-border bg-muted/40 text-muted-foreground", className)}>{children}</span>
  );
}

/** A name the companion proposed rather than one the person gave. */
export function ProposedNameChip({ className }: { className?: string }) {
  const lang = useLang();
  return (
    <span className={cn(BASE, "border-dashed border-border text-muted-foreground", className)}>
      {lang === "zh" ? "同伴命名" : "Companion-proposed"}
    </span>
  );
}

/** A consent verdict: granted or revoked, in the shared words. */
export function ConsentVerdictChip({ granted, className }: { granted: boolean; className?: string }) {
  const lang = useLang();
  return (
    <span
      className={cn(
        BASE,
        granted
          ? "border-confidential-public/30 bg-confidential-public-soft text-confidential-public-ink"
          : "border-destructive/40 bg-destructive/5 text-destructive",
        className,
      )}
    >
      {granted ? <ShieldCheck aria-hidden className="size-3" /> : <ShieldX aria-hidden className="size-3" />}
      {granted ? (lang === "zh" ? "已授权" : "Granted") : lang === "zh" ? "已撤销" : "Revoked"}
    </span>
  );
}

const LEVEL_STYLE = {  public: "border-confidential-public/30 bg-confidential-public-soft text-confidential-public-ink",
  friends: "border-confidential-friends/30 bg-confidential-friends-soft text-confidential-friends-ink",
  close: "border-confidential-close/30 bg-confidential-close-soft text-confidential-close-ink",
  private: "border-confidential-private/30 bg-confidential-private-soft text-confidential-private-ink",
  intimate: "border-confidential-intimate/30 bg-confidential-intimate-soft text-confidential-intimate-ink",
  unset: "border-confidential-unset/30 bg-confidential-unset-soft text-confidential-unset-ink border-dashed",
} as const;

/**
 * A memory's confidentiality tier, plus the explicit-consent marker when the
 * host set one. The value is the wire number; the words come from the shared
 * scale, so every page names a level the same way.
 */
export function ConfidentialityChip({
  value,
  explicitConsentRequired = false,
  showNumber = true,
  className,
}: {
  value: number | undefined;
  explicitConsentRequired?: boolean;
  showNumber?: boolean;
  className?: string;
}) {
  const lang = useLang();
  const level = confidentialityLevel(value);
  return (
    <span className={cn(BASE, LEVEL_STYLE[level.key], className)} title={confidentialityName(lang, value)}>
      {confidentialityName(lang, value)}
      {showNumber && (
        <span className="font-mono text-[0.62rem] tabular-nums opacity-70">
          {level.key === "unset" ? "—" : level.value}
        </span>
      )}
      {explicitConsentRequired && (
        <span className="inline-flex items-center gap-0.5 border-l border-current/20 pl-1">
          <ShieldAlert aria-hidden className="size-3" />
          {lang === "zh" ? "需明确同意" : "Explicit consent"}
        </span>
      )}
    </span>
  );
}
