// The consolidated Models section.
//
// Five role cards (companion, planner, executor, listener, speaker) read the
// host's stored configuration from /api/models and save through the console's
// ordinary settings.save.models operation. The provider selectors come from the
// host's own preset catalogs, so the page never invents an endpoint or dialect;
// an empty model box stays empty until the operator (or a provider change) fills
// it, and an empty key box keeps the stored secret.

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/page";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { isAbort } from "@/lib/client";
import { useText } from "@/lib/i18n";
import type { ConsoleOperation, OperationRunner } from "@/lib/manage";
import { modelsApi } from "@settings/api";
import { SETTINGS_TEXT } from "@settings/lib/strings";
import {
  applyProviderChange,
  formFromResponse,
  payloadFromForm,
  SPEECH_ROLES,
  TEXT_ROLES,
  variantFromSelect,
  variantSelectValue,
  type ModelsForm,
  type ModelsResponse,
  type ProviderPreset,
  type RoleForm,
  type RoleKey,
} from "@settings/lib/models";
import type { Outcome } from "@/components/manage/OperationForm";

export interface ModelsPageProps {
  operation: ConsoleOperation;
  runner: OperationRunner;
  outcome?: Outcome;
  onOutcome?: (next: Outcome) => void;
}

const ROLE_TITLES: Record<RoleKey, "companion" | "planner" | "executor" | "listener" | "speaker"> = {
  companion: "companion",
  planner: "planner",
  executor: "executor",
  listener: "listener",
  speaker: "speaker",
};

export function ModelsPage({ operation, runner, outcome, onOutcome }: ModelsPageProps) {
  const t = useText(SETTINGS_TEXT);
  const m = t.models;
  const [meta, setMeta] = useState<ModelsResponse | null>(null);
  const [form, setForm] = useState<ModelsForm | null>(null);
  const [loadError, setLoadError] = useState("");
  const [ownOutcome, setOwnOutcome] = useState<Outcome | undefined>(undefined);
  const current = outcome ?? ownOutcome;
  const setCurrent: (next: Outcome) => void = onOutcome ?? setOwnOutcome;

  const load = (signal?: AbortSignal) =>
    modelsApi
      .get(signal)
      .then((response) => {
        setMeta(response);
        setForm(formFromResponse(response));
        setLoadError("");
      })
      .catch((err: unknown) => {
        if (isAbort(err)) return;
        setLoadError(err instanceof Error ? err.message : String(err));
      });

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, []);

  const providers = useMemo(() => meta?.providers ?? [], [meta]);
  const speechProviders = useMemo(() => meta?.speechProviders ?? [], [meta]);
  const available = meta?.available ?? [];

  if (loadError) return <Empty title={t.error}>{loadError}</Empty>;
  if (!form) return <Empty title={m.loading} />;

  const updateRole = (key: RoleKey, patch: Partial<RoleForm>) => {
    setForm((currentForm) => (currentForm ? { ...currentForm, [key]: { ...currentForm[key], ...patch } } : currentForm));
  };

  const changeProvider = (key: RoleKey, providerID: string) => {
    const presets: readonly ProviderPreset[] = SPEECH_ROLES.includes(key) ? speechProviders : providers;
    setForm((currentForm) =>
      currentForm
        ? { ...currentForm, [key]: applyProviderChange(currentForm[key], key, providerID, presets) }
        : currentForm,
    );
  };

  const save = () => {
    setCurrent({ running: true });
    runner("settings.save.models", payloadFromForm(form))
      .then(() => {
        setCurrent({ running: false });
        void load();
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : String(err);
        setCurrent({ running: false, error: message.slice(0, 2000) });
      });
  };

  const renderRole = (key: RoleKey) => {
    const role = form[key];
    const isSpeech = SPEECH_ROLES.includes(key);
    const presets = isSpeech ? speechProviders : providers;
    const known = presets.some((preset) => preset.id === role.provider);
    const providerOptions = known || !role.provider
      ? presets
      : [{ id: role.provider, label: role.provider, description: "", baseUrl: "", kind: isSpeech ? "speech" : "chat" }, ...presets];
    const selected = presets.find((preset) => preset.id === role.provider);
    const title = m[ROLE_TITLES[key]];
    const help = m[`${ROLE_TITLES[key]}Help` as const];
    return (
      <section key={key} className="rounded-xl border bg-card p-4" aria-label={title}>
        <header className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">{title}</h3>
            <p className="mt-1 max-w-prose text-xs text-muted-foreground">{help}</p>
          </div>
          {isSpeech && (
            <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
              <span>{m.enabled}</span>
              <Switch
                checked={role.enabled}
                onCheckedChange={(next) => updateRole(key, { enabled: next })}
                aria-label={m.enabled}
              />
            </label>
          )}
        </header>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={m.provider}>
            <Select value={role.provider || undefined} onValueChange={(value) => changeProvider(key, value)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={m.providerPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {providerOptions.map((preset) => (
                  <SelectItem key={preset.id} value={preset.id}>
                    {preset.label || preset.id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label={m.baseUrl}>
            <Input
              value={role.baseUrl}
              placeholder={selected?.baseUrl || "https://…"}
              onChange={(event) => updateRole(key, { baseUrl: event.target.value })}
            />
          </Field>
          <Field label={m.apiKey} hint={role.apiKeyStored ? m.apiKeyStored : m.apiKeyMissing}>
            <Input
              type="password"
              autoComplete="new-password"
              value={role.apiKey}
              placeholder={role.apiKeyStored ? m.apiKeyKeep : m.apiKeyEnter}
              onChange={(event) => updateRole(key, { apiKey: event.target.value })}
            />
          </Field>
          <Field label={m.model}>
            <Input
              value={role.model}
              list={isSpeech ? undefined : "eidos-model-list"}
              placeholder={m.modelPlaceholder}
              onChange={(event) => updateRole(key, { model: event.target.value })}
            />
          </Field>
          {!isSpeech && (
            <>
              <Field label={m.variant}>
                <Select
                  value={variantSelectValue(role.variant)}
                  onValueChange={(value) => updateRole(key, { variant: variantFromSelect(value) })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__inherit__">{m.variantInherit}</SelectItem>
                    <SelectItem value="openai">openai</SelectItem>
                    <SelectItem value="glm">glm</SelectItem>
                    <SelectItem value="deepseek">deepseek</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <details className="sm:col-span-2 rounded-lg border bg-muted/20 px-3 py-2">
                <summary className="cursor-pointer text-xs font-medium text-muted-foreground">{m.advanced}</summary>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Field label={m.fallbacks} hint={m.fallbacksHint}>
                    <Input
                      value={role.fallbacks}
                      placeholder={m.fallbacksPlaceholder}
                      onChange={(event) => updateRole(key, { fallbacks: event.target.value })}
                    />
                  </Field>
                  <Field label={m.contextWindow}>
                    <Input
                      type="number"
                      value={role.contextWindow}
                      placeholder={m.contextWindowPlaceholder}
                      onChange={(event) => updateRole(key, { contextWindow: event.target.value })}
                    />
                  </Field>
                </div>
              </details>
            </>
          )}
          {key === "listener" && (
            <Field label={m.language}>
              <Input
                value={role.language}
                placeholder={m.languagePlaceholder}
                onChange={(event) => updateRole(key, { language: event.target.value })}
              />
            </Field>
          )}
          {key === "speaker" && (
            <Field label={m.voiceId}>
              <Input
                value={role.voiceId}
                placeholder={m.voiceIdPlaceholder}
                onChange={(event) => updateRole(key, { voiceId: event.target.value })}
              />
            </Field>
          )}
        </div>
      </section>
    );
  };

  return (
    <section className="space-y-5">
      <header>
        <h2 className="text-sm font-semibold">{operation.label}</h2>
        {operation.help && <p className="mt-1 max-w-prose text-xs text-muted-foreground">{operation.help}</p>}
        <p className="mt-1 text-xs text-muted-foreground">{m.restartNote}</p>
        {meta?.listingError && (
          <p className="mt-2 text-xs text-muted-foreground">
            {m.listingError}: {meta.listingError}
          </p>
        )}
      </header>
      <datalist id="eidos-model-list">
        {available.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{m.textGroup}</h3>
        {TEXT_ROLES.map((key) => renderRole(key))}
      </div>

      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{m.speechGroup}</h3>
        {SPEECH_ROLES.map((key) => renderRole(key))}
      </div>

      <section className="rounded-xl border bg-card p-4">
        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="block text-sm font-semibold">{m.guardian}</span>
            <span className="mt-1 block max-w-prose text-xs text-muted-foreground">{m.guardianHelp}</span>
          </span>
          <Switch
            checked={form.guardianEnabled}
            onCheckedChange={(next) => setForm((currentForm) => (currentForm ? { ...currentForm, guardianEnabled: next } : currentForm))}
            aria-label={m.guardian}
          />
        </label>
      </section>

      <div className="flex items-center gap-3">
        <Button size="sm" onClick={save} disabled={current?.running}>
          {current?.running ? (
            <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" />
          ) : (
            <Save aria-hidden />
          )}
          {current?.running ? m.saving : m.save}
        </Button>
        {!current?.error && !current?.running && current !== undefined && (
          <span role="status" className="text-xs text-muted-foreground">
            {m.saved}
          </span>
        )}
      </div>
      {current?.error && (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-2.5 text-xs text-destructive">
          {t.error}: {current.error}
        </p>
      )}
    </section>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-xs font-medium text-muted-foreground">
        {label}
        {hint && <span className="ml-1 font-normal text-muted-foreground/70">— {hint}</span>}
      </span>
      {children}
    </label>
  );
}
