import { BrowserRouter, Route, Routes } from "react-router";
import { FrameBar } from "@/components/shell/FrameBar";
import { routerBasename } from "@/lib/client";
import { LangProvider } from "@/lib/i18n";
import { ToolsPage } from "@tools/pages/ToolsPage";

/**
 * The tools page: the catalog, the MCP servers and the Add form, inside the
 * frame every page draws.
 *
 * It is one page, so the router exists only because the language comes from the
 * query (LangProvider reads ?lang= with react-router's hooks) — and it is
 * outermost on purpose, because a hook outside a router throws and would leave
 * the page blank.
 */
export function App() {
  return (
    <BrowserRouter basename={routerBasename()}>
      <LangProvider>
        <div className="flex min-h-dvh flex-col">
          <FrameBar page="tools" />
          <main className="flex-1">
            <Routes>
              <Route path="*" element={<ToolsPage />} />
            </Routes>
          </main>
        </div>
      </LangProvider>
    </BrowserRouter>
  );
}
