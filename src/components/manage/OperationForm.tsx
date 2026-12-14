// One operation's generic form.
//
// The console, the people view and any other feature home that still renders a
// host-declared operation use this one component: the same field types, the
// same value encoding, the same confirm question and the same result rendering.
// The operation's id and field names are the host's wire contract and are never
// renamed here; only the page around the form differs.

import { useState } from "react";
import { Loader2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { ConsoleField, ConsoleOperation, OperationRunner } from "@/lib/manage";
import { cn } from "@/lib/utils";

/** The words a generic form needs; each page supplies its own table. */
export interface ManageText {
  run: string;
  running: string;
  result: string;
  error: string;
  stringsHint: string;
  secretStored: string;
  secretMissing: string;
  confirmDefault: string;
}

/** A form's values, keyed by field name. Strings everywhere: the host decodes. */
export type Values = Record<string, string | boolean>;

/** One operation's outcome, kept beside its form. */
export interface Outcome {
  running: boolean;
  result?: unknown;
  error?: string;
}

export interface OperationFormProps {
  operation: ConsoleOperation;
  /** The runner bound to the page's mount (lib/manage.makeRunner). */
  runner: OperationRunner;
  t: ManageText;
  /**
   * An outcome held by the page, so a result survives a section switch. A form
   * without one keeps its own; a page that does not care can omit both.
   */
  outcome?: Outcome;
  onOutcome?: (next: Outcome) => void;
  /** Values a form starts with, keyed by field name. */
  defaults?: Record<string, string | boolean>;
  /**
   * Fields whose value is fixed by the page rather than typed. A fixed field is
   * drawn as its value, not as an input, and still submitted: a record the page
   * has already identified (a memory's id) must never become editable.
   */
  fixed?: readonly string[];
  /** Told what the host answered, for a page that needs the new record's id. */
  onResult?: (result: unknown) => void;
}

export function OperationForm({
  operation,
  runner,
  t,
  outcome,
  onOutcome,
  defaults,
  fixed,
  onResult,
}: OperationFormProps) {
  const [values, setValues] = useState<Values>(() => initialValues(operation, defaults));
  const [ownOutcome, setOwnOutcome] = useState<Outcome | undefined>(undefined);
  const current = outcome ?? ownOutcome;
  const setCurrent: (next: Outcome) => void = onOutcome ?? setOwnOutcome;
  // A settings read reports which secrets are stored without sending them, so a
  // secret box can say whether there is anything to keep.
  const storedSecrets = secretFlags(current?.result);

  const run = () => {
    if (operation.confirm && !window.confirm(operation.confirm || t.confirmDefault)) return;
    setCurrent({ running: true });
    runner(operation.id, encodeOperation(operation, values))
      .then((answer) => {
        const result = answer.result ?? answer;
        setCurrent({ running: false, result });
        onResult?.(result);
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : String(err);
        setCurrent({ running: false, error: message.slice(0, 2000) });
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
      <OperationFields
        operation={operation}
        values={values}
        stored={storedSecrets}
        t={t}
        fixed={fixed}
        onChange={(name, next) => setValues((currentValues) => ({ ...currentValues, [name]: next }))}
      />
      <div className="mt-3 flex items-center gap-2">
        <Button size="sm" onClick={run} disabled={current?.running}>
          {current?.running ? <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" /> : <Play aria-hidden />}
          {current?.running ? t.running : t.run}
        </Button>
      </div>
      {current?.error && (
        <p className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 p-2.5 text-xs text-destructive">
          {t.error}: {current.error}
        </p>
      )}
      {current?.result !== undefined && (
        <div className="mt-3">
          <p className="mb-1 text-xs font-medium text-muted-foreground">{t.result}</p>
          <pre className="max-h-72 overflow-auto rounded-lg border bg-muted/40 p-2.5 text-[0.72rem] leading-relaxed whitespace-pre-wrap">
            {formatResult(current.result)}
          </pre>
        </div>
      )}
    </section>
  );
}

/**
 * One operation's fields, without its submit button. Pages that arm an
 * operation through a popup (the destructive section) draw the same fields but
 * post from the popup's confirm, so the field rendering lives here once.
 */
export function OperationFields({
  operation,
  values,
  t,
  onChange,
  stored,
  omit = [],
  fixed = [],
}: {
  operation: ConsoleOperation;
  values: Values;
  t: ManageText;
  onChange: (name: string, next: string | boolean) => void;
  stored?: Record<string, boolean>;
  /** Field names the page sets itself (e.g. a dry-run flag). */
  omit?: readonly string[];
  /** Field names the page fixes; drawn as their value, still submitted. */
  fixed?: readonly string[];
}) {
  const fields = (operation.fields ?? []).filter((field) => !omit.includes(field.name));
  if (fields.length === 0) return null;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {fields.map((field) => (
        <FieldControl
          key={field.name}
          field={field}
          value={values[field.name]}
          stored={stored?.[field.name]}
          fixed={fixed.includes(field.name)}
          t={t}
          onChange={(next) => onChange(field.name, next)}
        />
      ))}
    </div>
  );
}

function FieldControl({
  field,
  value,
  stored,
  fixed,
  t,
  onChange,
}: {
  field: ConsoleField;
  value: string | boolean | undefined;
  /** For a secret: whether the host reports a value stored. Absent until one is read. */
  stored?: boolean;
  /** The page owns this value; it is drawn, not typed. */
  fixed?: boolean;
  t: ManageText;
  onChange: (next: string | boolean) => void;
}) {
  const hint = field.help || (field.type === "strings" ? t.stringsHint : undefined);
  const label = (
    <span className="mb-1 block text-xs font-medium text-muted-foreground">
      {field.label}
      {field.required && <span className="ml-1 text-destructive">*</span>}
      {hint && <span className="ml-1 font-normal text-muted-foreground/70">— {hint}</span>}
    </span>
  );

  // A fixed field is a rendered value: the form has already identified the
  // record, and no input may change which one it writes to.
  if (fixed) {
    return (
      <div className="block min-w-0">
        {label}
        <div className="flex min-h-8 items-center rounded-md border bg-muted/30 px-2.5 py-1.5 font-mono text-xs [overflow-wrap:anywhere]">
          {typeof value === "boolean" ? String(value) : String(value ?? "")}
        </div>
      </div>
    );
  }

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
    case "checklist": {
      const options = field.options ?? [];
      const selected = new Set(
        String(value ?? "")
          .split(",")
          .map((part) => part.trim())
          .filter(Boolean),
      );
      return (
        <fieldset className="block min-w-0 sm:col-span-2">
          {label}
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-2">
            {options.map((option) => (
              <label key={option} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  className="size-3.5 accent-primary"
                  checked={selected.has(option)}
                  onChange={(event) => {
                    const next = new Set(selected);
                    if (event.target.checked) next.add(option);
                    else next.delete(option);
                    onChange(options.filter((name) => next.has(name)).join(", "));
                  }}
                />
                <span className="font-mono">{option}</span>
              </label>
            ))}
          </div>
        </fieldset>
      );
    }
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
export function initialValues(operation: ConsoleOperation, defaults: Record<string, string | boolean> = {}): Values {
  const values: Values = {};
  for (const field of operation.fields ?? []) {
    const preset = defaults[field.name];
    if (field.type === "bool") {
      values[field.name] = typeof preset === "boolean" ? preset : preset === "true" || (preset === undefined && field.default === "true");
    } else {
      values[field.name] = typeof preset === "string" ? preset : (field.default ?? "");
    }
  }
  return values;
}

/**
 * The form's values as the host expects them: a checkbox as a boolean, a list
 * as an array, a number as a number, and everything else as the text typed.
 * An empty value is left out, which is the host's rule for "leave it alone".
 */
export function encodeOperation(operation: ConsoleOperation, values: Values): Record<string, unknown> {
  const args: Record<string, unknown> = {};
  for (const field of operation.fields ?? []) {
    const value = values[field.name];
    if (typeof value === "boolean") {
      args[field.name] = value;
      continue;
    }
    const text = (value ?? "").trim();
    if (field.type === "checklist") {
      args[field.name] = text
        ? text
            .split(",")
            .map((part) => part.trim())
            .filter(Boolean)
        : [];
      continue;
    }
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
export function formatResult(result: unknown): string {
  if (typeof result === "string") return result;
  try {
    return JSON.stringify(result, null, 2);
  } catch {
    return String(result);
  }
}
