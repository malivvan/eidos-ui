import { Empty, Page, PageHeader } from "@/components/page";
import { useText } from "@/lib/i18n";
import { MEMORY_TEXT } from "@memory/lib/strings";

/** The memory page's entry; browse, write, search and curation are built on it. */
export function MemoryPage() {
  const t = useText(MEMORY_TEXT);
  return (
    <Page className="max-w-6xl">
      <PageHeader title={t.title} description={t.description} />
      <Empty title={t.placeholderTitle}>{t.placeholderBody}</Empty>
    </Page>
  );
}
