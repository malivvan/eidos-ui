// The ontology page: the declared model, the instances the brain holds, and the
// model's saved versions. The tab and each tab's own parameters live in the URL
// (see lib/ontologyTabs). Help lives in the workflow itself: the empty state,
// the draft notice and the controls that change what is shown.

import { useCallback, useMemo, useRef } from "react";
import { useSearchParams } from "react-router";
import { Page, PageHeader } from "@/components/page";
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
  const texts = ONTOLOGY_TEXT[lang];
  const page = ONTOLOGY_PAGE_TEXT[lang];

  // The schema the model tab last drew, for the versions tab to open on.
  const schemaOnScreen = useRef("");
  const onVersionsSchema = useCallback((schema: string) => {
    schemaOnScreen.current = schema;
  }, []);

  const list = (
    <TabsList>
      <TabsTrigger value="ontology">{texts.model}</TabsTrigger>
      <TabsTrigger value="instances">{texts.instances}</TabsTrigger>
      <TabsTrigger value="versions">{texts.versions}</TabsTrigger>
    </TabsList>
  );

  return (
    <Page className="max-w-7xl space-y-4">
      <PageHeader title={page.title} description={page.description} />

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
        className="gap-4"
      >
        {list}
        <TabsContent value="ontology">
          <OntologyPanel onVersionsSchema={onVersionsSchema} />
        </TabsContent>
        <TabsContent value="instances">
          <InstancesPanel />
        </TabsContent>
        <TabsContent value="versions">
          <VersionsPanel />
        </TabsContent>
      </Tabs>
    </Page>
  );
}
