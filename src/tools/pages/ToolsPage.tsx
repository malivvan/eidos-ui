// The tools page.
//
// Two readings and one editor. The reading is the catalog: the tools the
// companion has without any MCP server, and every configured server with what
// the running process actually connected and what it may expose. The editor is
// the server list: Add and Remove, which change the stored configuration and
// take effect on the next start — so the page says *restart required* rather
// than pretending the running process changed.
//
// Nothing here knows what an MCP server is beyond the fields the host sends; the
// validation, the probe and the "never a header or an endpoint" rule live in
// server/tools.

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Loader2, Plus, Trash2, Wifi } from "lucide-react";
import { Empty, Page, PageHeader } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useText } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { toolsApi, type AddServerInput, type Overview, type ServerInfo } from "@tools/api";
import { stateLabel, TOOLS_TEXT, type ToolsText } from "@tools/lib/strings";

/** The transports the runtime understands, in the form's order. */
const TRANSPORTS = ["stdio", "sse", "streamable"] as const;

/** One server's probe: running, then its answer. */
interface Probe {
  running: boolean;
  ok?: boolean;
  text?: string;
}

export function ToolsPage() {
  const t = useText(TOOLS_TEXT);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loadError, setLoadError] = useState("");
  const [probes, setProbes] = useState<Record<string, Probe>>({});
  const [removing, setRemoving] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    toolsApi
      .overview({ signal: controller.signal })
      .then(setOverview)
      .catch((err: unknown) => {
        if ((err as Error)?.name === "AbortError") return;
        setLoadError(message(err));
      });
    return () => controller.abort();
  }, []);

  const adopt = (next: Overview) => {
    setOverview(next);
    setActionError("");
  };

  const probe = (name: string) => {
    setProbes((current) => ({ ...current, [name]: { running: true } }));
    toolsApi
      .testServer(name)
      .then((result) => {
        const failed = result.error || result.closeError;
        setProbes((current) => ({
          ...current,
          [name]: { running: false, ok: !failed, text: failed || t.testPassed },
        }));
      })
      .catch((err: unknown) => {
        setProbes((current) => ({
          ...current,
          [name]: { running: false, ok: false, text: `${t.testFailed}: ${message(err)}` },
        }));
      });
  };

  const remove = (name: string) => {
    if (!window.confirm(t.confirmRemove(name))) return;
    setRemoving(name);
    setActionError("");
    toolsApi
      .removeServer(name)
      .then((result) => adopt(result.overview))
      .catch((err: unknown) => setActionError(`${t.error}: ${message(err)}`))
      .finally(() => setRemoving(""));
  };

  let body: ReactNode;
  if (loadError) {
    body = <Empty title={t.error}>{loadError}</Empty>;
  } else if (!overview) {
    body = <Empty title={t.loading} />;
  } else {
    body = (
      <div className="space-y-8">
        {overview.mcpError && (
          <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive">
            {t.mcpBroken} <span className="font-mono">{overview.mcpError}</span>
          </p>
        )}
        {actionError && (
          <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive">
            {actionError}
          </p>
        )}

        <section>
          <SectionHeading title={t.builtinTitle} help={t.builtinHelp} />
          {overview.builtin.length === 0 ? (
            <Empty title={t.noBuiltin} />
          ) : (
            <ul className="divide-y rounded-xl border bg-card">
              {overview.builtin.map((tool) => (
                <li key={tool.name} className="flex flex-col gap-0.5 px-4 py-2.5 sm:flex-row sm:items-baseline sm:gap-3">
                  <span className="w-56 shrink-0 font-mono text-xs font-medium">{tool.name}</span>
                  <span className="min-w-0 text-sm text-muted-foreground">{tool.description}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <SectionHeading title={t.serversTitle} help={t.serversHelp} />
          {overview.servers.length === 0 ? (
            <Empty title={t.noServers} />
          ) : (
            <div className="space-y-3">
              {overview.servers.map((server) => (
                <ServerCard
                  key={server.name}
                  server={server}
                  probe={probes[server.name]}
                  removing={removing === server.name}
                  onTest={() => probe(server.name)}
                  onRemove={() => remove(server.name)}
                />
              ))}
            </div>
          )}
        </section>

        <AddServerForm onAdded={adopt} />
      </div>
    );
  }

  return (
    <Page>
      <PageHeader title={t.title} description={t.description} />
      {body}
    </Page>
  );
}

function SectionHeading({ title, help }: { title: string; help: string }) {
  return (
    <div className="mb-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="mt-1 max-w-prose text-xs text-muted-foreground">{help}</p>
    </div>
  );
}

/** One configured server: what is stored, what is running, and the two actions. */
function ServerCard({
  server,
  probe,
  removing,
  onTest,
  onRemove,
}: {
  server: ServerInfo;
  probe?: Probe;
  removing: boolean;
  onTest: () => void;
  onRemove: () => void;
}) {
  const t = useText(TOOLS_TEXT);
  const flags = [server.enabled ? t.enabledFlag : t.disabledFlag, server.required ? t.requiredFlag : ""].filter(Boolean);
  return (
    <article className="rounded-xl border bg-card p-4">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">{server.name}</h3>
          {server.description && <p className="mt-0.5 max-w-prose text-xs text-muted-foreground">{server.description}</p>}
          <p className="mt-1 font-mono text-[0.68rem] text-muted-foreground/70">
            {server.transport}
            {server.target ? ` · ${server.target}` : ""}
            {flags.length > 0 ? ` · ${flags.join(" · ")}` : ""}
          </p>
        </div>
        <StateBadge t={t} state={server.state} />
      </header>

      {server.restartRequired && (
        <p className="mt-3 rounded-lg border border-primary/30 bg-primary/5 px-2.5 py-1.5 text-xs text-primary">
          {t.restartRequired}
        </p>
      )}
      {server.error && (
        <p className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-2.5 py-1.5 text-xs text-destructive">
          {server.error}
        </p>
      )}

      <Chips label={t.allowed} values={server.allowedTools ?? []} empty={t.noTools} />
      <Chips label={t.discovered} values={server.discoveredTools ?? []} empty={t.noTools} />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={onTest} disabled={probe?.running || removing || !server.enabled}>
          {probe?.running ? <Loader2 aria-hidden className="animate-spin" /> : <Wifi aria-hidden />}
          {probe?.running ? t.testing : t.test}
        </Button>
        <Button size="sm" variant="ghost" onClick={onRemove} disabled={removing || probe?.running}>
          {removing ? <Loader2 aria-hidden className="animate-spin" /> : <Trash2 aria-hidden />}
          {removing ? t.removing : t.remove}
        </Button>
      </div>
      {probe?.text && (
        <p className={cn("mt-2 text-xs", probe.ok ? "text-muted-foreground" : "text-destructive")}>{probe.text}</p>
      )}
    </article>
  );
}

/** The state word, tinted: a health light, not a button. */
function StateBadge({ t, state }: { t: ToolsText; state: string }) {
  const tone =
    state === "connected"
      ? "border-primary/40 bg-primary/10 text-primary"
      : state === "unavailable"
        ? "border-destructive/40 bg-destructive/5 text-destructive"
        : "border-border bg-muted text-muted-foreground";
  return (
    <span className={cn("inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-medium", tone)}>
      {stateLabel(t, state)}
    </span>
  );
}

/** One labelled set of tool names. */
function Chips({ label, values, empty }: { label: string; values: string[]; empty: string }) {
  return (
    <div className="mt-2 flex flex-wrap items-baseline gap-1.5 text-xs">
      <span className="w-20 shrink-0 text-muted-foreground">{label}</span>
      {values.length === 0 ? (
        <span className="text-muted-foreground/70">{empty}</span>
      ) : (
        values.map((value) => (
          <span key={value} className="rounded-full border bg-muted/40 px-2 py-px font-mono text-[0.7rem]">
            {value}
          </span>
        ))
      )}
    </div>
  );
}

/** The Add form's values, as the boxes carry them. */
interface FormState {
  name: string;
  description: string;
  transport: string;
  enabled: boolean;
  required: boolean;
  url: string;
  command: string;
  args: string;
  timeout: string;
  tools: string;
  allowHosts: string;
  allowInsecureLocal: boolean;
  headers: { name: string; value: string }[];
}

const blankForm = (): FormState => ({
  name: "",
  description: "",
  transport: "streamable",
  enabled: true,
  required: false,
  url: "",
  command: "",
  args: "",
  timeout: "",
  tools: "",
  allowHosts: "",
  allowInsecureLocal: false,
  headers: [],
});

/** A comma-separated box as a list: the console's "strings" control, the same rule. */
function splitList(text: string): string[] {
  return text
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

function AddServerForm({ onAdded }: { onAdded: (overview: Overview) => void }) {
  const t = useText(TOOLS_TEXT);
  const [form, setForm] = useState<FormState>(blankForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const headers: Record<string, string> = {};
    for (const header of form.headers) {
      const name = header.name.trim();
      if (name !== "") headers[name] = header.value;
    }
    const input: AddServerInput = {
      name: form.name.trim(),
      description: form.description.trim(),
      enabled: form.enabled,
      required: form.required,
      transport: form.transport,
      url: form.url.trim(),
      command: form.command.trim(),
      args: splitList(form.args),
      timeout: form.timeout.trim(),
      tools: splitList(form.tools),
      allowHosts: splitList(form.allowHosts),
      allowInsecureLocal: form.allowInsecureLocal,
      headers,
    };
    setBusy(true);
    setError("");
    toolsApi
      .addServer(input)
      .then((result) => {
        onAdded(result.overview);
        setForm(blankForm());
      })
      .catch((err: unknown) => setError(message(err)))
      .finally(() => setBusy(false));
  };

  const stdio = form.transport === "stdio";

  return (
    <section>
      <SectionHeading title={t.addTitle} help={t.addHelp} />
      <form onSubmit={submit} className="rounded-xl border bg-card p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t.fieldName}>
            <Input required value={form.name} onChange={(event) => set("name", event.target.value)} placeholder="docs" />
          </Field>
          <Field label={t.fieldDescription}>
            <Input value={form.description} onChange={(event) => set("description", event.target.value)} />
          </Field>
          <Field label={t.fieldTransport}>
            <Select value={form.transport} onValueChange={(next) => set("transport", next)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TRANSPORTS.map((transport) => (
                  <SelectItem key={transport} value={transport}>
                    {transport}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label={t.fieldTimeout}>
            <Input value={form.timeout} onChange={(event) => set("timeout", event.target.value)} placeholder="30s" />
          </Field>

          {stdio ? (
            <>
              <Field label={t.fieldCommand}>
                <Input value={form.command} onChange={(event) => set("command", event.target.value)} placeholder="npx" />
              </Field>
              <Field label={t.fieldArgs} hint={t.hintList}>
                <Input value={form.args} onChange={(event) => set("args", event.target.value)} placeholder="-y, @scope/server" />
              </Field>
            </>
          ) : (
            <Field label={t.fieldUrl} hint="https://…">
              <Input value={form.url} onChange={(event) => set("url", event.target.value)} placeholder="https://mcp.example.com/mcp" />
            </Field>
          )}

          <Field label={t.fieldTools} hint={t.hintList}>
            <Input required value={form.tools} onChange={(event) => set("tools", event.target.value)} placeholder="search, fetch" />
          </Field>
          <Field label={t.fieldAllowHosts} hint={t.hintList}>
            <Input value={form.allowHosts} onChange={(event) => set("allowHosts", event.target.value)} />
          </Field>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-6">
          <Toggle label={t.fieldEnabled} checked={form.enabled} onChange={(next) => set("enabled", next)} />
          <Toggle label={t.fieldRequired} checked={form.required} onChange={(next) => set("required", next)} />
          {!stdio && (
            <Toggle
              label={t.fieldAllowInsecureLocal}
              checked={form.allowInsecureLocal}
              onChange={(next) => set("allowInsecureLocal", next)}
            />
          )}
        </div>

        {!stdio && (
          <div className="mt-4">
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">{t.fieldHeaders}</p>
            <p className="mb-2 text-[0.68rem] text-muted-foreground/70">{t.hintSecret}</p>
            <div className="space-y-2">
              {form.headers.map((header, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Input
                    aria-label={t.headerName}
                    value={header.name}
                    placeholder="Authorization"
                    onChange={(event) =>
                      set(
                        "headers",
                        form.headers.map((h, i) => (i === index ? { ...h, name: event.target.value } : h)),
                      )
                    }
                  />
                  <Input
                    aria-label={t.headerValue}
                    value={header.value}
                    placeholder="${MCP_TOKEN}"
                    onChange={(event) =>
                      set(
                        "headers",
                        form.headers.map((h, i) => (i === index ? { ...h, value: event.target.value } : h)),
                      )
                    }
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={t.headerRemove}
                    onClick={() => set("headers", form.headers.filter((_, i) => i !== index))}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </div>
              ))}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={() => set("headers", [...form.headers, { name: "", value: "" }])}
            >
              <Plus aria-hidden />
              {t.headerAdd}
            </Button>
          </div>
        )}

        <div className="mt-4 flex items-center gap-2">
          <Button type="submit" size="sm" disabled={busy}>
            {busy ? <Loader2 aria-hidden className="animate-spin" /> : <Plus aria-hidden />}
            {busy ? t.adding : t.add}
          </Button>
        </div>
        {error && (
          <p className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 p-2.5 text-xs text-destructive">
            {t.error}: {error}
          </p>
        )}
      </form>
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

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (next: boolean) => void }) {
  return (
    <span className="flex items-center gap-2">
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
      <span className="text-xs text-muted-foreground">{label}</span>
    </span>
  );
}

/** A failed request's message, without the stack. */
function message(err: unknown): string {
  return ((err as Error)?.message ?? String(err)).slice(0, 2000);
}
