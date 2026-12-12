// The words the people view and the graph's person panel share for the wire's
// own vocabulary: who stands behind an edge, what kind of edge it is, and what
// kind of node a person is. One table means a chip says the same thing on both
// pages.

import type { Strings } from "@/lib/i18n";
import type { Authority, InterpersonalKind } from "@/lib/people";

export interface AuthorityText {
  labels: Record<Authority, string>;
  descriptions: Record<Authority, string>;
  /** The lock: partner, family and trust above the auto-accept ceiling. */
  gated: string;
  gatedDescription: string;
}

export const AUTHORITY_TEXT: Strings<AuthorityText> = {
  en: {
    labels: {
      operator: "Operator",
      companion: "Companion-inferred",
      pending: "Awaiting operator",
      none: "No edge",
    },
    descriptions: {
      operator: "Declared by the operator. The companion cannot overwrite it.",
      companion: "Proposed by the companion. Its origin stays visible.",
      pending: "Inferred by the companion and waiting for the operator's decision.",
      none: "No trust edge between people has been declared or inferred yet.",
    },
    gated: "Operator-gated",
    gatedDescription:
      "Partner, family and trust above 0.50 always wait for the operator; the companion cannot accept this edge on its own.",
  },
  zh: {
    labels: {
      operator: "操作者",
      companion: "同伴推断",
      pending: "等待操作者",
      none: "无关系",
    },
    descriptions: {
      operator: "由操作者声明，同伴不能覆盖。",
      companion: "由同伴提议，来源始终可见。",
      pending: "由同伴推断，正在等待操作者决定。",
      none: "人与人之间还没有声明或推断出的信任关系。",
    },
    gated: "需操作者",
    gatedDescription: "伴侣、家人以及高于 0.50 的信任始终等待操作者；同伴不能自行接受。",
  },
};

export const KIND_TEXT: Strings<Record<InterpersonalKind, string>> = {
  en: {
    partner: "Partner",
    family: "Family",
    friend: "Friend",
    colleague: "Colleague",
    acquaintance: "Acquaintance",
    other: "Other",
  },
  zh: {
    partner: "伴侣",
    family: "家人",
    friend: "朋友",
    colleague: "同事",
    acquaintance: "认识",
    other: "其他",
  },
};

const PERSON_TYPES = ["human", "agent", "entity", "person"] as const;
export type PersonType = (typeof PERSON_TYPES)[number];

const PERSON_TYPE_TEXT: Strings<Record<PersonType, string>> = {
  en: { human: "Person", agent: "Agent", entity: "Entity", person: "Person" },
  zh: { human: "人物", agent: "代理", entity: "实体", person: "人物" },
};

/** A node type as the page writes it; an unknown type keeps the host's word. */
export function personTypeName(lang: "en" | "zh", type: string): string {
  const key = type.trim().toLowerCase();
  return (PERSON_TYPE_TEXT[lang] as Record<string, string>)[key] ?? (type || "—");
}

/** A kind as the page writes it; an unknown kind keeps the host's word. */
export function kindName(lang: "en" | "zh", kind: string): string {
  return (KIND_TEXT[lang] as Record<string, string>)[kind] ?? kind;
}
