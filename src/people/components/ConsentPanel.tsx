import { useRef, useState, type FormEvent } from "react";
import { Loader2, ShieldCheck, ShieldX } from "lucide-react";
import { ConsentVerdictChip } from "@/components/chips";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatTimestamp } from "@/lib/classification";
import { useLang, useText } from "@/lib/i18n";
import { grantConsent, revokeConsent, type ConsentRecord } from "@/lib/people";
import { PEOPLE_TEXT } from "@people/lib/strings";
import type { PeopleData } from "@people/lib/usePeopleData";

function nameOf(data: PeopleData, profileId: string): string {
  return data.rows.find((row) => row.profileId === profileId)?.name ?? profileId;
}

/** One grant or revocation: the subject, the listener, the scope. */
function ConsentForm({ mode, data }: { mode: "grant" | "revoke"; data: PeopleData }) {
  const t = useText(PEOPLE_TEXT);
  const [subject, setSubject] = useState("");
  const [listener, setListener] = useState("");
  const [scope, setScope] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const inFlight = useRef(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlight.current) return;
    const input = { subject: subject.trim(), listener: listener.trim(), scope: scope.trim() };
    if (!input.subject || !input.listener || !input.scope) {
      setError(t.consentFieldsRequired);
      return;
    }
    if (mode === "revoke" && !window.confirm(t.confirmRevokeConsent)) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    const call = mode === "grant" ? grantConsent : revokeConsent;
    call(data.runner, input)
      .then(() => {
        setNotice(t.consentRecorded);
        setSubject("");
        setListener("");
        setScope("");
        data.reload();
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => {
        inFlight.current = false;
        setBusy(false);
      });
  };

  return (
    <form className="rounded-xl border bg-card p-4" aria-busy={busy} onSubmit={submit}>
      <h3 className="text-sm font-semibold">
        {mode === "grant" ? t.grantConsent : t.revokeConsent}
      </h3>
      <div className="mt-2 grid gap-2">
        <label className="block min-w-0">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">{t.consentFormSubject}</span>
          <Input
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            list="consent-people"
            autoComplete="off"
          />
        </label>
        <label className="block min-w-0">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">{t.consentFormListener}</span>
          <Input
            value={listener}
            onChange={(event) => setListener(event.target.value)}
            list="consent-people"
            autoComplete="off"
          />
        </label>
        <label className="block min-w-0">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">{t.consentFormScope}</span>
          <Input
            value={scope}
            onChange={(event) => setScope(event.target.value)}
            placeholder={t.consentFormScopePlaceholder}
          />
        </label>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <Button type="submit" size="sm" variant={mode === "grant" ? "default" : "outline"} disabled={busy}>
          {busy ? <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" /> : mode === "grant" ? <ShieldCheck aria-hidden /> : <ShieldX aria-hidden />}
          {busy ? t.recording : mode === "grant" ? t.grantConsent : t.revokeConsent}
        </Button>
      </div>
      {error && <p className="mt-2 rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-xs text-destructive">{error}</p>}
      {notice && <p role="status" className="mt-2 text-xs text-muted-foreground">{notice}</p>}
    </form>
  );
}

/**
 * The consent panel on the roster.
 *
 * It is the feature home the Settings console no longer carries: the same two
 * host operations, `consent.grant` and `consent.revoke`, with the records they
 * wrote listed beside them. A person's page links here to revoke; nothing on
 * that page writes a consent record itself, because the pointer is the one
 * place revocation happens.
 */
export function ConsentPanel({ data }: { data: PeopleData }) {
  const t = useText(PEOPLE_TEXT);
  const lang = useLang();
  const people = Array.from(
    new Map(data.rows.filter((row) => row.profileId).map((row) => [row.profileId as string, row])).values(),
  );
  const records: ConsentRecord[] = data.consents;

  return (
    <section id="consent" className="mt-8 scroll-mt-20">
      <header className="mb-3">
        <h2 className="text-sm font-semibold">{t.consentPanelTitle}</h2>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.consentPanelDescription}</p>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.consentRules}</p>
      </header>

      <datalist id="consent-people">
        {people.map((row) => (
          <option key={row.key} value={row.profileId ?? ""}>
            {row.name}
          </option>
        ))}
      </datalist>

      <div className="grid gap-3 md:grid-cols-2">
        <ConsentForm mode="grant" data={data} />
        <ConsentForm mode="revoke" data={data} />
      </div>

      <div className="mt-4">
        {data.errors.consents && (
          <p className="mb-2 rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-xs text-destructive">
            {t.consentsUnavailable}: {data.errors.consents}
          </p>
        )}
        {records.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t.noConsentsYet}</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full min-w-[36rem] text-sm">
              <caption className="sr-only">{t.consentPanelTitle}</caption>
              <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">{t.consentFormSubject}</th>
                  <th scope="col" className="px-3 py-2 font-medium">{t.consentFormListener}</th>
                  <th scope="col" className="px-3 py-2 font-medium">{t.consentScope}</th>
                  <th scope="col" className="px-3 py-2 font-medium">{t.consentVerdict}</th>
                  <th scope="col" className="px-3 py-2 font-medium">{t.consentDate}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {records.map((record) => (
                  <tr key={record.id} className="align-top">
                    <td className="px-3 py-2">
                      <span className="font-medium">{nameOf(data, record.subject)}</span>
                      <span className="block font-mono text-[0.66rem] text-muted-foreground">{record.subject}</span>
                    </td>
                    <td className="px-3 py-2">
                      <span className="font-medium">{nameOf(data, record.listener)}</span>
                      <span className="block font-mono text-[0.66rem] text-muted-foreground">{record.listener}</span>
                    </td>
                    <td className="px-3 py-2">
                      <code className="rounded bg-muted/60 px-1.5 py-0.5 text-xs [overflow-wrap:anywhere]">{record.scope}</code>
                    </td>
                    <td className="px-3 py-2">
                      <ConsentVerdictChip granted={record.granted} />
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      <time dateTime={record.at || undefined}>{formatTimestamp(lang, record.at) || "—"}</time>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
