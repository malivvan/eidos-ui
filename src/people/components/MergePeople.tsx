import { useRef, useState, type FormEvent } from "react";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useText } from "@/lib/i18n";
import { mergeCandidates, mergePerson } from "@/lib/people";
import { PEOPLE_TEXT } from "@people/lib/strings";
import type { PeopleData } from "@people/lib/usePeopleData";

function message(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/**
 * The roster's merge panel.
 *
 * Merging is fold-one-into-another, not a symmetric join: the source is retired
 * and its facts, relationship history and client keys move to the survivor.
 * The roster offers it directly so sorting out an anonymous handle does not
 * require discovering the control inside one person's page first.
 */
export function MergePeople({ data }: { data: PeopleData }) {
  const t = useText(PEOPLE_TEXT);
  const [from, setFrom] = useState("");
  const [into, setInto] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const inFlight = useRef(false);
  const candidates = mergeCandidates(data.rows);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlight.current) return;
    const fromRow = candidates.find((row) => row.profileId === from);
    const intoRow = candidates.find((row) => row.profileId === into);
    if (!fromRow?.profileId || !intoRow?.profileId) {
      setError(t.mergeRosterChooseBoth);
      return;
    }
    if (fromRow.profileId === intoRow.profileId) {
      setError(t.mergeRosterDifferent);
      return;
    }
    if (!window.confirm(t.mergeConfirm(fromRow.name, intoRow.name))) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    mergePerson(data.runner, fromRow.profileId, intoRow.profileId)
      .then(() => {
        setNotice(t.mergeRosterDone(fromRow.name, intoRow.name));
        setFrom("");
        setInto("");
        data.reload();
      })
      .catch((err: unknown) => setError(message(err)))
      .finally(() => {
        inFlight.current = false;
        setBusy(false);
      });
  };

  return (
    <section id="merge" className="mt-8 scroll-mt-20">
      <header className="mb-3">
        <h2 className="text-sm font-semibold">{t.mergeRosterTitle}</h2>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.mergeRosterDescription}</p>
      </header>

      {candidates.length < 2 ? (
        <p className="rounded-xl border border-dashed px-3 py-2 text-sm text-muted-foreground">
          {t.mergeRosterNoCandidates}
        </p>
      ) : (
        <form className="rounded-xl border bg-card p-4" onSubmit={submit} aria-busy={busy}>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block min-w-0">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">{t.mergeRosterFrom}</span>
              <Select value={from} onValueChange={setFrom} disabled={busy}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t.mergeRosterFromPlaceholder} />
                </SelectTrigger>
                <SelectContent>
                  {candidates.map((candidate) => (
                    <SelectItem key={candidate.key} value={candidate.profileId ?? candidate.key}>
                      {candidate.name} · {candidate.profileId ?? candidate.key}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="block min-w-0">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">{t.mergeRosterInto}</span>
              <Select value={into} onValueChange={setInto} disabled={busy}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t.mergeRosterIntoPlaceholder} />
                </SelectTrigger>
                <SelectContent>
                  {candidates.map((candidate) => (
                    <SelectItem key={candidate.key} value={candidate.profileId ?? candidate.key}>
                      {candidate.name} · {candidate.profileId ?? candidate.key}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button type="submit" size="sm" variant="outline" disabled={busy || !from || !into}>
              {busy ? <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" /> : <Check aria-hidden />}
              {busy ? t.merging : t.mergeRosterAction}
            </Button>
          </div>
          {error && (
            <p role="alert" className="mt-2 rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-xs text-destructive">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="mt-2 text-xs text-muted-foreground">
              {notice}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
