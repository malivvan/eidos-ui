// The ontology page: the declared model, the instances the brain holds, and the
// model's saved versions. The tab and each tab's own parameters live in the URL
// (see lib/ontologyTabs). A short guide sits above the tabs so the operator can
// use the page without external documentation.

import { useCallback, useMemo, useRef } from "react";
import { useSearchParams } from "react-router";
import { Page } from "@/components/page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLang } from "@/lib/i18n";
import { InstancesPanel } from "@ontology/components/InstancesPanel";
import { ONTOLOGY_TEXT } from "@ontology/lib/ontologyStrings";
import { ONTOLOGY_PAGE_TEXT } from "@ontology/lib/strings";
import { ontologyTabs, readTab, switchTab, type OntologyTab } from "@ontology/lib/ontologyTabs";
import { OntologyPanel } from "@ontology/pages/OntologyPanel";
import { VersionsPanel } from "@ontology/pages/VersionsPanel";

export function OntologyPage() {
  const [params, setParams] = useSearchParams();
  const tabs = useMemo(() => ontologyTabs(), []);
  const tab = readTab(params, tabs);
  const lang = useLang();
  const t = ONTOLOGY_TEXT[lang];
  const page = ONTOLOGY_PAGE_TEXT[lang];

  // The schema the model tab last drew, for the versions tab to open on.
  const schemaOnScreen = useRef("");
  const onVersionsSchema = useCallback((schema: string) => {
    schemaOnScreen.current = schema;
  }, []);

  const list = (
    <TabsList>
      <TabsTrigger value="ontology">{t.title}</TabsTrigger>
      <TabsTrigger value="instances">{t.instances}</TabsTrigger>
      <TabsTrigger value="versions">{t.versions}</TabsTrigger>
    </TabsList>
  );

  return (
    <>
      <Page className="max-w-7xl">
        <section className="rounded-xl border bg-card p-4">
          <h2 className="text-lg font-semibold tracking-tight">{page.guideTitle}</h2>
          <p className="mt-1 max-w-prose text-sm text-muted-foreground">{page.guideBody}</p>
          <dl className="mt-3 grid gap-3 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-medium">{page.guideModelTitle}</dt>
              <dd className="mt-0.5 text-xs text-muted-foreground">{page.guideModel}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium">{page.guideInstancesTitle}</dt>
              <dd className="mt-0.5 text-xs text-muted-foreground">{page.guideInstances}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium">{page.guideVersionsTitle}</dt>
              <dd className="mt-0.5 text-xs text-muted-foreground">{page.guideVersions}</dd>
            </div>
          </dl>
        </section>
      </Page>

      <Tabs
        value={tab}
        onValueChange={(value) => {
          const next: OntologyTab =
            value === "versions" ? "versions" : value === "instances" ? "instances" : "ontology";
          // A tab is not a place Back should walk through.
          setParams((current) => switchTab(current, next, next === "versions" ? schemaOnScreen.current : ""), {
            replace: true,
          });
        }}
        className="gap-0"
      >
        <TabsContent value="ontology">
          <OntologyPanel tabs={list} onVersionsSchema={onVersionsSchema} />
        </TabsContent>
        <TabsContent value="instances">
          <InstancesPanel tabs={list} />
        </TabsContent>
        <TabsContent value="versions">
          <VersionsPanel tabs={list} />
        </TabsContent>
      </Tabs>
    </>
  );
}
