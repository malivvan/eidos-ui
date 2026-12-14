import { useState, type ReactNode } from "react";
import { Brain, ChartColumn, Database, Menu, Network, SlidersHorizontal, Users, Wrench, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { CHAT_HREF, frameDestinations, type FramePage } from "@/lib/frame";
import { useText } from "@/lib/i18n";
import { VIEW_TEXT } from "@/lib/viewText";
import { cn } from "@/lib/utils";
import { LangToggle } from "./LangToggle";
import { ThemeToggle } from "./ThemeToggle";
import { Wordmark } from "./Wordmark";

/**
 * The top bar every page of the frame draws.
 *
 * eidos has seven framed pages a person moves between: memory, the graph (a
 * reading of the brain), the people view, the ontology page, the tools page,
 * the metrics page and the settings console; the conversation is the site root
 * the wordmark returns to. They are separate apps, each with a router of its
 * own, so the bar that names them and lets a reader cross between them is the
 * shared layer's — one bar, one set of words, one place where the links are
 * resolved.
 *
 * A page may add its own controls (the cortex view's counts) and its own menu
 * rows (its six views): everything else — the brand, the three points, the
 * theme and language toggles, the menu that the bar collapses to below 1280px —
 * is drawn here, identically on every page.
 */

/** How one of the bar's destinations is drawn. */
export interface FrameLinkProps {
  href: string;
  className: string;
  /** Whether this is the page the bar is on. */
  current: boolean;
  children: ReactNode;
}

export interface FrameBarProps {
  /** Which page this bar is drawn on: it marks that point and resolves the other's href. */
  page: FramePage;
  /**
   * How a destination becomes an element. The default is a plain link; a page
   * that owns the route (the cortex view's own point) passes its router's link,
   * so a move inside the app stays a client-side navigation.
   */
  renderLink?: (link: FrameLinkProps) => ReactNode;
  /** Page-owned controls, drawn before the toggles. */
  controls?: ReactNode;
  /** Page-owned menu rows, drawn above the two points. */
  menuLeading?: ReactNode;
  /** The menu's last section, under the two points. */
  menuFooter?: ReactNode;
}

const linkBase =
  "relative inline-flex h-12 items-center gap-1.5 px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground " +
  "outline-none focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset";

const currentLink = "text-foreground after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary";

/** A row of the menu: the same shape whatever it leads to. */
const rowBase =
  "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground no-underline " +
  "outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50";

const rowCurrent = "bg-accent text-accent-foreground";

/** The mark each page carries in the menu. */
const ICONS: Record<FramePage, LucideIcon> = {
  memory: Database,
  graph: Brain,
  people: Users,
  ontology: Network,
  tools: Wrench,
  metrics: ChartColumn,
  settings: SlidersHorizontal,
};

export function FrameBar({ page, renderLink, controls, menuLeading, menuFooter }: FrameBarProps) {
  const [open, setOpen] = useState(false);
  const t = useText(VIEW_TEXT);
  const destinations = frameDestinations(page);
  const label = (dest: FramePage) => t[dest];

  // A link is a link: an app that owns the route supplies its router's; every
  // other page gets the plain anchor the browser understands.
  const link =
    renderLink ??
    (({ href, className, current, children }: FrameLinkProps) => (
      <a href={href} className={className} aria-current={current ? "page" : undefined}>
        {children}
      </a>
    ));

  return (
    <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center gap-2 border-b bg-card/90 px-3 backdrop-blur sm:px-4">
      {link({
        href: CHAT_HREF,
        className: "mr-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
        current: false,
        children: (
          <>
            <span className="sr-only">{t.home}</span>
            <span aria-hidden="true">
              <Wordmark />
            </span>
          </>
        ),
      })}

      <nav aria-label={t.navigation} className="hidden items-center xl:flex">
        {destinations.map((dest) => (
          <span key={dest.key}>
            {link({
              href: dest.href,
              className: cn(linkBase, dest.current && currentLink),
              current: dest.current,
              children: label(dest.key),
            })}
          </span>
        ))}
      </nav>

      <div className="ml-auto flex items-center gap-2">
        {controls}
        <LangToggle />
        <ThemeToggle />
        <Button variant="ghost" size="icon" className="xl:hidden" aria-label={t.menu} onClick={() => setOpen(true)}>
          <Menu />
        </Button>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-72 gap-0">
          <SheetHeader className="border-b">
            <SheetTitle><Wordmark /></SheetTitle>
            <SheetDescription className="sr-only">{t.navigation}</SheetDescription>
          </SheetHeader>
          {/* Every row in here is a destination, so a click is a move and the
              menu closes behind it. */}
          <nav aria-label={t.navigation} className="flex flex-col overflow-y-auto p-2" onClick={() => setOpen(false)}>
            {menuLeading}
            {menuLeading && <div className="my-2 h-px bg-border" />}
            {destinations.map((dest) => {
              const Icon = ICONS[dest.key];
              return (
                <span key={dest.key}>
                  {link({
                    href: dest.href,
                    className: cn(rowBase, dest.current && rowCurrent),
                    current: dest.current,
                    children: (
                      <>
                        <Icon className="size-4" />
                        {label(dest.key)}
                      </>
                    ),
                  })}
                </span>
              );
            })}
          </nav>
          {menuFooter && (
            <div className="mt-auto space-y-2 border-t p-4 text-xs text-muted-foreground">{menuFooter}</div>
          )}
        </SheetContent>
      </Sheet>
    </header>
  );
}
