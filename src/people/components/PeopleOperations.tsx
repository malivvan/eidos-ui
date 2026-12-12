import { OperationForm } from "@/components/manage/OperationForm";
import { useLang, useText } from "@/lib/i18n";
import { peopleOperations } from "@/lib/people";
import { PEOPLE_TEXT } from "@people/lib/strings";
import type { PeopleData } from "@people/lib/usePeopleData";

/**
 * The profile operations that used to live in Settings — meet, interact, note,
 * forget — rendered with the same generic form the console uses.
 *
 * The interpersonal edge operations are not here: the roster, the person page
 * and the graph's person panel own them with dedicated editors. What remains is
 * the long tail of profile management, kept in one collapsed panel so the
 * roster stays the page's first reading.
 */
export function PeopleOperations({ data }: { data: PeopleData }) {
  const t = useText(PEOPLE_TEXT);
  const lang = useLang();
  const operations = data.schema ? peopleOperations(data.schema.operations) : [];
  const available = data.schema?.available === true && operations.length > 0 && !data.errors.schema;

  return (
    <details className="mt-8 rounded-xl border bg-card p-4">
      <summary className="cursor-pointer text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
        {t.peopleOpsTitle}
      </summary>
      <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.peopleOpsDescription}</p>

      {data.errors.schema && (
        <p className="mt-2 rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-xs text-destructive">
          {t.peopleOpsUnavailable}: {data.errors.schema}
        </p>
      )}
      {!available && !data.errors.schema && (
        <p className="mt-2 text-xs text-muted-foreground">{t.peopleOpsUnavailable}</p>
      )}
      {available && (
        <div className="mt-3 space-y-4">
          {operations.map((operation) => (
            <OperationForm
              key={operation.id}
              operation={operation}
              runner={data.runner}
              t={PEOPLE_TEXT[lang]}
            />
          ))}
        </div>
      )}
    </details>
  );
}
