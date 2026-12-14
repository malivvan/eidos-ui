import { Link } from "react-router";
import { FrameBar, type FrameLinkProps } from "@/components/shell/FrameBar";
import { useCounts, useLinkView } from "@cortex/connection";
import { useLang } from "@/lib/i18n";
import { SHELL_TEXT } from "@cortex/lib/shellStrings";
import { formatNumber } from "@/lib/time";
import { cn } from "@/lib/utils";

function Counts({ className }: { className?: string }) {
  const { nodes, edges } = useCounts();
  const lang = useLang();
  const t = SHELL_TEXT[lang];
  return (
    <div className={cn("font-mono text-xs tabular-nums text-muted-foreground", className)} aria-label={t.graphSize}>
      <span className="text-foreground">{formatNumber(lang, nodes)}</span> {t.nodes}
      <span className="mx-1.5 text-border">/</span>
      <span className="text-foreground">{formatNumber(lang, edges)}</span> {t.edges}
    </div>
  );
}

/**
 * The graph page's top bar: the shared frame with the graph's size beside the
 * toggles, and the connection detail in the collapsed menu's footer.
 */
export function TopBar() {
  const link = useLinkView();

  return (
    <FrameBar
      page="graph"
      controls={<Counts className="hidden md:block" />}
      // This page owns its own route, so its own point is a client-side
      // navigation; every other page gets the plain link.
      renderLink={({ href, className, current, children }: FrameLinkProps) =>
        href === "./" ? (
          <Link to="/" className={className} aria-current={current ? "page" : undefined}>
            {children}
          </Link>
        ) : (
          <a href={href} className={className} aria-current={current ? "page" : undefined}>
            {children}
          </a>
        )
      }
      menuFooter={
        <>
          <Counts />
          <p>{link.detail}</p>
        </>
      }
    />
  );
}
