import { Loader2, Square, Volume2, VolumeX } from "lucide-react";

import { PromptInputButton } from "@/components/ai-elements/prompt-input";
import { cn } from "@/lib/utils";
import type { VoiceState } from "@chat/lib/voice";

/**
 * The page's voice switch (Brief C).
 *
 * It sits with the composer's other controls, is a real button (so it is
 * reachable and operable from the keyboard), and reports its state through
 * `aria-pressed`. The choice lives in the page's own state: a reload starts
 * silent again, and with it off nothing is ever fetched.
 */
export function VoiceToggle({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) {
  const label = enabled ? "Turn the companion's voice off" : "Hear the companion's replies";
  return (
    <PromptInputButton
      type="button"
      onClick={onToggle}
      aria-pressed={enabled}
      aria-label={label}
      title={label}
    >
      {enabled ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
    </PromptInputButton>
  );
}

/** What one reply's control is doing, in words for its accessible name. */
function playLabel(state: VoiceState): string {
  switch (state) {
    case "loading":
      return "Preparing this reply to be read aloud";
    case "playing":
      return "Stop reading this reply";
    case "muted":
      return "This reply cannot be read aloud right now";
    default:
      return "Read this reply aloud";
  }
}

/**
 * One reply's play control: it starts a reply, stops one already playing, spins
 * while the audio is being fetched, and shows a muted icon when the host
 * refused. A muted control is not a dialog, a toast or a retry loop — the
 * conversation stays exactly as readable either way.
 */
export function VoicePlayButton({ state, onPlay }: { state: VoiceState; onPlay: () => void }) {
  const label = playLabel(state);
  return (
    <button
      type="button"
      onClick={onPlay}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors",
        "hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        state === "muted" && "opacity-60",
      )}
    >
      {state === "loading" ? (
        <Loader2 className="size-4 animate-spin" />
      ) : state === "playing" ? (
        <Square className="size-3.5" />
      ) : state === "muted" ? (
        <VolumeX className="size-4" />
      ) : (
        <Volume2 className="size-4" />
      )}
    </button>
  );
}
