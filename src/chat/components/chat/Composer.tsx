import { type ReactNode } from "react";
import { Download, ImagePlus, Sparkles, SquarePen } from "lucide-react";

import {
  PromptInput,
  PromptInputAttachment,
  PromptInputAttachments,
  PromptInputBody,
  PromptInputButton,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
  usePromptInputAttachments,
} from "@/components/ai-elements/prompt-input";
import type { ChatStatus, FileUIPart } from "@/lib/ai-types";
import type { SendInput, TurnStatus } from "@chat/lib/useEidosChat";

/** The largest image the page will attach: the same 8 MiB cap as before. */
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

/** The composer's submit state, in the shape the AI Elements expect. */
function composerStatus(status: TurnStatus): ChatStatus {
  switch (status) {
    case "sending":
      return "submitted";
    case "thinking":
    case "waiting":
      return "streaming";
    case "error":
      return "error";
    default:
      return "ready";
  }
}

/** Turn a submitted data URL back into the parts the run payload needs. */
function pendingImageFrom(file: FileUIPart | undefined): SendInput["image"] {
  if (!file || !file.url.startsWith("data:")) return null;
  const comma = file.url.indexOf(",");
  if (comma < 0) return null;
  const header = file.url.slice("data:".length, comma);
  const mimeType = header.split(";")[0] || file.mediaType || "image/png";
  return {
    dataURL: file.url,
    base64: file.url.slice(comma + 1),
    mimeType,
    name: file.filename || "image",
  };
}

/** The image button: only offered when the model can see. */
function AttachButton() {
  const attachments = usePromptInputAttachments();
  return (
    <PromptInputButton
      type="button"
      onClick={() => attachments.openFileDialog()}
      title="Attach an image"
      aria-label="Attach an image"
    >
      <ImagePlus className="size-4" />
    </PromptInputButton>
  );
}

export type ComposerProps = {
  vision: boolean;
  status: TurnStatus;
  busy: boolean;
  /** Whether there is a transcript to download. */
  canExport: boolean;
  onSend: (input: SendInput) => Promise<void>;
  /** Start a fresh conversation: the page keeps one transcript at a time. */
  onNewChat: () => void;
  /** Download the transcript as Markdown. */
  onExport: () => void;
  /** Page-owned controls drawn in the same row, before the send button. */
  actions?: ReactNode;
  /** Messages the companion queued for the next turn; zero hides the badge. */
  pending?: number;
  pendingTitle?: string;
  pendingLabel?: string;
  onError: (message: string) => void;
};

/**
 * The composer: the AI Elements' PromptInput (textarea, attachments, submit)
 * with the two things this page adds — who is talking, and an image when the
 * model can see.
 */
export function Composer({
  vision,
  status,
  busy,
  canExport,
  onSend,
  onNewChat,
  onExport,
  actions,
  pending = 0,
  pendingTitle = "",
  pendingLabel = "",
  onError,
}: ComposerProps) {
  return (
    <PromptInput
      accept={vision ? "image/*" : undefined}
      maxFiles={1}
      maxFileSize={MAX_IMAGE_BYTES}
      onError={(err) => onError(err.message)}
      onSubmit={(message) => {
        const image = pendingImageFrom(message.files[0]);
        void onSend({ text: message.text, image });
      }}
    >
      <PromptInputBody>
        <PromptInputAttachments>{(file) => <PromptInputAttachment data={file} />}</PromptInputAttachments>
        <PromptInputTextarea placeholder="Say something…" />
      </PromptInputBody>
      <PromptInputFooter>
        <PromptInputTools>
          {vision ? <AttachButton /> : null}
        </PromptInputTools>
        {/* The two actions a conversation has, beside the one that sends it: tiny,
            icon-only, and the same size as the submit button they sit next to. */}
        <div className="flex items-center gap-1">
          {pending > 0 ? (
            <span
              className="inline-flex h-8 items-center gap-1 rounded-full bg-primary/10 px-2 text-xs text-primary"
              title={pendingTitle}
              aria-label={pendingLabel || pendingTitle}
            >
              <Sparkles className="size-3" />
              {pending}
            </span>
          ) : null}
          <PromptInputButton
            type="button"
            onClick={onNewChat}
            disabled={busy}
            title="Start a new conversation"
            aria-label="New conversation"
          >
            <SquarePen className="size-4" />
          </PromptInputButton>
          <PromptInputButton
            type="button"
            onClick={onExport}
            disabled={!canExport}
            title="Download this conversation as Markdown"
            aria-label="Export conversation"
          >
            <Download className="size-4" />
          </PromptInputButton>
          {actions}
          <PromptInputSubmit status={composerStatus(status)} disabled={busy} />
        </div>
      </PromptInputFooter>
    </PromptInput>
  );
}
