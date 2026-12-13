import { useState } from "react";

/**
 * The companion's reasoning, folded away.
 *
 * The port's disclosure: a small "thinking" toggle with a chevron, and the
 * reasoning itself in a bordered panel that scrolls rather than growing the
 * turn. It starts closed — reasoning is context for a reply, never the reply —
 * and a reply that is still thinking shows the panel closed too, so the words
 * that are about to be said are what the page shows first.
 */
export type ReasoningDisclosureProps = {
  text: string;
  /** The block is complete: the toggle stops saying "thinking". */
  done: boolean;
};

export function ReasoningDisclosure({ text, done }: ReasoningDisclosureProps) {
  const [open, setOpen] = useState(false);
  const label = done ? "Reasoning" : "Thinking";
  return (
    <div>
      <button
        type="button"
        className="reasoning__toggle"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className={`reasoning__chevron${open ? " reasoning__chevron--open" : ""}`} aria-hidden="true">
          ▶
        </span>
        {label}
      </button>
      {open ? <div className="reasoning__body">{text}</div> : null}
    </div>
  );
}
