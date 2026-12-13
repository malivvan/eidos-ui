import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { Reasoning, ReasoningContent, ReasoningTrigger } from "@/components/ai-elements/reasoning";
import { Tool, ToolContent, ToolHeader, ToolInput, ToolOutput } from "@/components/ai-elements/tool";
import type { ToolUIPart } from "@/lib/ai-types";
import type { ChatMessage, ToolCall } from "@chat/lib/useEidosChat";
import type { VoiceState } from "@chat/lib/voice";
import { VoicePlayButton } from "@chat/components/chat/Voice";

/** The status a tool card shows for a call that is still streaming or finished. */
function toolState(call: ToolCall): ToolUIPart["state"] {
  if (!call.done) return "input-streaming";
  return call.result === undefined ? "input-available" : "output-available";
}

function ToolCallCard({ call }: { call: ToolCall }) {
  return (
    <Tool defaultOpen={false}>
      <ToolHeader title={call.name} type={`tool-${call.name}`} state={toolState(call)} />
      <ToolContent>
        {call.args ? <ToolInput input={call.args} /> : null}
        {call.result !== undefined ? (
          <ToolOutput output={call.result} errorText={undefined} />
        ) : null}
      </ToolContent>
    </Tool>
  );
}

export type MessageListProps = {
  messages: ChatMessage[];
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
 * The conversation, drawn with the AI Elements: the reader's turns as message
 * bubbles, the companion's as reasoning (collapsed when it is done), markdown,
 * and tool cards. Tool traffic is shown but never becomes part of the exported
 * transcript.
 */
export function MessageList({ messages, voice }: MessageListProps) {
  return (
    <div className="flex flex-col gap-6 py-6">
      {messages.map((message) => {
        if (message.role === "user") {
          return (
            <Message from="user" key={message.id}>
              <MessageContent>
                {message.image ? (
                  <img
                    src={message.image.url}
                    alt={message.image.name || "attached image"}
                    className="max-h-64 w-fit rounded-md"
                  />
                ) : null}
                <p className="whitespace-pre-wrap">{textOf(message)}</p>
              </MessageContent>
            </Message>
          );
        }
        const spoken = textOf(message);
        return (
          <Message from="assistant" key={message.id}>
            {message.parts.map((part, index) => {
              if (part.kind === "reasoning") {
                return (
                  <Reasoning
                    key={`${message.id}-reasoning-${index}`}
                    isStreaming={!part.done}
                  >
                    <ReasoningTrigger />
                    <ReasoningContent>{part.text}</ReasoningContent>
                  </Reasoning>
                );
              }
              if (part.kind === "tool") {
                return <ToolCallCard key={`${message.id}-tool-${part.call.id}`} call={part.call} />;
              }
              return (
                <MessageContent key={`${message.id}-text-${index}`}>
                  <MessageResponse>{part.text}</MessageResponse>
                </MessageContent>
              );
            })}
            {voice && spoken.trim() ? (
              <VoicePlayButton
                state={voice.stateFor(message.id)}
                onPlay={() => voice.play(message.id, spoken)}
              />
            ) : null}
          </Message>
        );
      })}
    </div>
  );
}

/** The text parts of a message, for the reader's own turn (which has one). */
function textOf(message: ChatMessage): string {
  return message.parts
    .filter((part): part is { kind: "text"; text: string } => part.kind === "text")
    .map((part) => part.text)
    .join("");
}
