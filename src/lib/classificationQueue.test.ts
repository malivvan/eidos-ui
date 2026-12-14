import { describe, expect, it } from "vitest";

import { classify, reviewQueue } from "./classification";
import type { OperationRunner } from "./manage";
import { REVIEW_RESULT } from "./classificationFixtures";

// The calls below go through an injected runner instead of the network. The
// runner is the same page-bound operation runner the Memory page uses; what is pinned here
// is the operation ids and the wire argument names, because those are the
// contract the eidos host answers (and this repository never reads its Go tree).

describe("reviewQueue", () => {
  it("runs confidentiality.review through the console's operation runner", async () => {
    const calls: Array<{ id: string; args: Record<string, unknown> }> = [];
    const run: OperationRunner = async (id, args) => {
      calls.push({ id, args });
      return { ok: true, result: REVIEW_RESULT };
    };

    const rows = await reviewQueue({}, run);

    expect(calls).toEqual([{ id: "confidentiality.review", args: {} }]);
    expect(rows.map((row) => row.id)).toEqual(REVIEW_RESULT.map((row) => row.id));
    expect(rows[0]?.confidentiality).toBe(1);
    expect(rows[1]?.confidentiality).toBe(-1);
  });

  it("passes its abort signal through to the runner", async () => {
    const controller = new AbortController();
    let seen: AbortSignal | undefined;
    const run: OperationRunner = async (_id, _args, options) => {
      seen = options?.signal;
      return { ok: true, result: [] };
    };

    await reviewQueue({ signal: controller.signal }, run);
    expect(seen).toBe(controller.signal);
  });

  it("surfaces a refused read verbatim", async () => {
    const run: OperationRunner = async () => {
      throw new Error("this console has no management surface");
    };
    await expect(reviewQueue({}, run)).rejects.toThrow("this console has no management surface");
  });
});

describe("classify", () => {
  it("runs confidentiality.classify with the contract's argument names", async () => {
    const calls: Array<{ id: string; args: Record<string, unknown> }> = [];
    const run: OperationRunner = async (id, args) => {
      calls.push({ id, args });
      return { ok: true, result: { id: "mem-1", confidentiality: 0.25 } };
    };

    const result = await classify(
      {
        id: "mem-1",
        confidentiality: 0.25,
        subjectRefs: ["profile-a", " profile-b "],
        explicitConsentRequired: true,
      },
      {},
      run,
    );

    expect(calls).toEqual([
      {
        id: "confidentiality.classify",
        args: {
          id: "mem-1",
          confidentiality: 0.25,
          subject_refs: ["profile-a", "profile-b"],
          explicit_consent_required: true,
        },
      },
    ]);
    expect(result).toEqual({ id: "mem-1", confidentiality: 0.25 });
  });

  it("surfaces the host's refusal verbatim", async () => {
    const run: OperationRunner = async () => {
      throw new Error('memory validation failed: id "missing" does not match a memory');
    };
    await expect(
      classify({ id: "missing", confidentiality: 0.5 }, {}, run),
    ).rejects.toThrow('memory validation failed: id "missing" does not match a memory');
  });
});
