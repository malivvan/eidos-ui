export type WelcomeProps = {
  name: string;
  model: string;
  version: string;
  vision: boolean;
  /** Fill the composer with a starting line; the reader still decides to send. */
  onExample: (text: string) => void;
};

/** The three ways in, when the page has nothing to read yet. */
const EXAMPLES = [
  "Tell me about your day.",
  "What do you remember about us?",
  "I have something on my mind.",
];

/**
 * What an empty conversation shows.
 *
 * The port's welcome: the companion's name large and centred, one line saying
 * what makes it different from a chat box, the two facts worth pinning down
 * (which model is answering, and that it remembers), the keys worth knowing,
 * and three lines to start from. An example fills the composer rather than
 * sending: the reader keeps the first word.
 */
export function Welcome({ name, model, version, vision, onExample }: WelcomeProps) {
  return (
    <div className="welcome">
      <h1 className="welcome__title">{name}</h1>
      <p className="welcome__tag">
        A companion that remembers. My identity persists between runs, and so do our conversations
        {vision ? ". This model sees images, so you can attach one." : "."}
      </p>
      <div className="welcome__meta">
        <span className="welcome__pill" title={model || "the configured model"}>
          <strong>Model</strong>
          <span>{model || "—"}</span>
        </span>
        <span className="welcome__pill" title={version ? `release ${version}` : "the companion's release"}>
          <strong>Memory</strong>
          <span>persistent</span>
        </span>
      </div>
      <div className="welcome__hints">
        <span>
          <kbd className="welcome__hint-key">Enter</kbd> send
        </span>
        <span>
          <kbd className="welcome__hint-key">Shift+Enter</kbd> new line
        </span>
        {vision ? (
          <span>
            <kbd className="welcome__hint-key">Image</kbd> attach
          </span>
        ) : null}
      </div>
      <div className="welcome__examples">
        {EXAMPLES.map((example) => (
          <button key={example} type="button" className="welcome__example" onClick={() => onExample(example)}>
            {example}
          </button>
        ))}
      </div>
    </div>
  );
}
