import { Empty, Page, PageHeader } from "@/components/page";
import { useText } from "@/lib/i18n";
import { PEOPLE_TEXT } from "@people/lib/strings";

/**
 * The people view's entry. The roster, the filters and the person detail are
 * built on top of the shared frame; until they load, the page says what it is
 * and why a list can start sparse.
 */
export function PeoplePage() {
  const t = useText(PEOPLE_TEXT);
  return (
    <Page className="max-w-6xl">
      <PageHeader title={t.title} description={t.description} />
      <Empty title={t.emptyTitle}>{t.emptyHint}</Empty>
    </Page>
  );
}
