// A local fixture for `confidentiality.review`'s result.
//
// It mirrors the JSON of eidos's `memory.Memory` (memory/memory.go): id,
// content, type, importance, tier, tags, timestamp, salienceScore,
// confidentiality, subjectRefs and explicitConsentRequired. The eidos source is
// neither imported nor read here — the Go host embeds only the release zip — so
// this fixture is the shape the tests pin, and the comment names the operation
// it stands for.
//
// `needs-classification` is the host's review marker; a row from the queue
// carries it and a bulk-defaulted row is intimate (1). The second row keeps the
// fields Go omits when they are empty (subjectRefs, explicitConsentRequired) and
// carries -1, the unset value the contract documents, so the UI's "not
// classified" path is exercised from the same operation result.
export const REVIEW_RESULT = [
  {
    id: "8f14e45f-ceea-467a-9c1e-3b4a2f0d7c11",
    content:
      "Vanessa is training for the Lisbon half marathon in March and has a " +
      "recurring knee injury she does not want the running club to know about.",
    type: "semantic",
    importance: 0.82,
    tier: "long",
    tags: ["needs-classification", "personal", "health"],
    timestamp: "2026-11-30T18:42:00Z",
    salienceScore: 0.44,
    confidentiality: 1,
    subjectRefs: ["profile-vanessa"],
    explicitConsentRequired: true,
  },
  {
    id: "c9f0a1d2-3b4c-4d5e-8f60-718293a4b5c6",
    content: "The team retires the staging cluster on the last Friday of the quarter.",
    type: "episodic",
    importance: 0.31,
    tier: "short",
    tags: ["needs-classification", "work"],
    timestamp: "2026-11-29T09:05:00Z",
    salienceScore: 0.18,
    confidentiality: -1,
  },
] as const;
