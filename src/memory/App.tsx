import { BrowserRouter, Route, Routes } from "react-router";
import { FrameBar } from "@/components/shell/FrameBar";
import { routerBasename } from "@/lib/client";
import { LangProvider } from "@/lib/i18n";
import { MemoryPage } from "@memory/pages/MemoryPage";

/** The memory browser, inside the frame every page draws. */
export function App() {
  return (
    <BrowserRouter basename={routerBasename()}>
      <LangProvider>
        <div className="flex min-h-dvh flex-col">
          <FrameBar page="memory" />
          <main className="flex-1">
            <Routes>
              <Route path="*" element={<MemoryPage />} />
            </Routes>
          </main>
        </div>
      </LangProvider>
    </BrowserRouter>
  );
}
