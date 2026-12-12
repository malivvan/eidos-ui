import { BrowserRouter, Route, Routes } from "react-router";
import { FrameBar } from "@/components/shell/FrameBar";
import { routerBasename } from "@/lib/client";
import { LangProvider } from "@/lib/i18n";
import { PeoplePage } from "@people/pages/PeoplePage";

/**
 * The people view: everyone the companion knows, inside the frame every page
 * draws.
 *
 * It is one page, so the router exists only because the language and the
 * selected person come from the query (?lang=, ?id=) — and it is outermost on
 * purpose, because a hook outside a router throws and would leave the page
 * blank.
 */
export function App() {
  return (
    <BrowserRouter basename={routerBasename()}>
      <LangProvider>
        <div className="flex min-h-dvh flex-col">
          <FrameBar page="people" />
          <main className="flex-1">
            <Routes>
              <Route path="*" element={<PeoplePage />} />
            </Routes>
          </main>
        </div>
      </LangProvider>
    </BrowserRouter>
  );
}
