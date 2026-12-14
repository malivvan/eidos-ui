import { BrowserRouter, Route, Routes } from "react-router";
import { FrameBar } from "@/components/shell/FrameBar";
import { routerBasename } from "@/lib/client";
import { LangProvider } from "@/lib/i18n";
import { MetricsPage } from "@metrics/pages/MetricsPage";

/** The metrics page: the brain in numbers, inside the frame every page draws. */
export function App() {
  return (
    <BrowserRouter basename={routerBasename()}>
      <LangProvider>
        <div className="flex min-h-dvh flex-col">
          <FrameBar page="metrics" />
          <main className="flex-1">
            <Routes>
              <Route path="*" element={<MetricsPage />} />
            </Routes>
          </main>
        </div>
      </LangProvider>
    </BrowserRouter>
  );
}
