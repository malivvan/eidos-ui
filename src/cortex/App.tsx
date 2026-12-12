import { lazy, Suspense, useEffect, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router";
import { routerBasename } from "@cortex/api";
import { AppShell } from "@cortex/components/shell/AppShell";
import { ActivityPage } from "@cortex/pages/ActivityPage";
import { GraphPage } from "@cortex/pages/GraphPage";
import { NotFoundPage } from "@cortex/pages/NotFoundPage";
import { useText } from "@/lib/i18n";
import { routeShown } from "@cortex/lib/pages";
import { SHELL_TEXT } from "@cortex/lib/shellStrings";

// The recalls and analysis pages are each a few hundred lines that most visits
// never open, so they load when they are first visited rather than with every
// page. (The graph page lazy-loads its scene, and three with it.)
const RecallsPage = lazy(() => import("@cortex/pages/RecallsPage").then((m) => ({ default: m.RecallsPage })));
const AnalysisPage = lazy(() => import("@cortex/pages/AnalysisPage").then((m) => ({ default: m.AnalysisPage })));

function Loading({ children }: { children: ReactNode }) {
  const t = useText(SHELL_TEXT);
  return (
    <Suspense
      fallback={
        <div className="flex h-full min-h-40 items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          {t.loading}
        </div>
      }
    >
      {children}
    </Suspense>
  );
}

/**
 * The ontology and the entity view are top-level pages now. A bookmark to the
 * old Cortex routes is moved to the sibling mount, keeping the parameters that
 * still mean something (the versions tab's own, and an entity id).
 */
function ToOntology({ history = false }: { history?: boolean }) {
  const { search, hash } = useLocation();
  useEffect(() => {
    const query = new URLSearchParams(search);
    if (history) {
      query.set("tab", "versions");
      for (const key of ["schema", "from", "to"]) {
        const value = query.get(key);
        if (value) {
          query.set(`v_${key}`, value);
          query.delete(key);
        }
      }
    }
    const suffix = query.toString() ? `?${query.toString()}` : "";
    window.location.replace(`../ontology/${suffix}${hash}`);
  }, [history, search, hash]);
  return null;
}

function ToOntologyInstance() {
  const { search } = useLocation();
  useEffect(() => {
    const id = new URLSearchParams(search).get("id");
    window.location.replace(
      id ? `../ontology/?tab=instances&id=${encodeURIComponent(id)}` : "../ontology/?tab=instances",
    );
  }, [search]);
  return null;
}

export function App() {
  // The page may be mounted under a prefix of another mux; the server writes it
  // into <base href>, and the router follows it. A page the host left out has
  // no route, so a link that still reaches it lands on the not-found page.
  const shown = (path: string) => routeShown(path);
  return (
    <BrowserRouter basename={routerBasename()}>
      <Routes>
        {/* The old sub-routes now live on the top-level ontology mount. */}
        <Route path="entity" element={<ToOntologyInstance />} />
        <Route path="ontology" element={<ToOntology />} />
        <Route path="ontology-history" element={<ToOntology history />} />

        <Route element={<AppShell />}>
          <Route index element={<GraphPage />} />
          {shown("/activity") && <Route path="activity" element={<ActivityPage />} />}
          {shown("/recalls") && <Route path="recalls" element={<Loading><RecallsPage /></Loading>} />}
          {shown("/analysis") && <Route path="analysis" element={<Loading><AnalysisPage /></Loading>} />}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
