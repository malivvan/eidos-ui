import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, RefreshCw, Search } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { AuthorityChip, GatedChip, KindChip, TypeChip } from "@/components/chips";
import { Empty, Page, PageHeader } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLang, useText } from "@/lib/i18n";
import {
  filterRoster,
  formatTrust,
  isProposedName,
  rosterKinds,
  sortRoster,
  type AuthorityFilter,
  type RosterSort,
  type SortDirection,
} from "@/lib/people";
import { AUTHORITY_TEXT, kindName } from "@/lib/peopleText";
import { cn } from "@/lib/utils";
import { ConsentPanel } from "@people/components/ConsentPanel";
import { PeopleOperations } from "@people/components/PeopleOperations";
import { SharingPolicy } from "@people/components/SharingPolicy";
import { usePeopleData, type PeopleData, type PeopleSources } from "@people/lib/usePeopleData";
import { PersonPage } from "@people/pages/PersonPage";
import { PEOPLE_TEXT, type PeopleText } from "@people/lib/strings";

/** The labels for the five read surfaces, in the notice that names a failure. */
function sourceLabels(t: PeopleText): Record<keyof PeopleSources, string> {
  return {
    graph: t.sourceGraph,
    schema: t.sourceSchema,
    interpersonal: t.sourceInterpersonal,
    consents: t.sourceConsents,
    memories: t.sourceMemories,
    sharing: t.sourceSharing,
  };
}

/**
 * The roster.
 *
 * A table of the people the graph knows and the people the interpersonal edges
 * name, merged by profile id. Every value is one the host actually sends: a
 * name and a type from the graph, a kind, trust and origin from the trust edge.
 * The host has no last-interaction read for this page, so that column says so
 * instead of guessing from the graph's change feed.
 */
function PeopleRoster({ data }: { data: PeopleData }) {
  const t = useText(PEOPLE_TEXT);
  const lang = useLang();
  const [query, setQuery] = useState("");
  const [authority, setAuthority] = useState<AuthorityFilter>("all");
  const [kind, setKind] = useState("all");
  const [sort, setSort] = useState<RosterSort>("name");
  const [direction, setDirection] = useState<SortDirection>("asc");

  const kinds = useMemo(() => rosterKinds(data.rows), [data.rows]);
  const rows = useMemo(
    () => sortRoster(filterRoster(data.rows, { query, authority, kind }), sort, direction),
    [data.rows, query, authority, kind, sort, direction],
  );
  const labels = sourceLabels(t);
  const failures = (Object.keys(labels) as (keyof PeopleSources)[])
    .filter((key) => data.errors[key])
    .map((key) => ({ key, label: labels[key], error: data.errors[key] }));

  const bothUnread = data.rows.length === 0 && !!data.errors.graph && !!data.errors.interpersonal;

  let body;
  if (data.loading && data.rows.length === 0) {
    body = <Empty title={t.loading} />;
  } else if (bothUnread) {
    body = (
      <Empty title={t.loadError}>
        {t.sourceGraph}: {data.errors.graph}. {t.sourceInterpersonal}: {data.errors.interpersonal}.
      </Empty>
    );
  } else if (data.rows.length === 0) {
    body = (
      <div className="space-y-3">
        <Empty title={t.emptyTitle}>{t.emptyHint}</Empty>
        {!data.errors.graph && (
          <p className="text-center text-sm">
            <a
              href="../settings/?tab=classification"
              className="text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              {t.classificationLink}
            </a>
          </p>
        )}
      </div>
    );
  } else {
    body = (
      <>
        <div className="mb-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <label className="relative block min-w-0">
            <span className="sr-only">{t.searchPlaceholder}</span>
            <Search aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.searchPlaceholder}
              className="pl-8"
            />
          </label>
          <label className="block min-w-0">
            <span className="sr-only">{t.filterAuthority}</span>
            <Select value={authority} onValueChange={(value) => setAuthority(value as AuthorityFilter)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t.allAuthorities} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t.allAuthorities}</SelectItem>
                {(["operator", "companion", "pending", "none"] as const).map((value) => (
                  <SelectItem key={value} value={value}>
                    {AUTHORITY_TEXT[lang].labels[value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <label className="block min-w-0">
            <span className="sr-only">{t.filterKind}</span>
            <Select value={kind} onValueChange={setKind}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t.allKinds} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t.allKinds}</SelectItem>
                {kinds.map((value) => (
                  <SelectItem key={value} value={value}>
                    {kindName(lang, value)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <div className="flex gap-2">
            <label className="block min-w-0 flex-1">
              <span className="sr-only">{t.sortBy}</span>
              <Select value={sort} onValueChange={(value) => setSort(value as RosterSort)}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t.sortBy} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="name">{t.sortName}</SelectItem>
                  <SelectItem value="trust">{t.sortTrust}</SelectItem>
                  <SelectItem value="edges">{t.sortEdges}</SelectItem>
                  <SelectItem value="last">{t.sortLast}</SelectItem>
                </SelectContent>
              </Select>
            </label>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={direction === "asc" ? t.ascending : t.descending}
              title={direction === "asc" ? t.ascending : t.descending}
              onClick={() => setDirection((current) => (current === "asc" ? "desc" : "asc"))}
            >
              {direction === "asc" ? <ArrowUp aria-hidden /> : <ArrowDown aria-hidden />}
            </Button>
          </div>
        </div>

        {rows.length === 0 ? (
          <Empty title={t.noMatch}>{t.noMatchHint}</Empty>
        ) : (
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full min-w-[36rem] text-sm">
              <caption className="sr-only">{t.title}</caption>
              <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">{t.colName}</th>
                  <th scope="col" className="hidden px-3 py-2 font-medium md:table-cell">{t.colType}</th>
                  <th scope="col" className="hidden px-3 py-2 font-medium lg:table-cell">{t.colKinds}</th>
                  <th scope="col" className="px-3 py-2 font-medium">{t.colOrigin}</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">{t.colTrust}</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">{t.colEdges}</th>
                  <th scope="col" className="hidden px-3 py-2 font-medium xl:table-cell">{t.colLast}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((row) => (
                  <tr key={row.key} className="align-top transition-colors hover:bg-muted/30">
                    <td className="px-3 py-2">
                      <Link
                        to={`./?id=${encodeURIComponent(row.key)}`}
                        aria-label={t.openPerson(row.name)}
                        className="font-medium text-foreground underline decoration-transparent underline-offset-2 outline-none transition-colors hover:text-primary hover:decoration-primary/40 focus-visible:ring-2 focus-visible:ring-ring/50"
                      >
                        {row.name}
                      </Link>
                      <p className="mt-0.5 font-mono text-[0.66rem] text-muted-foreground [overflow-wrap:anywhere]">
                        {row.profileId ?? row.nodeId}
                      </p>
                      {!row.nodeId && (
                        <span className="mt-0.5 inline-block rounded-full border border-dashed px-1.5 text-[0.62rem] text-muted-foreground">
                          {t.unresolved}
                        </span>
                      )}
                      {isProposedName(row.name) && (
                        <span className="mt-0.5 ml-1 inline-block rounded-full border border-dashed px-1.5 text-[0.62rem] text-muted-foreground">
                          {lang === "zh" ? "同伴命名" : "companion-named"}
                        </span>
                      )}
                    </td>
                    <td className="hidden px-3 py-2 md:table-cell">
                      {row.type ? <TypeChip type={row.type} /> : <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className="hidden px-3 py-2 lg:table-cell">
                      {row.kinds.length > 0 ? (
                        <span className="flex flex-wrap gap-1">
                          {row.kinds.map((value) => <KindChip key={value} kind={value} />)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <span className="flex flex-wrap items-center gap-1">
                        <AuthorityChip authority={row.authority} />
                        {row.gated && <GatedChip />}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      <span>{formatTrust(row.currentTrust)}</span>
                      {row.currentTrust !== null && row.maxTrust !== null && row.currentTrust !== row.maxTrust && (
                        <span className="block text-[0.62rem] text-muted-foreground">
                          {t.trustMax(formatTrust(row.maxTrust))}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      <span title={t.edgeCountHint(row.edges.length, row.graphDegree)}>{row.edges.length}</span>
                    </td>
                    <td className="hidden px-3 py-2 text-muted-foreground xl:table-cell">
                      <span title={t.lastUnavailable}>—</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </>
    );
  }

  return (
    <Page className="max-w-6xl">
      <PageHeader
        title={t.title}
        description={t.description}
        actions={
          <Button variant="outline" size="sm" onClick={data.reload} disabled={data.loading}>
            <RefreshCw aria-hidden className={cn(data.loading && "animate-spin motion-reduce:animate-none")} />
            {data.loading ? t.loading : t.retry}
          </Button>
        }
      />

      {failures.length > 0 && (
        <div
          role="status"
          className="mb-4 rounded-lg border border-authority-pending/40 bg-authority-pending-soft px-3 py-2 text-xs text-authority-pending-ink"
        >
          <p className="font-medium">{t.sourcesUnavailable}</p>
          <ul className="mt-1 space-y-0.5">
            {failures.map((failure) => (
              <li key={failure.key}>
                <span className="font-medium">{failure.label}:</span>{" "}
                <span className="text-muted-foreground">{failure.error}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {body}

      <SharingPolicy data={data} />
      <ConsentPanel data={data} />
      <PeopleOperations data={data} />
    </Page>
  );
}

/**
 * The people view's entry: the roster, or one person's page when the address
 * names them (?id=). Keeping the person in the query means the host serves one
 * document for the mount, exactly like the settings and tools pages.
 */
export function PeoplePage() {
  const data = usePeopleData();
  const [params] = useSearchParams();
  const id = params.get("id");
  if (id) return <PersonPage id={id} data={data} />;
  return <PeopleRoster data={data} />;
}
