// The tools page.
//
// Three jobs, one page. The reading is the catalog: the tools the companion has
// without any MCP server, and every configured server with what the running
// process actually connected, the tools it advertises, and the mapping that
// decides which of them the model sees and under what name. The editor is the
// server itself: Add and Edit, with a discovery pass that fills the mapping in
// from what the server really offers. The debugging surfaces sit beside a
// server: a direct call and the live tail of a stdio process's stderr.
//
// Nothing here knows what an MCP server is beyond the fields the host sends; the
// validation, the probe, the restart and the "never a header or an endpoint in
// the overview" rule live in server/tools.

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  Loader2,
  Pencil,
  Play,
  Plus,
  RotateCw,
  Search,
  Terminal,
  Trash2,
  Wifi,
} from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Empty, Page, PageHeader } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useText } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  toolsApi,
  type CallResult,
  type DiscoveredTool,
  type Overview,
  type ProbeResult,
  type ServerInfo,
  type ServerInput,
} from "@tools/api";
import {
  applyDiscovery,
  blankServer,
  needsStdioWarning,
  rowsFromTools,
  skeletonArgs,
  toolsFromRows,
  type ToolRow,
} from "@tools/lib/mapping";
import { filterBuiltins, groupBuiltins, type BuiltinGroupKey } from "@tools/lib/groups";
import { stateLabel, TOOLS_TEXT, type ToolsText } from "@tools/lib/strings";

/** The transports the runtime understands, in the form's order. */
const TRANSPORTS = ["stdio", "sse", "streamable"] as const;

/** How often an open log panel re-reads the tail. */
const LOG_POLL_MS = 2000;

/** One server's probe: running, then its answer. */
interface Probe {
  running: boolean;
  result?: ProbeResult;
  failed?: string;
}

/** What the page is doing to one server, so each button shows its own state. */
type Busy = { name: string; action: "remove" | "restart" };

/** Who the editor is editing: a new server, or one that is already stored. */
interface Editor {
  initial: ServerInput;
  /** The stored name this edit replaces; absent when the server is new. */
  original?: string;
}

export function ToolsPage() {
  const t = useText(TOOLS_TEXT);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [probes, setProbes] = useState<Record<string, Probe>>({});
  const [busy, setBusy] = useState<Busy | null>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [builtinQuery, setBuiltinQuery] = useState("");
  const builtinGroups = useMemo(
    () => groupBuiltins(filterBuiltins(overview?.builtin ?? [], builtinQuery)),
    [overview, builtinQuery],
  );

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
        setProbes((current) => ({ ...current, [name]: { running: false, result } }));
      })
      .catch((err: unknown) => {
        setProbes((current) => ({ ...current, [name]: { running: false, failed: message(err) } }));
      });
  };

  /** dropProbe forgets a server's probe: its log belongs to the process it saw. */
  const dropProbe = (name: string) =>
    setProbes((current) => {
      const next = { ...current };
      delete next[name];
      return next;
    });

  const remove = (name: string) => {
    if (!window.confirm(t.confirmRemove(name))) return;
    setBusy({ name, action: "remove" });
    setActionError("");
    toolsApi
      .removeServer(name)
      .then((result) => {
        dropProbe(name);
        adopt(result.overview);
      })
      .catch((err: unknown) => setActionError(`${t.error}: ${message(err)}`))
      .finally(() => setBusy(null));
  };

  const restart = (name: string) => {
    setBusy({ name, action: "restart" });
    setActionError("");
    toolsApi
      .restartServer(name)
      .then((result) => {
        // A restarted process is a new one: the probe that described the old
        // child, and its log, no longer apply.
        dropProbe(name);
        adopt(result.overview);
      })
      .catch((err: unknown) => setActionError(`${t.error}: ${message(err)}`))
      .finally(() => setBusy(null));
  };

  const edit = (name: string) => {
    setActionError("");
    toolsApi
      .serverConfig(name)
      .then((result) => setEditor({ initial: result.server, original: name }))
      .catch((err: unknown) => setActionError(`${t.error}: ${message(err)}`));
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
          <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
            <SectionHeading
              title={t.builtinTitle}
              help={t.builtinHelp}
              detail={overview.builtin.length > 0 ? t.builtinCount(overview.builtin.length) : undefined}
            />
            {overview.builtin.length > 0 && (
              <label className="relative block w-full min-w-0 sm:w-64">
                <span className="sr-only">{t.builtinSearch}</span>
                <Search aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  value={builtinQuery}
                  onChange={(event) => setBuiltinQuery(event.target.value)}
                  placeholder={t.builtinSearch}
                  className="pl-8"
                />
              </label>
            )}
          </div>
          {overview.builtin.length === 0 ? (
            <Empty title={t.noBuiltin} />
          ) : builtinGroups.length === 0 ? (
            <Empty title={t.builtinNoMatch} />
          ) : (
            <div className="grid items-start gap-3 xl:grid-cols-2">
              {builtinGroups.map((group) => {
                const label = t.groups[group.key as BuiltinGroupKey] ?? t.groups.other;
                return (
                  <section
                    key={group.key}
                    aria-label={label?.title}
                    className="overflow-hidden rounded-xl border bg-card"
                  >
                    <header className="flex items-baseline justify-between gap-2 border-b bg-muted/20 px-4 py-2.5">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold">{label?.title}</h3>
                        {label?.help && <p className="mt-0.5 text-xs text-muted-foreground">{label.help}</p>}
                      </div>
                      <span className="shrink-0 font-mono text-[0.68rem] tabular-nums text-muted-foreground">
                        {group.tools.length}
                      </span>
                    </header>
                    <ul className="divide-y">
                      {group.tools.map((tool) => (
                        <li key={tool.name} className="flex flex-col gap-0.5 px-4 py-2.5 lg:flex-row lg:items-baseline lg:gap-3">
                          <span className="w-44 shrink-0 truncate font-mono text-xs font-medium" title={tool.name}>{tool.name}</span>
                          <span className="min-w-0 text-sm text-muted-foreground">{tool.description}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}
        </section>

        <section>
          <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
            <SectionHeading title={t.serversTitle} help={t.serversHelp} />
            {!editor && (
              <Button size="sm" variant="outline" onClick={() => setEditor({ initial: blankServer() })}>
                <Plus aria-hidden />
                {t.add}
              </Button>
            )}
          </div>

          {editor && (
            <ServerForm
              key={editor.original ?? "new"}
              t={t}
              editor={editor}
              onCancel={() => setEditor(null)}
              onSaved={(next) => {
                adopt(next);
                setEditor(null);
              }}
            />
          )}

          {/* One thing at a time: while a server is being edited, its list and
              its debugging surfaces are hidden, so the form is the whole view. */}
          {!editor &&
            (overview.servers.length === 0 ? (
              <Empty title={t.noServers} />
            ) : (
              <div className="space-y-3">
                {overview.servers.map((server) => (
                  <ServerCard
                    key={server.name}
                    server={server}
                    probe={probes[server.name]}
                    busyAction={busy?.name === server.name ? busy.action : ""}
                    logs={probes[server.name]?.result?.log}
                    onTest={() => probe(server.name)}
                    onEdit={() => edit(server.name)}
                    onRestart={() => restart(server.name)}
                    onRemove={() => remove(server.name)}
                  />
                ))}
              </div>
            ))}
        </section>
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

function SectionHeading({ title, help, detail }: { title: string; help: string; detail?: string }) {
  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        {detail && <span className="font-mono text-[0.68rem] tabular-nums text-muted-foreground">{detail}</span>}
      </div>
      <p className="mt-1 max-w-prose text-xs text-muted-foreground">{help}</p>
    </div>
  );
}

/** One configured server: what is stored, what is running, and its actions. */
function ServerCard({
  server,
  probe,
  busyAction,
  logs,
  onTest,
  onEdit,
  onRestart,
  onRemove,
}: {
  server: ServerInfo;
  probe?: Probe;
  busyAction: "" | "remove" | "restart";
  logs?: string[];
  onTest: () => void;
  onEdit: () => void;
  onRestart: () => void;
  onRemove: () => void;
}) {
  const t = useText(TOOLS_TEXT);
  const flags = [server.enabled ? t.enabledFlag : t.disabledFlag, server.required ? t.requiredFlag : ""].filter(Boolean);
  const probeError = probe?.failed ?? probe?.result?.error;
  const removing = busyAction === "remove";
  const restarting = busyAction === "restart";
  const busy = busyAction !== "";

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
          <span className="mt-1 block text-[0.68rem] opacity-80">{t.restartHint}</span>
        </p>
      )}
      {server.error && (
        <p className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-2.5 py-1.5 text-xs text-destructive">
          {server.error}
        </p>
      )}

      <MappingTable t={t} tools={server.tools} />
      <Chips
        label={t.discovered}
        values={server.discoveredTools ?? []}
        empty={t.noTools}
        mapped={new Set(Object.keys(server.tools ?? {}))}
      />

      {probe?.result?.log && probe.result.log.length > 0 && (
        <Block title={t.discoverLog}>
          <LogLines lines={probe.result.log} />
        </Block>
      )}
      {probeError && (
        <p className="mt-2 text-xs text-destructive">
          {t.testFailed}: {probeError}
        </p>
      )}
      {probe?.result && !probeError && <p className="mt-2 text-xs text-muted-foreground">{t.testPassed}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={onTest} disabled={probe?.running || busy}>
          {probe?.running ? <Loader2 aria-hidden className="animate-spin" /> : <Wifi aria-hidden />}
          {probe?.running ? t.testing : t.test}
        </Button>
        <Button size="sm" variant="outline" onClick={onEdit} disabled={busy}>
          <Pencil aria-hidden />
          {t.edit}
        </Button>
        {server.restartable && (
          <Button size="sm" variant="outline" onClick={onRestart} disabled={busy || probe?.running}>
            {restarting ? <Loader2 aria-hidden className="animate-spin" /> : <RotateCw aria-hidden />}
            {restarting ? t.restarting : t.restart}
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={onRemove} disabled={busy || probe?.running}>
          {removing ? <Loader2 aria-hidden className="animate-spin" /> : <Trash2 aria-hidden />}
          {removing ? t.removing : t.remove}
        </Button>
      </div>

      {server.state === "connected" && <DebugPanel t={t} server={server} discovered={probe?.result?.tools} />}
      {server.transport === "stdio" && <LogPanel t={t} name={server.name} initial={logs} />}
    </article>
  );
}

/** The stored mapping as a two-column reading, ending in the model's names. */
function MappingTable({ t, tools }: { t: ToolsText; tools?: Record<string, string> }) {
  const rows = rowsFromTools(tools);
  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-baseline gap-1.5">
        <span className="text-xs font-medium">{t.mappingTitle}</span>
        <span className="text-[0.68rem] text-muted-foreground/70">{t.mappingHelp}</span>
      </div>
      {rows.length === 0 ? (
        <p className="mt-1 text-xs text-muted-foreground/70">{t.mappingEmpty}</p>
      ) : (
        <ul className="mt-1.5 flex flex-wrap gap-1.5">
          {rows.map((row) => (
            <li key={row.remote} className="flex items-center gap-1 rounded-md border bg-muted/30 px-2 py-0.5 font-mono text-[0.7rem]">
              <span className="text-muted-foreground">{row.remote}</span>
              <span aria-hidden className="text-muted-foreground/50">→</span>
              <span>{row.exposed}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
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

/** One labelled set of tool names; a mapped name is highlighted. */
function Chips({
  label,
  values,
  empty,
  mapped,
}: {
  label: string;
  values: string[];
  empty: string;
  mapped?: Set<string>;
}) {
  return (
    <div className="mt-2 flex flex-wrap items-baseline gap-1.5 text-xs">
      <span className="w-20 shrink-0 text-muted-foreground">{label}</span>
      {values.length === 0 ? (
        <span className="text-muted-foreground/70">{empty}</span>
      ) : (
        values.map((value) => (
          <span
            key={value}
            className={cn(
              "rounded-full border px-2 py-px font-mono text-[0.7rem]",
              mapped?.has(value) ? "border-primary/30 bg-primary/5" : "bg-muted/40 text-muted-foreground/70",
            )}
          >
            {value}
          </span>
        ))
      )}
    </div>
  );
}

/**
 * The debug call: the server's tools, one argument box, one answer. It goes to
 * the running server — the same connection the model's calls use — so it is only
 * offered while the server is connected.
 */
function DebugPanel({ t, server, discovered }: { t: ToolsText; server: ServerInfo; discovered?: DiscoveredTool[] }) {
  const names = discovered?.map((tool) => tool.name) ?? server.discoveredTools ?? [];
  const [tool, setTool] = useState(names[0] ?? "");
  const [args, setArgs] = useState(() => skeletonArgs(discovered?.find((entry) => entry.name === names[0])?.inputSchema));
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<CallResult | null>(null);

  useEffect(() => {
    if (tool === "" || !names.includes(tool)) {
      setTool(names[0] ?? "");
      setArgs(skeletonArgs(discovered?.find((entry) => entry.name === names[0])?.inputSchema));
    }
    // Only the presence of a new tool list should re-seed the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [names.join("\u0000")]);

  const choose = (next: string) => {
    setTool(next);
    setArgs(skeletonArgs(discovered?.find((entry) => entry.name === next)?.inputSchema));
    setAnswer(null);
  };

  const call = () => {
    if (busy || tool === "") return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(args.trim() === "" ? "{}" : args);
    } catch (err) {
      setAnswer({ tool, error: `${t.error}: ${message(err)}`, durationMs: 0 });
      return;
    }
    setBusy(true);
    toolsApi
      .callTool(server.name, tool, parsed)
      .then(setAnswer)
      .catch((err: unknown) => setAnswer({ tool, error: message(err), durationMs: 0 }))
      .finally(() => setBusy(false));
  };

  return (
    <Collapsible className="mt-3 rounded-lg border bg-muted/20">
      <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left">
        <span className="flex items-center gap-2 text-xs font-medium">
          <Play aria-hidden className="size-3.5 text-muted-foreground" />
          {t.debugTitle}
        </span>
        <span className="text-[0.68rem] text-muted-foreground/70">{t.debugHelp}</span>
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-2 border-t px-3 py-3">
        {names.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t.debugNoTools}</p>
        ) : (
          <>
            <div className="flex flex-wrap items-end gap-2">
              <label className="min-w-40 flex-1">
                <span className="mb-1 block text-[0.7rem] text-muted-foreground">{t.debugTool}</span>
                <Select value={tool} onValueChange={choose}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {names.map((name) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <Button size="sm" onClick={call} disabled={busy || tool === ""}>
                {busy ? <Loader2 aria-hidden className="animate-spin" /> : <Play aria-hidden />}
                {busy ? t.debugCalling : t.debugCall}
              </Button>
            </div>
            <label className="block">
              <span className="mb-1 block text-[0.7rem] text-muted-foreground">{t.debugArgs}</span>
              <Textarea
                value={args}
                onChange={(event) => setArgs(event.target.value)}
                spellCheck={false}
                rows={5}
                className="font-mono text-xs"
              />
            </label>
            {answer && (
              <Block title={`${t.debugResult} · ${answer.durationMs} ms`}>
                {answer.error ? (
                  <p className="text-xs text-destructive">{answer.error}</p>
                ) : (
                  <pre className="max-h-64 overflow-auto rounded-md bg-muted/50 p-2 font-mono text-[0.7rem]">
                    {renderResult(answer.result)}
                  </pre>
                )}
              </Block>
            )}
          </>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}

/**
 * The live log: the newest stderr lines of a stdio process, re-read while the
 * panel is open. It is the one place a server explains its own failure.
 */
function LogPanel({ t, name, initial }: { t: ToolsText; name: string; initial?: string[] }) {
  const [lines, setLines] = useState<string[]>(initial ?? []);

  useEffect(() => {
    if (initial && initial.length > 0) setLines(initial);
  }, [initial]);

  return (
    <Collapsible className="mt-3 rounded-lg border bg-muted/20">
      <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left">
        <span className="flex items-center gap-2 text-xs font-medium">
          <Terminal aria-hidden className="size-3.5 text-muted-foreground" />
          {t.logTitle}
        </span>
        <span className="text-[0.68rem] text-muted-foreground/70">{t.logHelp}</span>
      </CollapsibleTrigger>
      <CollapsibleContent className="border-t px-3 py-3">
        <LogTail t={t} name={name} lines={lines} onRead={setLines} />
      </CollapsibleContent>
    </Collapsible>
  );
}

/** LogTail polls one server's tail while it is mounted. */
function LogTail({
  t,
  name,
  lines,
  onRead,
}: {
  t: ToolsText;
  name: string;
  lines: string[];
  onRead: (lines: string[]) => void;
}) {
  useEffect(() => {
    const controller = new AbortController();
    const load = () => {
      toolsApi
        .serverLog(name, { signal: controller.signal })
        .then((result) => onRead(result.lines))
        .catch(() => {
          // A failed poll is not a failed page: the next one may succeed.
        });
    };
    load();
    const timer = window.setInterval(load, LOG_POLL_MS);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
    // onRead is a state setter; re-running on it would restart the poll.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);

  if (lines.length === 0) {
    return <p className="text-xs text-muted-foreground/70">{t.logEmpty}</p>;
  }
  return <LogLines lines={lines} />;
}

/** LogLines renders a stderr tail, newest last, without wrapping away indentation. */
function LogLines({ lines }: { lines: string[] }) {
  return (
    <pre className="max-h-64 overflow-auto rounded-md bg-muted/50 p-2 font-mono text-[0.7rem] leading-relaxed">
      {lines.join("\n")}
    </pre>
  );
}

/** Block is one small titled area inside a card. */
function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-2 space-y-1">
      <p className="text-[0.68rem] font-medium text-muted-foreground">{title}</p>
      {children}
    </div>
  );
}

/** A tool call's result: JSON when it is structured, text otherwise. */
function renderResult(result: unknown): string {
  if (typeof result === "string") return result;
  try {
    return JSON.stringify(result ?? null, null, 2);
  } catch {
    return String(result);
  }
}

/** The editor's values, as the boxes carry them. */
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
  allowHosts: string;
  allowInsecureLocal: boolean;
  headers: { name: string; value: string }[];
  tools: ToolRow[];
}

/** The transport token the form offers, for one the host may spell as an alias. */
function formTransport(transport: string | undefined): string {
  switch ((transport ?? "").trim().toLowerCase()) {
    case "stdio":
      return "stdio";
    case "sse":
      return "sse";
    case "streamable_http":
    case "streamable":
    case "":
      return "streamable";
    default:
      return (transport ?? "").trim();
  }
}

function formFromServer(server: ServerInput): FormState {
  return {
    name: server.name ?? "",
    description: server.description ?? "",
    transport: formTransport(server.transport),
    enabled: server.enabled,
    required: server.required ?? false,
    url: server.url ?? "",
    command: server.command ?? "",
    args: (server.args ?? []).join(", "),
    timeout: server.timeout ?? "",
    allowHosts: (server.allowHosts ?? []).join(", "),
    allowInsecureLocal: server.allowInsecureLocal ?? false,
    headers: Object.entries(server.headers ?? {}).map(([name, value]) => ({ name, value })),
    tools: rowsFromTools(server.tools),
  };
}

/** inputFromValues builds the stored server a form describes. */
function inputFromValues(values: FormState): ServerInput {
  const headers: Record<string, string> = {};
  for (const header of values.headers) {
    const name = header.name.trim();
    if (name !== "") headers[name] = header.value;
  }
  return {
    name: values.name.trim(),
    description: values.description.trim(),
    enabled: values.enabled,
    required: values.required,
    transport: values.transport,
    url: values.url.trim(),
    command: values.command.trim(),
    args: splitList(values.args),
    timeout: values.timeout.trim(),
    tools: toolsFromRows(values.tools),
    allowHosts: splitList(values.allowHosts),
    allowInsecureLocal: values.allowInsecureLocal,
    headers,
  };
}

/** A comma-separated box as a list: the console's "strings" control, the same rule. */
function splitList(text: string): string[] {
  return text
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

/** The Add / Edit form, including the discovery pass that fills the mapping. */
function ServerForm({
  t,
  editor,
  onCancel,
  onSaved,
}: {
  t: ToolsText;
  editor: Editor;
  onCancel: () => void;
  onSaved: (overview: Overview) => void;
}) {
  const [form, setForm] = useState<FormState>(() => formFromServer(editor.initial));
  const [busy, setBusy] = useState<"save" | "discover" | "">("");
  const [error, setError] = useState("");
  const [probe, setProbe] = useState<ProbeResult | null>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const setRow = (index: number, patch: Partial<ToolRow>) =>
    set(
      "tools",
      form.tools.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    );

  const input = (): ServerInput => inputFromValues(form);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (busy !== "") return;
    const payload = input();
    // A stdio server is a child process: the stored row changes now, but the
    // running copy keeps the old configuration until it is restarted, so say so
    // before the save rather than leaving an operator to wonder.
    if (editor.original !== undefined && needsStdioWarning(editor.initial, payload)) {
      if (!window.confirm(t.confirmStdioRestart)) return;
    }
    setBusy("save");
    setError("");
    const saved = editor.original ? toolsApi.saveServer(editor.original, payload) : toolsApi.addServer(payload);
    saved
      .then((result) => onSaved(result.overview))
      .catch((err: unknown) => setError(message(err)))
      .finally(() => setBusy(""));
  };

  const discover = () => {
    if (busy !== "") return;
    setBusy("discover");
    setError("");
    toolsApi
      .discover(input())
      .then((result) => {
        setProbe(result);
        // Rule of the pass: drop what the server no longer has, add what
        // appeared, and give every unfilled name its own.
        set("tools", applyDiscovery(form.tools, result.tools.map((tool) => tool.name)));
      })
      .catch((err: unknown) => setError(message(err)))
      .finally(() => setBusy(""));
  };

  const stdio = form.transport === "stdio";

  return (
    <form onSubmit={submit} className="mb-4 rounded-xl border bg-card p-4">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <SectionHeading title={editor.original ? t.editTitle : t.addTitle} help={editor.original ? t.editHelp : t.addHelp} />
        <Button type="button" size="sm" variant="ghost" onClick={onCancel} disabled={busy !== ""}>
          {t.cancel}
        </Button>
      </div>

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
        <Field label={t.fieldTimeout} hint={t.hintTimeout}>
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
          <>
            <Field label={t.fieldUrl} hint="https://…">
              <Input value={form.url} onChange={(event) => set("url", event.target.value)} placeholder="https://mcp.example.com/mcp" />
            </Field>
            <Field label={t.fieldAllowHosts} hint={t.hintList}>
              <Input value={form.allowHosts} onChange={(event) => set("allowHosts", event.target.value)} />
            </Field>
          </>
        )}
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

      <div className="mt-4 rounded-lg border bg-muted/20 p-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium">{t.mappingTitle}</p>
            <p className="mt-0.5 text-[0.68rem] text-muted-foreground/70">{t.mappingHelp}</p>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={discover} disabled={busy !== ""}>
            {busy === "discover" ? <Loader2 aria-hidden className="animate-spin" /> : <Wifi aria-hidden />}
            {busy === "discover" ? t.discovering : t.discover}
          </Button>
        </div>

        <div className="mt-2 space-y-2">
          {form.tools.length === 0 && <p className="text-xs text-muted-foreground/70">{t.mappingEmpty}</p>}
          {form.tools.map((row, index) => (
            <div key={index} className="flex items-center gap-2">
              <Input
                aria-label={t.mappingRemote}
                value={row.remote}
                placeholder="craft_find_tools"
                className="font-mono text-xs"
                onChange={(event) => setRow(index, { remote: event.target.value })}
              />
              <span aria-hidden className="text-muted-foreground/50">→</span>
              <Input
                aria-label={t.mappingExposed}
                value={row.exposed}
                placeholder="find_tools"
                className="font-mono text-xs"
                onChange={(event) => setRow(index, { exposed: event.target.value })}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t.mappingRemove}
                onClick={() => set("tools", form.tools.filter((_, i) => i !== index))}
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
          onClick={() => set("tools", [...form.tools, { remote: "", exposed: "" }])}
        >
          <Plus aria-hidden />
          {t.mappingAdd}
        </Button>

        {probe && (
          <div className="mt-3 space-y-2 border-t pt-2">
            {probe.error ? (
              <p className="text-xs text-destructive">
                {t.discoverFailed}: {probe.error}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                {t.discoveredCount(probe.tools.length)}
              </p>
            )}
            {probe.tools.length > 0 && (
              <ul className="flex flex-wrap gap-1.5">
                {probe.tools.map((tool) => (
                  <li
                    key={tool.name}
                    title={tool.description}
                    className="rounded-full border bg-background px-2 py-px font-mono text-[0.7rem]"
                  >
                    {tool.name}
                  </li>
                ))}
              </ul>
            )}
            {probe.log && probe.log.length > 0 && (
              <Block title={t.discoverLog}>
                <LogLines lines={probe.log} />
              </Block>
            )}
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center gap-2">
        <Button type="submit" size="sm" disabled={busy !== ""}>
          {busy === "save" ? <Loader2 aria-hidden className="animate-spin" /> : <Plus aria-hidden />}
          {busy === "save" ? t.saving : editor.original ? t.save : t.add}
        </Button>
      </div>
      {error && (
        <p className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 p-2.5 text-xs text-destructive">
          {t.error}: {error}
        </p>
      )}
    </form>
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
