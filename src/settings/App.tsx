import { BrowserRouter, Route, Routes } from "react-router";
import { FrameBar } from "@/components/shell/FrameBar";
import { routerBasename } from "@/lib/client";
import { LangProvider } from "@/lib/i18n";
import { ConsolePage } from "@settings/pages/ConsolePage";

/**
 * The console's page: the operations and the frame around them.
 *
 * It is one page — the host puts its own groups in the address (?tab=identity),
 * not in a route — so the router exists only because the language and the tab
 * both come from the query. The frame's top bar is the shared one, the same bar
 * the cortex view and the tools page draw, so every page reads as one product.
 *
 * The router is outermost on purpose: LangProvider and the console both read the
 * query (?lang=, ?tab=) with react-router's hooks, and a hook outside a router
 * throws, which would leave the page blank.
 */
export function App() {
  return (
    <BrowserRouter basename={routerBasename()}>
      <LangProvider>
        <div className="flex min-h-dvh flex-col">
          <FrameBar page="settings" />
          <main className="flex-1">
            <Routes>
              <Route path="*" element={<ConsolePage />} />
            </Routes>
          </main>
        </div>
      </LangProvider>
    </BrowserRouter>
  );
}
