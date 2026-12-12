// The settings console.
//
// The page is generated: the host sends its operations, each with the fields it
// takes, and this file turns that into forms. Nothing here knows what a memory
// or a lifeboat is — that is the whole point of the schema, and it is why a new
// operation is a data entry on the host's side and no change here.
//
// The tab bar is the host's groups, in the order the host listed them: an
// operation's Group is a name the host chose, not something this page derives
// from an id.

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Loader2, Play } from "lucide-react";
import { useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Empty, Page, PageHeader } from "@/components/page";
import { useText } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { consoleApi, type ConsoleField, type ConsoleOperation, type ConsoleSchema } from "@settings/api";
import { CLASSIFICATION_TAB, hasClassification } from "@settings/lib/classification";
import { groupLabel, SETTINGS_TEXT } from "@settings/lib/strings";
import { ClassificationPage } from "@settings/pages/ClassificationPage";

/** A form's values, keyed by field name. Strings everywhere: the host decodes. */
type Values = Record<string, string | boolean>;

/** One operation's outcome, kept beside its form. */
interface Outcome {
  running: boolean;
  result?: unknown;
  error?: string;
}

export function ConsolePage() {
  const t = useText(SETTINGS_TEXT);
  const [schema, setSchema] = useState<ConsoleSchema | null>(null);
  const [loadError, setLoadError] = useState("");
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  // The group is in the address (?tab=identity), so a link can open the console
  // on one set of operations; no tab named, the first is shown.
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

  const hostGroups = useMemo(() => groupOrder(schema?.operations ?? []), [schema]);
  // The review queue is a view of its own, not a host group: it is the one tab
  // that reads a list and acts per row. It is offered only when the host
  // declares both operations it needs, so a build without them has no empty tab.
  const offerClassification =
    schema?.available === true && hasClassification(schema?.operations ?? []);
  const groups = useMemo(
    () => (offerClassification ? [...hostGroups, CLASSIFICATION_TAB] : hostGroups),
    [hostGroups, offerClassification],
  );
  const named = params.get("tab") ?? "";
  const group = groups.includes(named) ? named : (groups[0] ?? "");
  const showingClassification = offerClassification && group === CLASSIFICATION_TAB;
  const setGroup = (name: string) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.set("tab", name);
        return next;
      },
      { replace: true },
    );
  const shown = useMemo(
    () => (schema?.operations ?? []).filter((op) => op.group === group),
    [schema, group],
  );

  let body: ReactNode;
  if (loadError) {
    body = <Empty title={t.error}>{loadError}</Empty>;
  } else if (!schema) {
    body = <Empty title={t.loading}>{t.readOnlyHint}</Empty>;
  } else if (!schema.available) {
    body = <Empty title={t.unavailable}>{schema.reason}</Empty>;
  } else if (schema.operations.length === 0) {
    body = <Empty title={t.noOperations} />;
  } else {
    body = (
      <>
        <div className="mb-4 flex flex-wrap gap-1.5" role="tablist" aria-label={t.title}>
          {groups.map((name) => (
            <Button
              key={name}
              role="tab"
              aria-selected={name === group}
              variant={name === group ? "default" : "outline"}
              size="sm"
              onClick={() => setGroup(name)}
            >
              {groupLabel(t, name)}
            </Button>
          ))}
        </div>
        <div className="space-y-4">
          {showingClassification ? (
            <ClassificationPage />
          ) : (
            shown.map((operation) => (
              <OperationForm
                key={operation.id}
                operation={operation}
                outcome={outcomes[operation.id]}
                onOutcome={(next) =>
                  setOutcomes((current) => ({ ...current, [operation.id]: next }))
                }
              />
            ))
          )}
        </div>
      </>
    );
  }

  return (
    <Page>
      <PageHeader title={t.title} description={t.description} />
      {body}
    </Page>
  );
}

/** The groups an operation list names, first seen first — the host's order. */
function groupOrder(operations: ConsoleOperation[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const op of operations) {
    if (op.group && !seen.has(op.group)) {
      seen.add(op.group);
      out.push(op.group);
    }
  }
  return out;
}

function OperationForm({
  operation,
  outcome,
  onOutcome,
}: {
  operation: ConsoleOperation;
  outcome?: Outcome;
  onOutcome: (next: Outcome) => void;
}) {
  const t = useText(SETTINGS_TEXT);
  const [values, setValues] = useState<Values>(() => initialValues(operation));
  // A settings read reports which secrets are stored without sending them, so a
  // secret box can say whether there is anything to keep.
  const storedSecrets = secretFlags(outcome?.result);

  const run = () => {
    if (operation.confirm && !window.confirm(operation.confirm || t.confirmDefault)) return;
    onOutcome({ running: true });
    consoleApi
      .run(operation.id, encode(operation, values))
      .then((answer) => onOutcome({ running: false, result: answer.result ?? answer }))
      .catch((err: unknown) => {
        const message = (err as Error)?.message ?? String(err);
        onOutcome({ running: false, error: message.slice(0, 2000) });
      });
  };

  return (
    <section className="rounded-xl border bg-card p-4">
      <header className="mb-3">
        <h2 className="text-sm font-semibold">{operation.label}</h2>
        {operation.help && (
          <p className="mt-1 max-w-prose text-xs text-muted-foreground">{operation.help}</p>
        )}
        <p className="mt-1 font-mono text-[0.68rem] text-muted-foreground/70">{operation.id}</p>
      </header>
      {(operation.fields ?? []).length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {(operation.fields ?? []).map((field) => (
            <FieldControl
              key={field.name}
              field={field}
              value={values[field.name]}
              stored={storedSecrets?.[field.name]}
              onChange={(next) => setValues((current) => ({ ...current, [field.name]: next }))}
            />
          ))}
        </div>
      )}
      <div className="mt-3 flex items-center gap-2">
        <Button size="sm" onClick={run} disabled={outcome?.running}>
          {outcome?.running ? <Loader2 aria-hidden className="animate-spin" /> : <Play aria-hidden />}
          {outcome?.running ? t.running : t.run}
        </Button>
      </div>
      {outcome?.error && (
        <p className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 p-2.5 text-xs text-destructive">
          {t.error}: {outcome.error}
        </p>
      )}
      {outcome?.result !== undefined && (
        <div className="mt-3">
          <p className="mb-1 text-xs font-medium text-muted-foreground">{t.result}</p>
          <pre className="max-h-72 overflow-auto rounded-lg border bg-muted/40 p-2.5 text-[0.72rem] leading-relaxed whitespace-pre-wrap">
            {formatResult(outcome.result)}
          </pre>
        </div>
      )}
    </section>
  );
}

function FieldControl({
  field,
  value,
  stored,
  onChange,
}: {
  field: ConsoleField;
  value: string | boolean | undefined;
  /** For a secret: whether the host reports a value stored. Absent until one is read. */
  stored?: boolean;
  onChange: (next: string | boolean) => void;
}) {
  const t = useText(SETTINGS_TEXT);
  const hint = field.help || (field.type === "strings" ? t.stringsHint : undefined);
  const label = (
    <span className="mb-1 block text-xs font-medium text-muted-foreground">
      {field.label}
      {field.required && <span className="ml-1 text-destructive">*</span>}
      {hint && <span className="ml-1 font-normal text-muted-foreground/70">— {hint}</span>}
    </span>
  );

  switch (field.type) {
    case "bool":
      return (
        <div className={cn("flex items-center gap-2 self-end pb-1")}>
          <Switch
            checked={value === true}
            onCheckedChange={(next: boolean) => onChange(next)}
            aria-label={field.label}
          />
          <span className="text-xs text-muted-foreground">{field.label}</span>
        </div>
      );
    case "select": {
      const options = field.options ?? [];
      return (
        <label className="block min-w-0">
          {label}
          <Select value={String(value ?? "")} onValueChange={(next) => onChange(next)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder={field.placeholder ?? ""} />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      );
    }
    case "textarea":
      return (
        <label className="block min-w-0 sm:col-span-2">
          {label}
          <Textarea
            className="min-h-20"
            value={String(value ?? "")}
            placeholder={field.placeholder ?? ""}
            onChange={(event) => onChange(event.target.value)}
          />
        </label>
      );
    case "number":
      return (
        <label className="block min-w-0">
          {label}
          <Input
            type="number"
            step="any"
            value={String(value ?? "")}
            placeholder={field.placeholder ?? ""}
            onChange={(event) => onChange(event.target.value)}
          />
        </label>
      );
    default:
      if (field.secret) {
        return (
          <label className="block min-w-0">
            {label}
            <Input
              type="password"
              autoComplete="new-password"
              value={String(value ?? "")}
              placeholder={field.placeholder ?? "leave empty to keep"}
              onChange={(event) => onChange(event.target.value)}
            />
            {stored !== undefined && (
              <span className="mt-1 block text-[0.68rem] text-muted-foreground/70">
                {stored ? t.secretStored : t.secretMissing}
              </span>
            )}
          </label>
        );
      }
      return (
        <label className="block min-w-0">
          {label}
          <Input
            value={String(value ?? "")}
            placeholder={field.placeholder ?? (field.type === "strings" ? "a, b, c" : "")}
            onChange={(event) => onChange(event.target.value)}
          />
        </label>
      );
  }
}

/**
 * The secret flags a result carries, if it is a settings view. The host sends
 * `hasSecret` per knob and never the value itself, which is what lets the form
 * say "a value is stored" without ever holding it.
 */
function secretFlags(result: unknown): Record<string, boolean> | undefined {
  if (!result || typeof result !== "object") return undefined;
  const flags = (result as { hasSecret?: unknown }).hasSecret;
  if (!flags || typeof flags !== "object") return undefined;
  return flags as Record<string, boolean>;
}

/** The form's starting values: a declared default, or empty. */
function initialValues(operation: ConsoleOperation): Values {
  const values: Values = {};
  for (const field of operation.fields ?? []) {
    values[field.name] = field.type === "bool" ? field.default === "true" : (field.default ?? "");
  }
  return values;
}

/**
 * The form's values as the host expects them: a checkbox as a boolean, a list
 * as an array, a number as a number, and everything else as the text typed.
 * An empty value is left out, which is the host's rule for "leave it alone".
 */
function encode(operation: ConsoleOperation, values: Values): Record<string, unknown> {
  const args: Record<string, unknown> = {};
  for (const field of operation.fields ?? []) {
    const value = values[field.name];
    if (typeof value === "boolean") {
      args[field.name] = value;
      continue;
    }
    const text = (value ?? "").trim();
    if (text === "") continue;
    switch (field.type) {
      case "strings":
        args[field.name] = text
          .split(",")
          .map((part) => part.trim())
          .filter(Boolean);
        break;
      case "number":
        args[field.name] = Number(text);
        break;
      default:
        args[field.name] = text;
    }
  }
  return args;
}

/** What an operation answered, as readable text. */
function formatResult(result: unknown): string {
  if (typeof result === "string") return result;
  try {
    return JSON.stringify(result, null, 2);
  } catch {
    return String(result);
  }
}
