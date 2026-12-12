import { useRef, useState, type FormEvent } from "react";
import { Loader2, Search } from "lucide-react";
import { Empty } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { shortId } from "@/lib/classification";
import type { AskAnswer, AskText } from "@/lib/cortex-types";
import { useText } from "@/lib/i18n";
import { memoryApi } from "@memory/api";
import { MEMORY_TEXT } from "@memory/lib/strings";
import type { MemoryData } from "@memory/lib/useMemoryData";

function Score({ value }: { value?: number }) {
  if (value === undefined || !Number.isFinite(value)) return null;
  return <span className="font-mono text-[0.66rem] tabular-nums text-muted-foreground">{value.toFixed(2)}</span>;
}

/**
 * The cortex ask surface as the page's search. The separate recall and
 * knowledge_search tool endpoints are not HTTP routes the console can call, so
 * this is the one existing read that answers a question with memories,
 * passages and facts.
 */
export function SearchPanel({ data, onOpen }: { data: MemoryData; onOpen: (id: string) => void }) {
  const t = useText(MEMORY_TEXT);
  const [q, setQ] = useState("");
  const [answer, setAnswer] = useState<AskAnswer | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef<AbortController | null>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = q.trim();
    if (!query) return;
    inFlight.current?.abort();
    const ctl = new AbortController();
    inFlight.current = ctl;
    setLoading(true);
    setError("");
    memoryApi
      .ask(query, ctl.signal)
      .then((reply) => setAnswer(reply))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        if (inFlight.current === ctl) setLoading(false);
      });
  };

  const openable = (item: AskText) => data.memories.some((memory) => memory.id === item.id);
  const memoryResult = (item: AskText) => (
    <li key={item.id} className="rounded-xl border bg-card p-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span className="font-mono">#{shortId(item.id)}</span>
        {item.title && <span className="font-medium text-foreground">{item.title}</span>}
        <Score value={item.score} />
      </div>
      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">{item.text}</p>
      {openable(item) ? (
        <Button type="button" variant="outline" size="xs" className="mt-2" onClick={() => onOpen(item.id)}>
          {t.searchOpen}
        </Button>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">{t.searchFullUnavailable}</p>
      )}
    </li>
  );

  let body;
  if (loading) {
    body = <Empty title={t.searching} />;
  } else if (error) {
    body = <Empty title={t.searchError}>{error}</Empty>;
  } else if (!answer) {
    body = <Empty title={t.searchTitle}>{t.searchDescription}</Empty>;
  } else if (answer.memories.length + answer.passages.length + answer.facts.length === 0) {
    body = <Empty title={t.searchEmpty} />;
  } else {
    body = (
      <div className="space-y-4">
        {answer.memories.length > 0 && (
          <section>
            <h3 className="mb-2 text-sm font-semibold">{t.searchMemories}</h3>
            <ul className="space-y-2">{answer.memories.map(memoryResult)}</ul>
          </section>
        )}
        {answer.passages.length > 0 && (
          <section>
            <h3 className="mb-2 text-sm font-semibold">{t.searchPassages}</h3>
            <ul className="space-y-2">
              {answer.passages.map((item) => (
                <li key={item.id} className="rounded-xl border bg-card p-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-mono">#{shortId(item.id)}</span>
                    {item.title && <span className="font-medium text-foreground">{item.title}</span>}
                    <Score value={item.score} />
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">{item.text}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
        {answer.facts.length > 0 && (
          <section>
            <h3 className="mb-2 text-sm font-semibold">{t.searchFacts}</h3>
            <ul className="space-y-1 text-sm">
              {answer.facts.map((fact) => (
                <li key={`${fact.subject}:${fact.predicate}:${fact.object}`} className="rounded-lg border bg-card px-3 py-2">
                  <span className="font-medium">{fact.subject}</span>{" "}
                  <span className="font-mono text-xs text-muted-foreground">{fact.predicate}</span>{" "}
                  <span className="font-medium">{fact.object}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    );
  }

  return (
    <section>
      <header className="mb-3">
        <h2 className="text-sm font-semibold">{t.searchTitle}</h2>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.searchDescription}</p>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.searchNote}</p>
      </header>
      <form className="flex flex-wrap gap-2" onSubmit={submit}>
        <label className="min-w-0 flex-1">
          <span className="sr-only">{t.searchTitle}</span>
          <Input
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder={t.searchPlaceholder}
            disabled={loading}
          />
        </label>
        <Button type="submit" disabled={loading || !q.trim()}>
          {loading ? <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" /> : <Search aria-hidden />}
          {loading ? t.searching : t.searchButton}
        </Button>
      </form>
      <div className="mt-4">{body}</div>
    </section>
  );
}
