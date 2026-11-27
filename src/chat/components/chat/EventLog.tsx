import { ListTree } from "lucide-react";

import { PromptInputButton } from "@/components/ai-elements/prompt-input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { describeEvent } from "@chat/lib/useEidosChat";
import type { AGUIEvent } from "@chat/lib/sse";

export type EventLogButtonProps = {
  events: AGUIEvent[];
};

/**
 * The debug surface, as one tiny button beside the ones that send and clear the
 * conversation: every AG-UI event the turn produced, newest first, in a popover
 * that opens upward from the composer. It is there for when a turn behaves
 * oddly, not for reading, so it stays shut until asked and is disabled while
 * there is nothing to show.
 */
export function EventLogButton({ events }: EventLogButtonProps) {
  const count = events.length;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <PromptInputButton
          type="button"
          disabled={count === 0}
          title={count === 0 ? "No events yet" : `The turn's events (${count})`}
          aria-label="Events"
        >
          <ListTree className="size-4" />
        </PromptInputButton>
      </PopoverTrigger>
      <PopoverContent side="top" align="end" className="w-[26rem] max-w-[calc(100vw-2rem)] p-0">
        <div className="flex items-baseline justify-between gap-2 border-b px-3 py-2 text-xs font-medium">
          <span>events</span>
          <span className="font-mono text-muted-foreground">{count}</span>
        </div>
        <ol className="max-h-64 space-y-0.5 overflow-y-auto p-3 font-mono text-[0.7rem] leading-relaxed">
          {events.map((event, index) => (
            <li key={`${event.type}-${index}`} className="truncate">
              <span className="text-primary">{event.type}</span> {describeEvent(event)}
            </li>
          ))}
        </ol>
      </PopoverContent>
    </Popover>
  );
}
