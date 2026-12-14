// The console's operation client, shared by every page that runs an operation.
//
// The console is the one writer: settings, the people view and the graph's
// person panel all post to the same host endpoint (server/settings.APIPath) and
// all read the same schema. The path is relative to the page that asks:
// settings is mounted at /settings/ and calls api/manage; the framed pages are
// siblings and reach it as ../settings/api/manage, which stays inside a host's
// prefix too.

import { getJSON, postJSON } from "@/lib/client";

/** One input an operation takes. */
export interface ConsoleField {
  name: string;
  label: string;
  /** text | textarea | number | bool | select | strings | checklist */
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
  /** The group has a page-owned editor rather than one generic form per operation. */
  custom?: boolean;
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

export type ManageOptions = { signal?: AbortSignal };

/** The page an operation is run from: settings itself, or one of its siblings. */
export type ManageOrigin = "settings" | "memory" | "people" | "cortex";

/** The operation endpoint relative to the page that is asking. */
export function managePath(origin: ManageOrigin): string {
  return origin === "settings" ? "api/manage" : "../settings/api/manage";
}

/**
 * How one operation is run. It is a seam so a logic test can pin the operation
 * ids and argument names to a local fixture, with no network and no DOM
 * (Decision 15).
 */
export type OperationRunner = (
  id: string,
  args: Record<string, unknown>,
  o?: ManageOptions,
) => Promise<ConsoleResult>;

/** A runner bound to the page that asks, so every call uses that page's path. */
export function makeRunner(origin: ManageOrigin): OperationRunner {
  return (id, args, o = {}) => postJSON<ConsoleResult>(managePath(origin), { id, args }, o.signal);
}

/** The operation's result, or the host's refusal as an error. */
export function resultOf(answer: ConsoleResult): unknown {
  if (answer.error) throw new Error(answer.error);
  return answer.result;
}

export const consoleApi = {
  /** The operations the host offers. `available: false` is a read-only console. */
  operations: (o: ManageOptions = {}, origin: ManageOrigin = "settings") =>
    getJSON<ConsoleSchema>(managePath(origin), undefined, o.signal),

  /** Run one operation. A rejected input answers 4xx with its message. */
  run: (id: string, args: Record<string, unknown>, o: ManageOptions = {}) =>
    postJSON<ConsoleResult>(managePath("settings"), { id, args }, o.signal),
};
