// A yes-popup for a destructive action.
//
// One shared dialog, so every destructive control in the console asks in the
// same shape: a title, the warning body the caller writes, Cancel and Confirm.
// The dialog is Radix's, which is what traps focus inside it, closes on Esc and
// returns focus to the control that opened it — the page contributes only its
// words and its confirm handler, never a second focus or keyboard scheme.

import { useEffect, useRef, type ReactNode } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface YesPopupProps {
  open: boolean;
  title: string;
  /** The warning body: what is removed, and what cannot be recovered. */
  children?: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  /** A last line under the buttons: why the page asks at all. */
  note?: string;
  /** Whether the operation is in flight; the buttons wait for it. */
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * The dialog's frame, shared with the challenge popup so both draw one surface.
 * Children are the body above the buttons; `actions` is the button row.
 */
export function PopupFrame({
  open,
  title,
  describedBy,
  children,
  actions,
  note,
  onCancel,
}: {
  open: boolean;
  title: string;
  describedBy?: string;
  children?: ReactNode;
  actions: ReactNode;
  note?: string;
  onCancel: () => void;
}) {
  // Radix returns focus to the trigger when it has one; these popups are opened
  // from a page button that is not a DialogTrigger, so the element that held
  // focus on open is remembered here and focused again on close.
  const returnTo = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const active = document.activeElement;
    returnTo.current = active instanceof HTMLElement ? active : null;
  }, [open]);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 motion-reduce:transition-none" />
        <DialogPrimitive.Content
          // A dialog that asks before an irreversible action is an alert
          // dialog: assistive technology announces it as one.
          role="alertdialog"
          aria-describedby={describedBy}
          className="fixed top-1/2 left-1/2 z-50 w-[min(34rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-xl border bg-card p-5 shadow-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none"
          onCloseAutoFocus={(event) => {
            const target = returnTo.current;
            if (!target || !document.contains(target)) return;
            event.preventDefault();
            target.focus();
          }}
        >
          <DialogPrimitive.Title className="flex items-start gap-2 text-base font-semibold">
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
            <span>{title}</span>
          </DialogPrimitive.Title>
          <div id={describedBy} className="mt-2 space-y-2 text-sm text-muted-foreground">
            {children}
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
            {actions}
          </div>
          {note && <p className="mt-3 text-[0.7rem] text-muted-foreground/80">{note}</p>}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/**
 * The plain yes-popup: one deliberate confirmation, no phrase. Use it for an
 * action whose blast radius is small or whose data can be rebuilt; anything
 * larger asks for a typed challenge instead (ChallengePopup).
 */
export function YesPopup({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel,
  note,
  busy = false,
  onCancel,
  onConfirm,
}: YesPopupProps) {
  return (
    <PopupFrame
      open={open}
      title={title}
      describedBy="yes-popup-body"
      note={note}
      onCancel={onCancel}
      actions={
        <>
          <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button type="button" variant="destructive" onClick={onConfirm} disabled={busy}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </PopupFrame>
  );
}
