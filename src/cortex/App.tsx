import { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router";
import { routerBasename } from "@cortex/api";
import { AppShell } from "@cortex/components/shell/AppShell";
import { GraphPage } from "@cortex/pages/GraphPage";
import { NotFoundPage } from "@cortex/pages/NotFoundPage";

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

function ToGraphPanel({ panel }: { panel: "activity" | "recalls" }) {
  const { search } = useLocation();
  useEffect(() => {
    const q = new URLSearchParams(search);
    q.set("panel", panel);
    window.location.replace(`./?${q.toString()}`);
  }, [panel, search]);
  return null;
}

/** The old Analysis tab lives on the top-level Metrics page now. */
function ToMetrics() {
  const { search, hash } = useLocation();
  useEffect(() => {
    window.location.replace(`../metrics/${search}${hash}`);
  }, [search, hash]);
  return null;
}

export function App() {
  return (
    <BrowserRouter basename={routerBasename()}>
      <Routes>
        {/* The old sub-routes now live on the top-level ontology and metrics mounts or in the graph drawer. */}
        <Route path="entity" element={<ToOntologyInstance />} />
        <Route path="ontology" element={<ToOntology />} />
        <Route path="ontology-history" element={<ToOntology history />} />
        <Route path="activity" element={<ToGraphPanel panel="activity" />} />
        <Route path="recalls" element={<ToGraphPanel panel="recalls" />} />
        <Route path="analysis" element={<ToMetrics />} />

        <Route element={<AppShell />}>
          <Route index element={<GraphPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
