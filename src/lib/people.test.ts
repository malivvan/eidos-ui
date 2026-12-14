import { describe, expect, it } from "vitest";

import {
  aggregateAuthority,
  asConsentRecords,
  asInterpersonalEdges,
  asSharingView,
  authorityOf,
  buildRoster,
  companionMaySelfAccept,
  consentsFor,
  filterRoster,
  formatTrust,
  isPersonNode,
  isProposedName,
  memoriesFor,
  mergeCandidates,
  mergePerson,
  operatorGated,
  peopleOperations,
  parseConsentContent,
  personNodes,
  profileIdOfNode,
  rosterKinds,
  sortRoster,
} from "./people";

const EDGE = {
  a: "ada",
  b: "leo",
  kind: "friend",
  trust: 0.4,
  explicit: false,
  inferred: true,
  pending: false,
  updatedAt: "2026-12-01T10:00:00Z",
};

const CONSENT_MEMORY = {
  id: "consent-1",
  content: "consent|ada|leo|health|granted",
  timestamp: "2026-11-30T18:42:00Z",
  subjectRefs: ["ada", "leo"],
  confidentiality: 0.75,
  explicitConsentRequired: true,
  tags: ["consent"],
};

describe("interpersonal wire parsing", () => {
  it("reads the host's rows and clamps trust to 0..1", () => {
    expect(asInterpersonalEdges([{ ...EDGE, trust: 4 }])).toEqual([{ ...EDGE, trust: 1 }]);
    expect(asInterpersonalEdges([{ ...EDGE, trust: -2 }])).toEqual([{ ...EDGE, trust: 0 }]);
    expect(asInterpersonalEdges(null)).toEqual([]);
  });

  it("skips a row that does not name two distinct people", () => {
    expect(asInterpersonalEdges([{ ...EDGE, b: "ada" }, { ...EDGE, b: "" }])).toEqual([]);
  });

  it("rejects a result that is not a list", () => {
    expect(() => asInterpersonalEdges({ edges: [] })).toThrow("no list of edges");
  });
});

describe("authority and the operator gate", () => {
  it("names the origin of an edge", () => {
    expect(authorityOf(null)).toBe("none");
    expect(authorityOf({ ...EDGE, explicit: true, inferred: false })).toBe("operator");
    expect(authorityOf({ ...EDGE, pending: true })).toBe("pending");
    expect(authorityOf(EDGE)).toBe("companion");
  });

  it("gates partner, family, and trust above the auto-accept ceiling", () => {
    expect(operatorGated({ kind: "partner", trust: 0.1 })).toBe(true);
    expect(operatorGated({ kind: "family", trust: 0.1 })).toBe(true);
    expect(operatorGated({ kind: "friend", trust: 0.5 })).toBe(false);
    expect(operatorGated({ kind: "friend", trust: 0.51 })).toBe(true);
  });

  it("lets only a low-stakes inferred edge self-accept", () => {
    expect(companionMaySelfAccept(EDGE)).toBe(true);
    expect(companionMaySelfAccept({ ...EDGE, trust: 0.9 })).toBe(false);
    expect(companionMaySelfAccept({ ...EDGE, kind: "partner" })).toBe(false);
    expect(companionMaySelfAccept({ ...EDGE, explicit: true })).toBe(false);
  });

  it("sums a person's edges to the strongest authority present", () => {
    expect(aggregateAuthority([])).toBe("none");
    expect(aggregateAuthority([EDGE])).toBe("companion");
    expect(aggregateAuthority([EDGE, { ...EDGE, pending: true }])).toBe("pending");
    expect(aggregateAuthority([EDGE, { ...EDGE, explicit: true }])).toBe("operator");
  });
});

describe("consent records", () => {
  it("reads the host's deterministic line", () => {
    expect(parseConsentContent("consent|ada|leo|health|granted")).toEqual({
      subject: "ada",
      listener: "leo",
      scope: "health",
      granted: true,
    });
    expect(parseConsentContent("consent|ada|leo|*|revoked")?.granted).toBe(false);
    expect(parseConsentContent("consent|ada|leo|health")).toBeNull();
    expect(parseConsentContent("memo|ada|leo|health|granted")).toBeNull();
    expect(parseConsentContent("consent||leo|health|granted")).toBeNull();
  });

  it("maps a consent memory and skips a malformed one", () => {
    const rows = asConsentRecords([CONSENT_MEMORY, { id: "x", content: "not a consent" }]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: "consent-1",
      subject: "ada",
      listener: "leo",
      scope: "health",
      granted: true,
      at: "2026-11-30T18:42:00Z",
      explicitConsentRequired: true,
      confidentiality: 0.75,
    });
  });

  it("finds the records that name one person, either way round", () => {
    const rows = asConsentRecords([CONSENT_MEMORY]);
    expect(consentsFor(rows, "ada")).toHaveLength(1);
    expect(consentsFor(rows, "leo")).toHaveLength(1);
    expect(consentsFor(rows, "mia")).toHaveLength(0);
    expect(consentsFor(rows, null)).toHaveLength(0);
  });
});

describe("the sharing policy", () => {
  it("reads the host's text boolean and distinguishes a missing knob", () => {
    expect(asSharingView({ values: { interpersonalAutoAccept: "true" } })).toMatchObject({
      available: true,
      autoAccept: true,
    });
    expect(asSharingView({ values: { interpersonalAutoAccept: "false" } })).toMatchObject({
      available: true,
      autoAccept: false,
    });
    expect(asSharingView({ values: {} })).toMatchObject({ available: false, autoAccept: null });
  });
});

describe("people from the graph", () => {
  it("recognises the profile's person types and not the companion", () => {
    expect(isPersonNode({ id: "person:ada", type: "human" })).toBe(true);
    expect(isPersonNode({ id: "entity:ada", type: "agent" })).toBe(true);
    expect(isPersonNode({ id: "thing:1", type: "place" })).toBe(false);
    expect(isPersonNode({ id: "identity", type: "companion" })).toBe(false);
  });

  it("reads the profile id from the node id the brain writes", () => {
    expect(profileIdOfNode("person:ada")).toBe("ada");
    expect(profileIdOfNode("person:rel-1745ffb0-f523-4b77-a805-b1c522735341")).toBe(
      "rel-1745ffb0-f523-4b77-a805-b1c522735341",
    );
    expect(profileIdOfNode("entity:ada")).toBeNull();
    expect(personNodes([
      { id: "person:ada", label: "Ada", type: "human" },
      { id: "city:1", label: "Lisbon", type: "city" },
    ]).map((node) => node.id)).toEqual(["person:ada"]);
  });
});

describe("the roster", () => {
  const nodes = [
    { id: "person:ada", label: "Ada", type: "human" },
    { id: "person:leo", label: "Leo", type: "human" },
    { id: "entity:acme", label: "Acme", type: "entity" },
  ];
  const edges = asInterpersonalEdges([
    { ...EDGE, a: "ada", b: "leo", kind: "friend", trust: 0.4, updatedAt: "2026-12-01T10:00:00Z" },
    {
      a: "leo",
      b: "mia",
      kind: "partner",
      trust: 0.9,
      explicit: true,
      inferred: false,
      pending: false,
      updatedAt: "2026-12-02T10:00:00Z",
    },
  ]);

  it("merges graph people and edge endpoints, attaching each edge to both ends", () => {
    const rows = buildRoster(nodes, edges, (id) => (id === "person:ada" ? 7 : 0));
    expect(rows.map((row) => row.key)).toEqual(["person:ada", "person:leo", "entity:acme", "profile:mia"]);
    const ada = rows.find((row) => row.key === "person:ada")!;
    const leo = rows.find((row) => row.key === "person:leo")!;
    const mia = rows.find((row) => row.key === "profile:mia")!;
    expect(ada).toMatchObject({
      name: "Ada",
      profileId: "ada",
      graphDegree: 7,
      kinds: ["friend"],
      maxTrust: 0.4,
      currentTrust: 0.4,
      authority: "companion",
      gated: false,
    });
    expect(leo).toMatchObject({
      kinds: ["partner", "friend"],
      maxTrust: 0.9,
      currentTrust: 0.9,
      authority: "operator",
      gated: true,
    });
    expect(mia).toMatchObject({
      nodeId: null,
      profileId: "mia",
      name: "mia",
      maxTrust: 0.9,
      authority: "operator",
    });
  });

  it("keeps a person with no edge and an edge with no node", () => {
    const rows = buildRoster(nodes, edges);
    expect(rows.find((row) => row.key === "entity:acme")?.authority).toBe("none");
    expect(rows.find((row) => row.key === "profile:mia")?.nodeId).toBeNull();
  });

  it("filters by text, authority and kind", () => {
    const rows = buildRoster(nodes, edges);
    expect(filterRoster(rows, { query: "ada" }).map((row) => row.key)).toEqual(["person:ada"]);
    expect(filterRoster(rows, { authority: "operator" }).map((row) => row.key)).toEqual(["person:leo", "profile:mia"]);
    expect(filterRoster(rows, { kind: "friend" }).map((row) => row.key)).toEqual(["person:ada", "person:leo"]);
    expect(rosterKinds(rows)).toEqual(["partner", "friend"]);
  });

  it("sorts by name, trust and edge count", () => {
    const rows = buildRoster(nodes, edges);
    expect(sortRoster(rows, "name").map((row) => row.name)).toEqual(["Acme", "Ada", "Leo", "mia"]);
    expect(sortRoster(rows, "trust", "desc").map((row) => row.name)).toEqual(["Leo", "mia", "Ada", "Acme"]);
    expect(sortRoster(rows, "edges", "desc").map((row) => row.name)).toEqual(["Leo", "Ada", "mia", "Acme"]);
  });

  it("writes trust and placeholder names plainly", () => {
    expect(formatTrust(null)).toBe("—");
    expect(formatTrust(0.5)).toBe("0.50");
    expect(isProposedName("anonymous-8f14")).toBe(true);
    expect(isProposedName("Ada")).toBe(false);
  });
});

describe("memories that mention one person", () => {
  const memory = (id: string, subjectRefs: string[]) => ({
    id,
    content: "",
    type: "",
    importance: 0,
    tier: "",
    tags: [],
    timestamp: "",
    salienceScore: 0,
    subjectRefs,
    explicitConsentRequired: false,
  });
  const memories = [
    memory("m1", ["ada", "leo"]),
    memory("m2", ["leo"]),
    memory("m3", []),
  ];
  it("matches subjectRefs against the profile id and the node id", () => {
    expect(memoriesFor(memories, "ada")).toHaveLength(1);
    expect(memoriesFor(memories, "leo")).toHaveLength(2);
    expect(memoriesFor(memories, "mia")).toHaveLength(0);
    expect(memoriesFor(memories, null)).toHaveLength(0);
  });
});

describe("the moved profile operations", () => {
  it("selects the four profile operations from a host schema", () => {
    const operations = [
      { id: "rel.meet", group: "relationships", label: "Meet someone" },
      { id: "rel.interpersonal.set", group: "relationships", label: "Declare a relationship" },
      { id: "consent.grant", group: "confidentiality", label: "Record consent" },
      { id: "rel.note", group: "relationships", label: "Add a note" },
      { id: "rel.forget", group: "relationships", label: "Forget someone" },
      { id: "rel.interact", group: "relationships", label: "Record an interaction" },
      { id: "memory.remember", group: "memory", label: "Remember" },
    ];
    expect(peopleOperations(operations).map((operation) => operation.id)).toEqual([
      "rel.meet",
      "rel.note",
      "rel.forget",
      "rel.interact",
    ]);
  });
});

describe("merging people", () => {
  it("offers only rows with a profile id, in name order", () => {
    const rows = buildRoster(
      [
        { id: "person:zeta", label: "Zeta", type: "human" },
        { id: "person:rel-1", label: "malivvan", type: "human" },
        { id: "entity:unbound", label: "Unbound", type: "entity" },
      ],
      [],
    );
    expect(mergeCandidates(rows).map((row) => row.profileId)).toEqual(["rel-1", "zeta"]);
  });

  it("calls rel.merge with the source and survivor profile ids", async () => {
    const calls: Array<{ id: string; args: Record<string, unknown> }> = [];
    const runner = async (id: string, args: Record<string, unknown>) => {
      calls.push({ id, args });
      return { ok: true, result: { from: "anonymous-1", into: "ada" } };
    };
    await expect(mergePerson(runner, "anonymous-1", "ada")).resolves.toEqual({
      from: "anonymous-1",
      into: "ada",
    });
    expect(calls).toEqual([{ id: "rel.merge", args: { from: "anonymous-1", into: "ada" } }]);
  });
});
