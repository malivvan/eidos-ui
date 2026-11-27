import { describe, expect, it } from "vitest";

import { ensureDirectoryBase } from "@/lib/client";

describe("ensureDirectoryBase", () => {
  it("keeps a directory base", () => {
    expect(ensureDirectoryBase(new URL("http://host/settings/")).pathname).toBe("/settings/");
    expect(ensureDirectoryBase(new URL("http://host/")).pathname).toBe("/");
  });

  it("turns a mount without its trailing slash into a directory", () => {
    // The console's save used to fall out to /api/manage from a page reached at
    // /settings, where the chat page answered a 405.
    expect(ensureDirectoryBase(new URL("http://host/settings")).pathname).toBe("/settings/");
    expect(ensureDirectoryBase(new URL("http://host/prod/cortex")).pathname).toBe("/prod/cortex/");
  });
});
