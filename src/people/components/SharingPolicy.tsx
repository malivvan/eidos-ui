import { useEffect, useRef, useState } from "react";
import { Loader2, Save, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useText } from "@/lib/i18n";
import { saveSharing } from "@/lib/people";
import { cn } from "@/lib/utils";
import { PEOPLE_TEXT } from "@people/lib/strings";
import type { PeopleData } from "@people/lib/usePeopleData";

/**
 * The interpersonal auto-accept policy, moved out of Settings.
 *
 * It is the one knob that decides whether a companion-inferred edge may take
 * effect without the operator. The card says what off means, because off is
 * the ask-default; turning it on is an explicit save, never a silent toggle.
 * The same `settings.get` / `settings.save.sharing` operations back it, so the
 * host's row and its restart rule are unchanged.
 */
export function SharingPolicy({ data }: { data: PeopleData }) {
  const t = useText(PEOPLE_TEXT);
  const [autoAccept, setAutoAccept] = useState(data.sharing?.autoAccept ?? false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const inFlight = useRef(false);

  useEffect(() => {
    if (data.sharing?.autoAccept !== null && data.sharing?.autoAccept !== undefined) {
      setAutoAccept(data.sharing.autoAccept);
    }
  }, [data.sharing?.autoAccept]);

  const available = data.sharing?.available === true && !data.errors.sharing;

  const save = () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    saveSharing(data.runner, autoAccept)
      .then(() => {
        setNotice(t.sharingSaved);
        data.reload();
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => {
        inFlight.current = false;
        setBusy(false);
      });
  };

  return (
    <section id="sharing" className="mt-10 scroll-mt-20">
      <header className="mb-3">
        <h2 className="text-sm font-semibold">{t.sharingTitle}</h2>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.sharingDescription}</p>
      </header>

      {data.errors.sharing && (
        <p className="mb-2 rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-xs text-destructive">
          {t.sharingUnavailable}: {data.errors.sharing}
        </p>
      )}

      <div className={cn("rounded-xl border bg-card p-4", !available && "opacity-90")}>
        <label className="flex items-start gap-3">
          <Switch
            checked={autoAccept}
            onCheckedChange={setAutoAccept}
            disabled={!available || busy}
            aria-label={t.sharingKnob}
          />
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 text-sm font-medium">
              <ShieldCheck aria-hidden className="size-3.5 text-muted-foreground" />
              {t.sharingKnob}
            </span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              {autoAccept ? t.sharingOn : t.sharingOff}
            </span>
          </span>
        </label>

        <p className="mt-2 max-w-prose text-xs text-muted-foreground">{t.sharingAskDefault}</p>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.sharingGatedNote}</p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={save} disabled={!available || busy}>
            {busy ? <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" /> : <Save aria-hidden />}
            {busy ? t.sharingSaving : t.sharingSave}
          </Button>
          <span className="text-xs text-muted-foreground">{t.sharingRestartNote}</span>
        </div>

        {!available && !data.errors.sharing && (
          <p className="mt-2 text-xs text-muted-foreground">{t.sharingUnavailable}</p>
        )}
        {error && (
          <p className="mt-2 rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-xs text-destructive">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="mt-2 text-xs text-muted-foreground">
            {notice}
          </p>
        )}
      </div>
    </section>
  );
}
