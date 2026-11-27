import { useLocation, useNavigate } from "react-router";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GRAPH_TEXT } from "@cortex/lib/graphStrings";
import { useText } from "@/lib/i18n";
import { VIEW_NAMES } from "@cortex/lib/viewNames";
import { activeView, appViews, isViewPath } from "@cortex/lib/views";

/**
 * The view bar: the brain drawn (the graph) beside the readings of it (changes,
 * activity, recalls, ontology, analysis).
 *
 * It sits between the top bar and the page, so every view switches in the same
 * place: a view the host left out is absent from the bar, and each one is a
 * route, so a tab is a link and Back walks through the views.
 *
 * Below 1280px it is not drawn at all: that is where the top bar collapses to
 * the menu, and the menu lists these same views (components/shell/TopBar), so a
 * view is one tap rather than a bar crowding a narrow page.
 */
export function ViewTabs() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const g = useText(GRAPH_TEXT);
  const names = useText(VIEW_NAMES);
  const views = appViews();
  // One view is no switch: a host that leaves everything but the graph out gets
  // the graph alone, with no bar.
  if (views.length < 2 || !isViewPath(pathname)) return null;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 hidden justify-center px-3 py-2 xl:flex">
      {/* Free-standing, the way the graph page's own switch was: a centred pill
          floating over the page's background, not a strip cut out of it. */}
      <div className="pointer-events-auto max-w-full overflow-x-auto">
        <Tabs
          value={activeView(pathname, views)}
          onValueChange={(key) => {
            const view = views.find((v) => v.key === key);
            if (view) navigate(view.to);
          }}
        >
          <TabsList aria-label={g.view} className="h-8 border bg-card/92 shadow-sm backdrop-blur-md">
            {views.map((v) => (
              <TabsTrigger key={v.key} value={v.key} className="px-3 text-xs">
                {names[v.key]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
    </div>
  );
}
