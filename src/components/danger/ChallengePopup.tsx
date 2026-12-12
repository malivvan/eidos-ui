// The typed-challenge popup: a yes-popup whose confirm stays disabled until the
// operator reproduces a phrase exactly.
//
// It is the heavier of the two frictions (YesPopup is the lighter one). The
// matching rule is the pure `meetsChallenge` in lib/destructive, so the same
// answer is judged the same way wherever a challenge is asked; this file owns
// only the dialog frame, the input and the one-shot submit guard.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { meetsChallenge } from "@/lib/destructive";
import { PopupFrame } from "./YesPopup";

export interface ChallengePopupProps {
  open: boolean;
  title: string;
  /** What will happen, and why it cannot be undone. */
  children?: ReactNode;
  /** The exact phrase that arms the action; matching ignores case. */
  phrase: string;
  /** The input's label, in the page's voice: what to type and where it is. */
  challengeLabel: string;
  /** A short hint under the label, e.g. "the first five words of the content". */
  challengeHint?: string;
  /** The armed action's label, e.g. PERMANENTLY DELETE. */
  actionLabel: string;
  cancelLabel: string;
  /** Whether the action is in flight; the buttons wait for it. */
  busy?: boolean;
  note?: string;
  onCancel: () => void;
  /** Called at most once per opening. */
  onConfirm: () => void;
}

export function ChallengePopup({
  open,
  title,
  children,
  phrase,
  challengeLabel,
  challengeHint,
  actionLabel,
  cancelLabel,
  busy = false,
  note,
  onCancel,
  onConfirm,
}: ChallengePopupProps) {
  const [typed, setTyped] = useState("");
  // A second Enter or click in the same opening must not run the action twice.
  // `fired` is the synchronous guard (a ref updates before React re-renders);
  // `sent` is what the button's disabled state reads.
  const fired = useRef(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTyped("");
    setSent(false);
    fired.current = false;
  }, [open]);

  const armed = !busy && !sent && meetsChallenge(typed, phrase);

  const confirm = () => {
    if (!armed || fired.current) return;
    fired.current = true;
    setSent(true);
    onConfirm();
  };

  return (
    <PopupFrame
      open={open}
      title={title}
      describedBy="challenge-popup-body"
      note={note}
      onCancel={onCancel}
      actions={
        <>
          <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button type="button" variant="destructive" onClick={confirm} disabled={!armed}>
            {actionLabel}
          </Button>
        </>
      }
    >
      {children}
      <label className="mt-1 block">
        <span className="mb-1 block text-xs font-medium text-foreground">{challengeLabel}</span>
        <Input
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              confirm();
            }
          }}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label={challengeLabel}
          aria-describedby={challengeHint ? "challenge-popup-hint" : undefined}
        />
        {challengeHint && (
          <span id="challenge-popup-hint" className="mt-1 block text-[0.7rem] text-muted-foreground/80">
            {challengeHint}
          </span>
        )}
      </label>
    </PopupFrame>
  );
}
