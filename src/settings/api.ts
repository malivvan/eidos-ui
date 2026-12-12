// The console's API: the schema it renders and the one call that runs an
// operation. Both are the settings server's own (server/settings), and both are
// asked for relative to the page's base — the console is mounted under a prefix
// (/settings/) and the page resolves every URL against it.

import { getJSON, postJSON } from "@/lib/client";
import {
  CLASSIFY_OPERATION,
  REVIEW_OPERATION,
  classifyArgs,
  reviewRows,
  type ClassifyPayload,
  type ReviewMemory,
} from "@settings/lib/classification";

/** One input an operation takes. */
export interface ConsoleField {
  name: string;
  label: string;
  /** text | textarea | number | bool | select | strings */
  type: string;
  required?: boolean;
  placeholder?: string;
  options?: string[];
  default?: string;
  help?: string;
  /**
   * A value the page must never echo: it renders as a password box, the stored
   * value is never sent back, and an empty box keeps it.
   */
  secret?: boolean;
}

/** One operation the host exposes. */
export interface ConsoleOperation {
  id: string;
  /** The tab the operation is listed under. */
  group: string;
  label: string;
  help?: string;
  fields?: ConsoleField[];
  /** A question asked before the operation runs, for one that cannot be undone. */
  confirm?: string;
}

/** The console's schema, or the reason there is none. */
export interface ConsoleSchema {
  available: boolean;
  reason?: string;
  operations: ConsoleOperation[];
}

/** One operation's answer. */
export interface ConsoleResult {
  ok?: boolean;
  result?: unknown;
  error?: string;
}

type Opts = { signal?: AbortSignal };

/** The console's own endpoint, relative to the mount (server/settings.APIPath). */
const PATH = "api/manage";

/**
 * How one operation is run. consoleApi.run is the only implementation the
 * console uses; the seam exists so the classification calls can be pinned to a
 * local fixture in a logic test, with no network and no DOM (Decision 15).
 */
export type OperationRunner = (
  id: string,
  args: Record<string, unknown>,
  o?: Opts,
) => Promise<ConsoleResult>;

export const consoleApi = {
  /** The operations the host offers. `available: false` is a read-only console. */
  operations: (o: Opts = {}) => getJSON<ConsoleSchema>(PATH, undefined, o.signal),

  /** Run one operation. A rejected input answers 4xx with its message. */
  run: (id: string, args: Record<string, unknown>, o: Opts = {}) =>
    postJSON<ConsoleResult>(PATH, { id, args }, o.signal),
};

/**
 * The classification review queue: `confidentiality.review` through the same
 * operation runner and endpoint every Settings form uses. A result that is not
 * a list is an error, not an empty queue.
 */
export async function reviewQueue(
  o: Opts = {},
  run: OperationRunner = consoleApi.run,
): Promise<ReviewMemory[]> {
  const answer = await run(REVIEW_OPERATION, {}, o);
  return reviewRows(answer.result);
}

/**
 * Classify one memory with `confidentiality.classify`. The argument names are
 * the wire contract (`id`, `confidentiality`, `subject_refs`,
 * `explicit_consent_required`) and are never renamed in the UI layer.
 */
export async function classify(
  payload: ClassifyPayload,
  o: Opts = {},
  run: OperationRunner = consoleApi.run,
): Promise<unknown> {
  const answer = await run(CLASSIFY_OPERATION, classifyArgs(payload), o);
  return answer.result;
}
