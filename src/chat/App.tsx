import { Download, Sparkles, SquarePen } from "lucide-react";

import { ConversationScrollButton } from "@/components/ai-elements/conversation";
import { StickToBottom } from "use-stick-to-bottom";
import { useEffect, useState } from "react";

import { Composer } from "@chat/components/chat/Composer";
import { EventLogButton } from "@chat/components/chat/EventLog";
import { RuntimeStatsBar } from "@chat/components/chat/RuntimeStatsBar";
import { TurnStatus } from "@chat/components/chat/Status";
import { Transcript } from "@chat/components/chat/Transcript";
import { VoiceToggle } from "@chat/components/chat/Voice";
import { Welcome } from "@chat/components/chat/Welcome";
import { exportConversation } from "@chat/lib/export";
import { companionName, useCompanionInfo } from "@chat/lib/info";
import { pendingBadge, pendingTitle, useProactivePending } from "@chat/lib/proactive";
import { useEidosChat } from "@chat/lib/useEidosChat";
import { useRuntimeStats } from "@chat/lib/useRuntimeStats";
import { useVoice } from "@chat/lib/useVoice";

/**
 * The chat page: one conversation with the companion, on the AG-UI endpoint.
 *
 * The page is the conversation — there is no frame above it, only the
 * transcript, a toolbar that says what the turn is doing, and the composer. It
 * owns five things: who the companion is (`/api/info`), the person key this
 * browser speaks with, whether the companion queued something for the next turn
 * (`/api/proactive`), the draft the welcome's prompts can fill, and the
 * transcript to export. The hook owns the turn itself.
 *
 * The layout and its stylesheet are a port of reasonix's served chat
 * (`internal/serve/index.html`), carried onto eidos's own architecture: the
 * transport, the transcript model and every control are this page's.
 */
export default function App() {
  const info = useCompanionInfo();
  const chat = useEidosChat();
  const stats = useRuntimeStats(chat.running);
  const pending = useProactivePending();
  // The draft lives here so the welcome's three starting lines can fill it;
  // the composer still owns the caret, the image and the send.
  const [draft, setDraft] = useState("");
  // Voice is the page's own choice for this visit: off on every load, and off
  // means no speak request at all.
  const voice = useVoice(info?.model ?? "");

  const name = companionName(info);
  const vision = info?.vision === true;
  const empty = chat.messages.length === 0;

  useEffect(() => {
    document.title = name;
  }, [name]);

  return (
    <div className="chat-page">
      <StickToBottom className="chat-transcript" initial="smooth" resize="smooth" role="log">
        <StickToBottom.Content className={`chat-column${empty ? " chat-column--welcome" : ""}`}>
          {empty ? (
            <Welcome
              name={name}
              model={info?.model ?? ""}
              version={info?.version ?? ""}
              vision={vision}
              onExample={setDraft}
            />
          ) : (
            <Transcript
              messages={chat.messages}
              streaming={chat.running}
              voice={voice.enabled ? voice : undefined}
            />
          )}
        </StickToBottom.Content>
        <ConversationScrollButton className="chat-scroll" />
      </StickToBottom>

      <div className="chat-footer">
        <div className="chat-toolbar">
          <TurnStatus status={chat.status} metrics={chat.turnMetrics} />
          <RuntimeStatsBar stats={stats} metrics={chat.turnMetrics} running={chat.running} />
          <span className="chat-toolbar__spacer" />
          {pending > 0 ? (
            <span className="chat-toolbar__badge" title={pendingTitle(pending)} aria-label={pendingBadge(pending)}>
              <Sparkles className="size-3" aria-hidden="true" />
              {pending}
            </span>
          ) : null}
          <VoiceToggle enabled={voice.enabled} onToggle={voice.toggle} />
          <EventLogButton events={chat.events} />
          <button
            type="button"
            className="chat-toolbar__btn"
            onClick={() => {
              setDraft("");
              chat.reset();
            }}
            disabled={chat.running}
            title="Start a new conversation"
            aria-label="Start a new conversation"
          >
            <SquarePen className="size-4" />
          </button>
          <button
            type="button"
            className="chat-toolbar__btn"
            onClick={() => {
              void exportConversation({ threadId: chat.threadId, info, messages: chat.transcript });
            }}
            disabled={empty}
            title="Download this conversation as Markdown"
            aria-label="Download this conversation as Markdown"
          >
            <Download className="size-4" />
          </button>
        </div>
        {chat.error?.hint ? (
          <div className="chat-recovery" role="alert">
            <span className="chat-recovery__text">{chat.error.hint}</span>
            <button
              type="button"
              className="chat-recovery__btn"
              onClick={() => {
                setDraft("");
                chat.reset();
              }}
              disabled={chat.running}
            >
              New conversation
            </button>
          </div>
        ) : null}
        <Composer
          vision={vision}
          status={chat.status}
          busy={chat.running}
          value={draft}
          onChange={setDraft}
          onSend={chat.send}
          onSteer={chat.steer}
          onStop={chat.stop}
          onError={chat.noteError}
        />
      </div>
    </div>
  );
}
