import { useEffect } from "react";

import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Composer } from "@chat/components/chat/Composer";
import { VoiceToggle } from "@chat/components/chat/Voice";
import { EventLogButton } from "@chat/components/chat/EventLog";
import { MessageList } from "@chat/components/chat/MessageList";
import { TurnStatusLine } from "@chat/components/chat/Status";
import { Welcome } from "@chat/components/chat/Welcome";
import { exportConversation } from "@chat/lib/export";
import { companionName, useCompanionInfo } from "@chat/lib/info";
import { pendingBadge, pendingTitle, useProactivePending } from "@chat/lib/proactive";
import { useEidosChat } from "@chat/lib/useEidosChat";
import { useVoice } from "@chat/lib/useVoice";

/**
 * The chat page: one conversation with the companion, on the AG-UI endpoint.
 *
 * The page is the conversation: there is no frame above it, only the transcript,
 * the composer, and the turn's status at the foot of what has been said. The
 * page owns four things — who the companion is (`/api/info`), the person key
 * this browser speaks with, whether the companion queued something for the next
 * turn (`/api/proactive`), and the transcript to export — and the hook owns the
 * turn itself.
 */
export default function App() {
  const info = useCompanionInfo();
  const chat = useEidosChat();
  const pending = useProactivePending();
  // Voice is the page's own choice for this visit: off on every load, and off
  // means no speak request at all.
  const voice = useVoice(info?.model ?? "");

  const name = companionName(info);
  const vision = info?.vision === true;

  useEffect(() => {
    document.title = name;
  }, [name]);

  return (
    <div className="flex h-full flex-col">
      <Conversation className="flex-1">
        <ConversationContent>
          {chat.messages.length === 0 ? (
            <Welcome name={name} vision={vision} />
          ) : (
            <MessageList messages={chat.messages} voice={voice.enabled ? voice : undefined} />
          )}
          <TurnStatusLine status={chat.status} />
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="border-t border-border px-5 py-4">
        <Composer
          vision={vision}
          status={chat.status}
          busy={chat.running}
          canExport={chat.messages.length > 0}
          pending={pending}
          pendingTitle={pendingTitle(pending)}
          pendingLabel={pendingBadge(pending)}
          onSend={chat.send}
          onNewChat={() => chat.reset()}
          onExport={() => {
            void exportConversation({ threadId: chat.threadId, info, messages: chat.transcript });
          }}
          actions={
            <>
              <VoiceToggle enabled={voice.enabled} onToggle={voice.toggle} />
              <EventLogButton events={chat.events} />
            </>
          }
          onError={chat.noteError}
        />
      </div>
    </div>
  );
}
