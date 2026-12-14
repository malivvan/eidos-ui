export type WelcomeProps = {
  name: string;
};

/**
 * What an empty conversation shows: the companion's name and nothing else.
 * Conversation is the interface; there are no sample prompts, model labels or
 * decorations competing with the first message.
 */
export function Welcome({ name }: WelcomeProps) {
  return (
    <div className="welcome">
      <h1 className="welcome__title">{name}</h1>
    </div>
  );
}
