import { Outlet, useLocation } from "react-router";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CortexConnection } from "@cortex/connection";
import { LangProvider } from "@/lib/i18n";
import { isViewPath } from "@cortex/lib/views";
import { cn } from "@/lib/utils";
import { TopBar } from "./TopBar";
import { ViewTabs } from "./ViewTabs";

/**
 * The frame every page sits in. The live stream is mounted here, above the
 * outlet, so route changes never touch it; so is the language every page
 * speaks (lib/i18n), so one choice holds for all of them.
 *
 * The view bar floats over the page (ViewTabs is positioned inside this
 * relative box, not stacked above it): on the graph it sits over the scene the
 * way the graph page's own switch always did, and the views that draw a page
 * keep their content clear of it with the top padding below — the same width the
 * bar is drawn at, since below 1280px the menu holds the views instead.
 */
export function AppShell() {
  const { pathname } = useLocation();
  const here = pathname.replace(/\/+$/, "") || "/";
  // The graph page draws a full-bleed scene; everything else is a page and
  // starts below the floating bar.
  const canvas = here === "/";
  return (
    <LangProvider>
      <TooltipProvider delayDuration={200}>
        <CortexConnection />
        <div className="flex h-dvh flex-col">
          <TopBar />
          <div className="relative min-h-0 flex-1">
            <ViewTabs />
            {/* relative: the scroller is the containing block of what is absolutely
                positioned inside it (every sr-only label is), or those escape it and
                stretch the document into a second, empty scroll below the app. */}
            <main className={cn("relative h-full overflow-auto", isViewPath(here) && !canvas && "xl:pt-12")}>
              <Outlet />
            </main>
          </div>
        </div>
      </TooltipProvider>
    </LangProvider>
  );
}
