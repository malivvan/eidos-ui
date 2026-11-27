import { ConversationEmptyState } from "@/components/ai-elements/conversation";

export type WelcomeProps = {
  name: string;
  vision: boolean;
};

/**
 * What an empty conversation shows. It names the companion and says the two
 * things that make it different from a chat box: it remembers, and an image can
 * be attached when the model can see.
 */
export function Welcome({ name, vision }: WelcomeProps) {
  return (
    <ConversationEmptyState className="items-start text-left">
      <div className="max-w-prose space-y-3">
        <h2 className="text-2xl font-semibold tracking-tight">Hello.</h2>
        <p className="text-sm text-muted-foreground">
          I'm <span className="text-foreground">{name}</span> — a companion that remembers. Tell me
          something about your day, or ask me anything. My identity persists between runs, and so do
          our conversations when the session store is durable.
          {vision
            ? " This model sees images, so you can attach one with the image button."
            : ""}
        </p>
      </div>
    </ConversationEmptyState>
  );
}
