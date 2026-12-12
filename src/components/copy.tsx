// The click-to-copy affordance, in one place.
//
// A memory's id, its provenance and the classification queue all copy a value
// the page shows but does not own. The pattern is the same everywhere: a
// button (or a value drawn as one), the copy icon swapping to a check for a
// moment, an accessible name that changes with it, and a slot whose width never
// changes so nothing around it moves. The labels are the page's own words; this
// module holds no copy of its own.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** How long a copy confirmation stays before the affordance resets. */
const COPIED_MS = 1500;

/** The copy state and the one-shot timer that resets it. */
export function useCopy(value: string, resetMs = COPIED_MS) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      if (timer.current !== undefined) window.clearTimeout(timer.current);
    },
    [],
  );

  const copy = () => {
    const clipboard = navigator.clipboard;
    if (!clipboard) return;
    clipboard.writeText(value).then(
      () => {
        setCopied(true);
        if (timer.current !== undefined) window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(false), resetMs);
      },
      () => undefined,
    );
  };

  return { copied, copy };
}

/**
 * A value that is copied when clicked, with the copy mark in a fixed slot so
 * the row never shifts. `display` may be richer than `value`; the clipboard
 * always gets `value`, the exact wire text.
 */
export function CopyValue({
  value,
  label,
  copiedLabel,
  display,
  className,
}: {
  /** The exact text the clipboard receives. */
  value: string;
  /** The affordance's name before copying, e.g. "Copy Timestamp". */
  label: string;
  /** Its name and the confirmation after copying, e.g. "Copied". */
  copiedLabel: string;
  /** What the row shows; defaults to the value itself. */
  display?: ReactNode;
  className?: string;
}) {
  const { copied, copy } = useCopy(value);
  return (
    <button
      type="button"
      onClick={copy}
      title={copied ? copiedLabel : value}
      className={cn(
        "group inline-flex max-w-full items-center gap-1 rounded-sm text-left outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50",
        className,
      )}
    >
      <span className="min-w-0 [overflow-wrap:anywhere]">{display ?? value}</span>
      <span aria-hidden className="inline-flex size-3 shrink-0 items-center justify-center text-muted-foreground/70">
        {copied ? (
          <Check className="size-3" />
        ) : (
          <Copy className="size-3 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none" />
        )}
      </span>
      {/* The value stays part of the button's name; this adds what a click does. */}
      <span className="sr-only">{label}</span>
      <span aria-live="polite" className="sr-only">
        {copied ? copiedLabel : ""}
      </span>
    </button>
  );
}

/** The icon-only copy button, for a value whose text is already on screen. */
export function CopyButton({
  value,
  label,
  copiedLabel,
  className,
}: {
  value: string;
  label: string;
  copiedLabel: string;
  className?: string;
}) {
  const { copied, copy } = useCopy(value);
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label={copied ? copiedLabel : label}
      title={copied ? copiedLabel : value}
      onClick={copy}
      className={className}
    >
      {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
      <span aria-live="polite" className="sr-only">
        {copied ? copiedLabel : ""}
      </span>
    </Button>
  );
}
