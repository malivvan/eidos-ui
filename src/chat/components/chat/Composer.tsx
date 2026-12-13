import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUp, ImagePlus, Square, X } from "lucide-react";

import type { SendInput, TurnStatus } from "@chat/lib/useEidosChat";

/** The largest image the page will attach: the same 8 MiB cap as before. */
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export type ComposerProps = {
  vision: boolean;
  status: TurnStatus;
  busy: boolean;
  /** The draft, owned by the page so the welcome's prompts can fill it. */
  value: string;
  onChange: (text: string) => void;
  onSend: (input: SendInput) => Promise<void>;
  /** Guide the turn that is running without interrupting it. */
  onSteer: (text: string) => void;
  /** Give up on the turn that is running. */
  onStop: () => void;
  onError: (message: string) => void;
};

/**
 * The composer.
 *
 * The port's input: one rounded card with the companion's caret, a textarea
 * that grows to a limit and no further, the image button the model's eyes earn,
 * and a send button that becomes a stop button while a turn is running. Enter
 * sends, Shift+Enter breaks a line, and an IME composition never sends: the
 * key belongs to the reader until they finish the word.
 */
export function Composer({ vision, status, busy, value, onChange, onSend, onSteer, onStop, onError }: ComposerProps) {
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [image, setImage] = useState<SendInput["image"]>(null);

  // The textarea grows with what is typed, up to the stylesheet's max-height;
  // past that it scrolls, so the composer never eats the conversation.
  useLayoutEffect(() => {
    const element = inputRef.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 140)}px`;
  }, [value]);

  // The page is the conversation: on load and after every turn, the caret is
  // where a reader would put it.
  useEffect(() => {
    if (!busy) inputRef.current?.focus();
  }, [busy]);

  const canSend = !busy && (value.trim().length > 0 || image !== null);
  // A message typed while the companion is answering is guidance for the turn
  // that is running, not a new turn: it is queued and read at the next safe
  // boundary, so nothing is interrupted and nothing is said twice.
  const canSteer = busy && value.trim().length > 0;

  const submit = () => {
    if (!canSend) return;
    const text = value;
    const attached = image;
    onChange("");
    setImage(null);
    void onSend({ text, image: attached });
  };

  const steer = () => {
    if (!canSteer) return;
    const text = value;
    onChange("");
    onSteer(text);
  };

  const attach = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      onError(`That image is larger than the ${Math.round(MAX_IMAGE_BYTES / (1024 * 1024))} MiB the page will attach.`);
      return;
    }
    try {
      const dataURL = await readAsDataURL(file);
      const comma = dataURL.indexOf(",");
      if (comma < 0) throw new Error("that file could not be read as an image");
      const mimeType = /^data:([^;]+)/.exec(dataURL)?.[1] || file.type || "image/png";
      setImage({ dataURL, base64: dataURL.slice(comma + 1), mimeType, name: file.name || "image" });
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className={`composer${image ? " composer--stacked" : ""}`}>
      {image ? (
        <div className="composer__attachment">
          <img className="composer__thumb" src={image.dataURL} alt={image.name} />
          <span className="composer__attachment-name">{image.name}</span>
          <button
            type="button"
            className="composer__btn composer__btn--attach"
            title="Remove the image"
            aria-label="Remove the image"
            onClick={() => setImage(null)}
          >
            <X className="size-4" />
          </button>
        </div>
      ) : null}
      <div className="composer__row">
        <span className="composer__caret" aria-hidden="true">
          ›
        </span>
        <textarea
          ref={inputRef}
          className="composer__input"
          rows={1}
          value={value}
          placeholder={busy ? "Steer the answer that is arriving…" : "Say something…"}
          aria-label="Your message"
          autoFocus
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            const composing = event.nativeEvent.isComposing || event.keyCode === 229;
            if (event.key !== "Enter" || event.shiftKey || composing) return;
            event.preventDefault();
            if (busy) steer();
            else submit();
          }}
        />
        {vision ? (
          <>
            <button
              type="button"
              className="composer__btn composer__btn--attach"
              title="Attach an image"
              aria-label="Attach an image"
              onClick={() => fileRef.current?.click()}
            >
              <ImagePlus className="size-4" />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/gif,image/webp"
              className="hidden"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                void attach(file);
              }}
            />
          </>
        ) : null}
        <button
          type="button"
          className="composer__btn composer__btn--send"
          title={busy ? "Steer this turn (Enter)" : `Send (${status === "error" ? "the last turn failed" : "Enter"})`}
          aria-label={busy ? "Steer this turn" : "Send"}
          disabled={busy ? !canSteer : !canSend}
          onClick={busy ? steer : submit}
        >
          <ArrowUp className="size-4" strokeWidth={2.5} />
        </button>
        {busy ? (
          <button
            type="button"
            className="composer__btn composer__btn--stop"
            title="Cancel this turn"
            aria-label="Cancel this turn"
            onClick={onStop}
          >
            <Square className="size-4" />
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** Read a file as a data URL, in the promise shape the composer awaits. */
function readAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("that file could not be read"));
    reader.readAsDataURL(file);
  });
}
