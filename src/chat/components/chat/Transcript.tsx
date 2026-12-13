import { Markdown } from "@/components/ai/markdown";
import type { ChatMessage } from "@chat/lib/useEidosChat";
import type { VoiceState } from "@chat/lib/voice";
import { ReasoningDisclosure } from "@chat/components/chat/Reasoning";
import { ToolCard } from "@chat/components/chat/ToolCard";
import { VoicePlayButton } from "@chat/components/chat/Voice";

/** The text of a message, for the turn that is read aloud. */
function textOf(message: ChatMessage): string {
  return message.parts
    .filter((part): part is { kind: "text"; text: string } => part.kind === "text")
    .map((part) => part.text)
    .join("");
}

export type TranscriptProps = {
  messages: ChatMessage[];
  /** The newest turn is still arriving: its last text block carries the caret. */
  streaming: boolean;
  /**
   * Voice, offered only while the page's switch is on: each companion reply
   * gets a play control. Absent means no control and no request.
   */
  voice?: {
    stateFor: (messageId: string) => VoiceState;
    play: (messageId: string, text: string) => void;
  };
};

/**
 * The conversation.
 *
 * The port's transcript: the reader's turns are a caret and what they said, the
 * companion's are plain prose at the reading width — no bubbles, because a
 * bubble is a message and this is a conversation. Between the prose sit the
 * turn's working: its reasoning, folded away, and a card per tool call.
 *
 * Tool traffic is shown but never enters the exported transcript.
 */
export function Transcript({ messages, streaming, voice }: TranscriptProps) {
  return (
    <>
      {messages.map((message, index) => {
        const live = streaming && index === messages.length - 1;
        if (message.role === "user") {
          return (
            <div className="msg msg--user" key={message.id}>
              <span className="msg__caret" aria-hidden="true">
                ›
              </span>
              <div className="msg__body">
                {message.image ? (
                  <img className="msg__image" src={message.image.url} alt={message.image.name || "attached image"} />
                ) : null}
                <div className="msg__text">{textOf(message)}</div>
                {message.steering ? (
                  <span className="msg__note" title="Delivered into the turn that was already running">
                    steering this answer
                  </span>
                ) : null}
              </div>
            </div>
          );
        }

        const spoken = textOf(message);
        const lastText = message.parts.reduce((last, part, position) => (part.kind === "text" ? position : last), -1);
        return (
          <div className="msg msg--assistant" key={message.id}>
            {message.parts.map((part, position) => {
              if (part.kind === "reasoning") {
                return (
                  <ReasoningDisclosure
                    key={`${message.id}-reasoning-${position}`}
                    text={part.text}
                    done={part.done === true || !live}
                  />
                );
              }
              if (part.kind === "tool") {
                return <ToolCard key={`${message.id}-tool-${part.call.id}`} call={part.call} />;
              }
              return (
                <div className="msg__text md" key={`${message.id}-text-${position}`}>
                  <Markdown>{part.text}</Markdown>
                  {live && position === lastText ? <span className="msg__cursor" aria-hidden="true" /> : null}
                </div>
              );
            })}
            {voice && spoken.trim() ? (
              <VoicePlayButton state={voice.stateFor(message.id)} onPlay={() => voice.play(message.id, spoken)} />
            ) : null}
          </div>
        );
      })}
    </>
  );
}
