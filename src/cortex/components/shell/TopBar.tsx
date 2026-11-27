import { Link, useLocation } from "react-router";
import { FrameBar, type FrameLinkProps } from "@/components/shell/FrameBar";
import { useCounts, useLinkView } from "@cortex/connection";
import { useLang, useText } from "@/lib/i18n";
import { VIEW_NAMES } from "@cortex/lib/viewNames";
import { SHELL_TEXT } from "@cortex/lib/shellStrings";
import { formatNumber } from "@cortex/lib/time";
import { activeView, appViews } from "@cortex/lib/views";
import { cn } from "@/lib/utils";
import { VIEW_ICONS } from "./viewIcons";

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
 * The cortex view's top bar: the shared frame (components/shell/FrameBar) with
 * this page's own controls and its own menu rows.
 *
 * What it adds is what the console has no use for — the graph's size, and in
 * the menu the connection's state — and the brain's six views, also in the
 * menu. Below 1280px the floating view bar (ViewTabs) is not drawn, so the menu
 * is where a view is switched: one tap instead of a bar crowding a narrow page.
 */
export function TopBar() {
  const link = useLinkView();
  const { pathname } = useLocation();
  const views = appViews();
  const names = useText(VIEW_NAMES);
  const here = activeView(pathname, views);

  return (
    <FrameBar
      page="cortex"
      controls={<Counts className="hidden md:block" />}
      // This page owns its own route, so its own point is a client-side
      // navigation; the console is another page and gets the plain link.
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
      menuLeading={
        views.length > 1 &&
        views.map((v) => {
          const Icon = VIEW_ICONS[v.key];
          return (
            <Link
              key={v.key}
              to={v.to}
              aria-current={here === v.key ? "page" : undefined}
              className={cn(
                "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground no-underline",
                "outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50",
                here === v.key && "bg-accent text-accent-foreground",
              )}
            >
              <Icon className="size-4" />
              {names[v.key]}
            </Link>
          );
        })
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
