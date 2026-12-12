import { postJSON } from "@/lib/client";
import type { AskAnswer } from "@/lib/cortex-types";

/** The cortex view's ask surface, read from the memory mount as a sibling. */
export const memoryApi = {
  ask: (q: string, signal?: AbortSignal): Promise<AskAnswer> =>
    postJSON<AskAnswer>("../cortex/api/ask", { q }, signal),
};
