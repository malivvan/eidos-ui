/**
 * The browser-side identity of a conversation: the thread the server keys the
 * session by, and the stable person id the companion knows the reader by.
 *
 * Both live in localStorage, with the same keys the hand-rolled page used, so a
 * browser keeps its thread and its relationship across the rewrite.
 */

export const THREAD_KEY = "eidos.threadId";
export const PERSON_KEY = "eidos.personId";

/** The forwarded props the server reads as "who is talking" (Decision 54). */
export type PersonProps = { userId: string };

export function uuid(): string {
  if (globalThis.crypto && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function read(key: string): string {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    /* private mode — no storage, no memory */
    return "";
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

/** The thread this browser is talking on, created once and kept. */
export function loadThreadId(): string {
  const existing = read(THREAD_KEY);
  if (existing) return existing;
  const id = uuid();
  write(THREAD_KEY, id);
  return id;
}

export function saveThreadId(id: string): void {
  write(THREAD_KEY, id);
}

/** A new conversation: a new thread id, with the old one left on the server. */
export function newThreadId(): string {
  const id = uuid();
  saveThreadId(id);
  return id;
}

/** The person id this browser is known by, created once and kept. */
export function loadPersonId(): string {
  const existing = read(PERSON_KEY);
  if (existing) return existing;
  const id = uuid();
  write(PERSON_KEY, id);
  return id;
}



/**
 * personProps is what the request carries as who is talking. The name is display
 * only; the id is the identity, so a person who introduces themselves is renamed
 * in place rather than becoming a second person.
 */
export function personProps(personId: string): PersonProps {
  return { userId: personId };
}
