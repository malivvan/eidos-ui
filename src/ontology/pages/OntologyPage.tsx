import { Empty, Page, PageHeader } from "@/components/page";
import { useText } from "@/lib/i18n";
import { ONTOLOGY_PAGE_TEXT } from "@ontology/lib/strings";

/** The ontology page's entry; the model and instance browser are built on it. */
export function OntologyPage() {
  const t = useText(ONTOLOGY_PAGE_TEXT);
  return (
    <Page className="max-w-6xl">
      <PageHeader title={t.title} description={t.description} />
      <Empty title={t.placeholderTitle}>{t.placeholderBody}</Empty>
    </Page>
  );
}
