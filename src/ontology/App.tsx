import { BrowserRouter, Route, Routes } from "react-router";
import { FrameBar } from "@/components/shell/FrameBar";
import { routerBasename } from "@/lib/client";
import { LangProvider } from "@/lib/i18n";
import { OntologyPage } from "@ontology/pages/OntologyPage";

/** The ontology page, inside the frame every page draws. */
export function App() {
  return (
    <BrowserRouter basename={routerBasename()}>
      <LangProvider>
        <div className="flex min-h-dvh flex-col">
          <FrameBar page="ontology" />
          <main className="flex-1">
            <Routes>
              <Route path="*" element={<OntologyPage />} />
            </Routes>
          </main>
        </div>
      </LangProvider>
    </BrowserRouter>
  );
}
