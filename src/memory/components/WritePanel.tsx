import { useState } from "react";
import { OperationForm } from "@/components/manage/OperationForm";
import { Empty } from "@/components/page";
import { useText } from "@/lib/i18n";
import { asMemoryRecords } from "@/lib/memory";
import { MEMORY_TEXT } from "@memory/lib/strings";
import type { MemoryData } from "@memory/lib/useMemoryData";

/**
 * The compose surface. `memory.remember` does not take confidentiality or
 * subject refs, so the page keeps the host's operation intact and offers the
 * classification operation as a second, explicit step once the new id is known.
 * That id is the record the host just created: the classification form renders
 * it and submits it, but never lets an input change it.
 */
export function WritePanel({ data }: { data: MemoryData }) {
  const t = useText(MEMORY_TEXT);
  const [savedId, setSavedId] = useState("");
  const [notice, setNotice] = useState("");
  const remember = data.operations.find((operation) => operation.id === "memory.remember") ?? null;

  if (!remember) {
    return <Empty title={data.loading ? t.loading : t.writeUnavailable} />;
  }

  return (
    <section>
      <header className="mb-3">
        <h2 className="text-sm font-semibold">{t.writeTitle}</h2>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.writeDescription}</p>
      </header>

      <section className="rounded-xl border bg-card p-4">
        <h3 className="text-sm font-semibold">{t.writeRememberTitle}</h3>
        <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.writeRememberDescription}</p>
        <div className="mt-3">
          <OperationForm
            key="remember"
            operation={remember}
            runner={data.runner}
            t={t}
            onResult={(result) => {
              const id = asMemoryRecords([result])[0]?.id ?? "";
              if (!id) return;
              setSavedId(id);
              setNotice(t.writeSaved(id));
              data.reload();
            }}
          />
        </div>
      </section>

      {notice && (
        <p role="status" className="mt-2 rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          {notice}
        </p>
      )}

      {savedId && data.classify && (
        <section className="mt-3 rounded-xl border bg-card p-4">
          <h3 className="text-sm font-semibold">{t.writeClassifyTitle}</h3>
          <p className="mt-1 max-w-prose text-xs text-muted-foreground">{t.writeClassifyDescription}</p>
          <div className="mt-3">
            <OperationForm
              key={`classify-${savedId}`}
              operation={data.classify}
              runner={data.runner}
              t={t}
              defaults={{ id: savedId }}
              fixed={["id"]}
              onResult={() => data.reload()}
            />
          </div>
        </section>
      )}
      {savedId && !data.classify && <p className="mt-2 text-xs text-muted-foreground">{t.writeClassifyUnavailable}</p>}
    </section>
  );
}
