// The console's API: the schema it renders and the one call that runs an
// operation. Both are the settings server's own (server/settings), and both are
// asked for relative to the page's base — the console is mounted under a prefix
// (/settings/) and the page resolves every URL against it.
//
// The client and the classification helpers live in the shared layer
// (lib/manage, lib/classification) because the people view and the graph's
// person panel call the same operations. This file stays as the console's own
// entry point for them.

import { getJSON, postJSON } from "@/lib/client";
import type { AskAnswer } from "@/lib/cortex-types";
import type { ModelsResponse } from "@settings/lib/models";

export { consoleApi } from "@/lib/manage";

/** The Models section's read: stored five-role setup, presets and model ids. */
export const modelsApi = {
  get: (signal?: AbortSignal): Promise<ModelsResponse> =>
    getJSON<ModelsResponse>("api/models", undefined, signal),
};

/**
 * The one read the Destructive Actions delete form needs and the console does
 * not otherwise call: the cortex ask surface. It is a sibling of this mount
 * (/settings/ → ../cortex/api/ask), so the URL stays inside a host's prefix.
 */
export const dangerApi = {
  ask: (q: string, signal?: AbortSignal): Promise<AskAnswer> =>
    postJSON<AskAnswer>("../cortex/api/ask", { q }, signal),
};
export type {
  ConsoleField,
  ConsoleOperation,
  ConsoleResult,
  ConsoleSchema,
  OperationRunner,
} from "@/lib/manage";

export {
  CLASSIFY_OPERATION,
  REVIEW_OPERATION,
  classify,
  classifyArgs,
  reviewQueue,
  reviewRows,
} from "@/lib/classification";
export type { ClassifyPayload, ReviewMemory } from "@/lib/classification";
