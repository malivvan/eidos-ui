// The settings console.
//
// The page is generated: the host sends its operations, each with the fields it
// takes, and this file turns that into forms. Nothing here knows what a memory
// or a lifeboat is — that is the whole point of the schema, and it is why a new
// operation is a data entry on the host's side and no change here.
//
// The console is four sections (Identity · Sharing & Consent · Appearance ·
// Destructive Actions) rather than one tab per host group. The host's groups still name
// themselves inside a section, and the section mapping is the pure rules in
// lib/sections. Interpersonal operations live in People; memory, episode,
// knowledge, conflict, behavior and companion-state operations live in Memory.
// They are filtered out here rather than duplicated or stubbed. An old tab for
// one of those moved groups lands on a short card that leads to its home.

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { Empty, Page, PageHeader } from "@/components/page";
import { OperationForm, type Outcome } from "@/components/manage/OperationForm";
import { Button } from "@/components/ui/button";
import { hasClassification } from "@/lib/classification";
import { LANGS, useLang, useSetLang, useText } from "@/lib/i18n";
import { curationGroupForHostGroup } from "@/lib/memory";
import { setMode, useMode } from "@/lib/theme";
import { VIEW_TEXT } from "@/lib/viewText";
import { cn } from "@/lib/utils";
import { consoleApi, type ConsoleSchema } from "@settings/api";
import {
  firstSectionWithContent,
  movedTarget,
  sectionForKey,
  sectionsFor,
  SETTINGS_SECTIONS,
  type MovedTarget,
  type SettingsSection,
} from "@settings/lib/sections";
import { groupLabel, SETTINGS_TEXT } from "@settings/lib/strings";
import { ClassificationPage } from "@settings/pages/ClassificationPage";
import { DestructivePage } from "@settings/pages/DestructivePage";
import { ModelsPage } from "@settings/pages/ModelsPage";

export function ConsolePage() {
  const t = useText(SETTINGS_TEXT);
  const [schema, setSchema] = useState<ConsoleSchema | null>(null);
  const [loadError, setLoadError] = useState("");
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  // The section is in the address (?tab=identity), so a link opens the console
  // on one section. A host group or the old classification tab still resolves
  // to the section that holds it.
  const [params, setParams] = useSearchParams();

  useEffect(() => {
    const controller = new AbortController();
    consoleApi
      .operations({ signal: controller.signal })
      .then((value) => setSchema(value))
      .catch((err: unknown) => {
        if ((err as Error)?.name === "AbortError") return;
        setLoadError((err as Error)?.message ?? String(err));
      });
    return () => controller.abort();
  }, []);

  // The review queue is a page-owned editor for two operations the host already
  // declares; it is offered only when both are present, and its generic forms
  // are not drawn beside it.
  const offerClassification =
    schema?.available === true && hasClassification(schema?.operations ?? []);
  const sections = useMemo(
    () => sectionsFor(schema?.operations ?? [], { classification: offerClassification }),
    [schema, offerClassification],
  );
  const named = params.get("tab") ?? "";
  const moved = movedTarget(named);
  const requested = moved ? null : sectionForKey(named);
  const section = requested ?? firstSectionWithContent(sections);
  const movedHref =
    moved === "memory"
      ? named === "memory"
        ? "../memory/"
        : `../memory/?tab=curation&group=${encodeURIComponent(curationGroupForHostGroup(named))}`
      : moved === "people"
        ? named === "consent"
          ? "../people/#consent"
          : named === "sharing" || named === "Sharing"
            ? "../people/#sharing"
            : "../people/"
        : "";
  const setSection = (next: SettingsSection) =>
    setParams(
      (current) => {
        const query = new URLSearchParams(current);
        query.set("tab", next);
        return query;
      },
      { replace: true },
    );

  let body;
  if (loadError) {
    body = <Empty title={t.error}>{loadError}</Empty>;
  } else if (!schema) {
    body = <Empty title={t.loading}>{t.readOnlyHint}</Empty>;
  } else if (!schema.available) {
    body = <Empty title={t.unavailable}>{schema.reason}</Empty>;
  } else if (section === "destructive") {
    // The section owns its controls; the generic form never draws one of these.
    body = <DestructivePage schema={schema} runner={consoleApi.run} />;
  } else if (schema.operations.length === 0) {
    body = <Empty title={t.noOperations} />;
  } else if (sections[section].length === 0) {
    body = <Empty title={t.noOperationsInSection} />;
  } else {
    body = (
      <div className="space-y-6">
        {sections[section].map((block) =>
          block.classification ? (
            <ClassificationPage key={block.group} />
          ) : (
            <section key={block.group} id={`settings-${slug(block.group)}`}>
              <h3 className="mb-2 text-sm font-semibold">{groupLabel(t, block.group)}</h3>
              <div className="space-y-4">
                {block.operations.map((operation) =>
                  operation.id === "settings.save.models" ? (
                    <ModelsPage
                      key={operation.id}
                      operation={operation}
                      runner={consoleApi.run}
                      outcome={outcomes[operation.id]}
                      onOutcome={(next) =>
                        setOutcomes((current) => ({ ...current, [operation.id]: next }))
                      }
                    />
                  ) : (
                    <OperationForm
                      key={operation.id}
                      operation={operation}
                      runner={consoleApi.run}
                      t={t}
                      outcome={outcomes[operation.id]}
                      onOutcome={(next) =>
                        setOutcomes((current) => ({ ...current, [operation.id]: next }))
                      }
                    />
                  ),
                )}
              </div>
            </section>
          ),
        )}
      </div>
    );
  }

  return (
    <Page className="max-w-6xl">
      <PageHeader title={t.title} description={t.description} />
      <div className="grid gap-6 lg:grid-cols-[12rem_minmax(0,1fr)]">
        <nav
          aria-label={t.sectionsNav}
          className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
        >
          {SETTINGS_SECTIONS.map((item) => {
            const count = sections[item].reduce(
              (total, block) => total + block.operations.length + (block.classification ? 1 : 0),
              0,
            );
            const active = !moved && item === section;
            return (
              <button
                key={item}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => setSection(item)}
                className={cn(
                  "flex shrink-0 items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50",
                  active
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                <span className="whitespace-nowrap">{t.sections[item]}</span>
                {item !== "appearance" && count > 0 && (
                  <span className="font-mono text-[0.66rem] tabular-nums opacity-60">{count}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="min-w-0">
          {moved ? (
            <MovedSection target={moved} href={movedHref} />
          ) : (
            <>
              <header className="mb-4">
                <h2 className="text-lg font-semibold tracking-tight">{t.sections[section]}</h2>
                <p className="mt-1 max-w-prose text-sm text-muted-foreground">{t.sectionDescriptions[section]}</p>
              </header>
              {section === "appearance" ? <AppearanceSection /> : body}
            </>
          )}
        </div>
      </div>
    </Page>
  );
}

/** An old tab whose operations moved: say where they went and offer the trip. */
function MovedSection({ target, href }: { target: MovedTarget; href: string }) {
  const t = useText(SETTINGS_TEXT);
  const memory = target === "memory";
  return (
    <section className="rounded-xl border border-dashed px-6 py-10 text-center">
      <p className="text-sm font-medium">{memory ? t.movedMemoryTitle : t.movedPeopleTitle}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
        {memory ? t.movedMemoryBody : t.movedPeopleBody}
      </p>
      <div className="mt-3">
        <Button asChild size="sm">
          <a href={href}>{memory ? t.openMemory : t.openPeople}</a>
        </Button>
      </div>
    </section>
  );
}

/** A stable fragment for a group's heading, without inventing an operation id. */
function slug(group: string): string {
  return group.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-");
}

/**
 * Appearance is page-owned, not a host group: the theme and the language are
 * the shared stores the top bar already uses, so this section is a second
 * control over one choice, never a second choice.
 */
function AppearanceSection() {
  const t = useText(SETTINGS_TEXT);
  const lang = useLang();
  const setLang = useSetLang();
  const mode = useMode();
  const view = VIEW_TEXT[lang];
  return (
    <section className="rounded-xl border bg-card p-4">
      <header>
        <h3 className="text-sm font-semibold">{t.appearanceTitle}</h3>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.appearanceDescription}</p>
      </header>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <fieldset>
          <legend className="mb-1 text-xs font-medium text-muted-foreground">{t.themeChoice}</legend>
          <div className="flex flex-wrap gap-1.5">
            {(["light", "dark", "auto"] as const).map((value) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={mode === value ? "default" : "outline"}
                aria-pressed={mode === value}
                onClick={() => setMode(value)}
              >
                {view[value]}
              </Button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-1 text-xs font-medium text-muted-foreground">{t.languageChoice}</legend>
          <div className="flex flex-wrap gap-1.5">
            {LANGS.map((value) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={lang === value ? "default" : "outline"}
                aria-pressed={lang === value}
                lang={value === "zh" ? "zh-CN" : "en"}
                onClick={() => setLang(value)}
              >
                {view.langName[value]}
              </Button>
            ))}
          </div>
        </fieldset>
      </div>
      <p className="mt-3 max-w-prose text-xs text-muted-foreground">{t.appearanceNote}</p>
    </section>
  );
}
