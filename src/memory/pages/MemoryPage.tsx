import { useSearchParams } from "react-router";
import { RefreshCw } from "lucide-react";
import { Empty, Page, PageHeader } from "@/components/page";
import { Button } from "@/components/ui/button";
import { useText } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { BrowsePanel } from "@memory/components/BrowsePanel";
import { ClassificationQueue } from "@memory/components/ClassificationQueue";
import { CurationPanel } from "@memory/components/CurationPanel";
import { MemoryDetail } from "@memory/components/MemoryDetail";
import { SearchPanel } from "@memory/components/SearchPanel";
import { WritePanel } from "@memory/components/WritePanel";
import { MEMORY_TEXT, type MemoryTab } from "@memory/lib/strings";
import { useMemoryData } from "@memory/lib/useMemoryData";

const TABS: readonly MemoryTab[] = ["browse", "search", "write", "curation", "classification"];

function tabOf(value: string | null): MemoryTab {
  return value === "search" || value === "write" || value === "curation" || value === "classification" ? value : "browse";
}

/** The memory browser: one document, `?id=` for a memory, `?tab=` for a surface. */
export function MemoryPage() {
  const t = useText(MEMORY_TEXT);
  const data = useMemoryData();
  const [params, setParams] = useSearchParams();
  const tab = tabOf(params.get("tab"));
  const id = params.get("id") ?? "";
  const subject = params.get("subject") ?? "";

  const openMemory = (memoryId: string) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      next.set("tab", "browse");
      next.set("id", memoryId);
      return next;
    });
  const setTab = (next: MemoryTab) =>
    setParams((current) => {
      const query = new URLSearchParams(current);
      query.set("tab", next);
      query.delete("id");
      return query;
    });
  const back = () =>
    setParams((current) => {
      const query = new URLSearchParams(current);
      query.delete("id");
      return query;
    });
  const clearSubject = () =>
    setParams((current) => {
      const query = new URLSearchParams(current);
      query.delete("subject");
      return query;
    });

  if (id) {
    const memory = data.memories.find((row) => row.id === id);
    if (memory) {
      return (
        <Page className="max-w-6xl">
          <MemoryDetail memory={memory} data={data} onBack={back} />
        </Page>
      );
    }
    return (
      <Page className="max-w-6xl">
        <Button type="button" variant="ghost" size="sm" onClick={back}>
          {t.detailBack}
        </Button>
        <div className="mt-4">
          <Empty title={data.loading ? t.loading : t.detailNotFound}>
            {data.loading ? undefined : id}
          </Empty>
        </div>
      </Page>
    );
  }

  return (
    <Page className="max-w-6xl">
      <PageHeader
        title={t.title}
        description={t.description}
        actions={
          <Button type="button" variant="outline" size="sm" onClick={data.reload} disabled={data.loading}>
            <RefreshCw aria-hidden className={cn(data.loading && "animate-spin motion-reduce:animate-none")} />
            {data.loading ? t.loading : t.retry}
          </Button>
        }
      />

      <div role="tablist" aria-label={t.title} className="mb-4 flex flex-wrap gap-1.5">
        {TABS.map((value) => (
          <Button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            size="sm"
            variant={tab === value ? "default" : "outline"}
            onClick={() => setTab(value)}
          >
            {t.tabs[value]}
          </Button>
        ))}
      </div>

      {tab === "browse" && (
        <BrowsePanel data={data} subject={subject} onOpen={openMemory} onClearSubject={clearSubject} />
      )}
      {tab === "search" && <SearchPanel data={data} onOpen={openMemory} />}
      {tab === "write" && <WritePanel data={data} />}
      {tab === "curation" && <CurationPanel data={data} group={params.get("group") ?? ""} />}
      {tab === "classification" && <ClassificationQueue data={data} />}
    </Page>
  );
}
