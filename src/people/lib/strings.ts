import type { Strings } from "@/lib/i18n";

// The people view's copy. The wire words (kinds, origins, confidentiality
// levels) are named by the shared modules; this table is the page's own
// furniture, so the roster and a person's page say the same thing in both
// languages.

export interface PeopleText {
  title: string;
  description: string;
  loading: string;
  loadError: string;
  emptyTitle: string;
  emptyHint: string;
}

export const PEOPLE_TEXT: Strings<PeopleText> = {
  en: {
    title: "People",
    description:
      "Everyone the companion knows, the trust edges between them, and what they have consented to share.",
    loading: "Reading the people…",
    loadError: "The people view could not be read",
    emptyTitle: "No one tracked yet.",
    emptyHint:
      "People appear here when the companion meets them or proposes a relationship. Resolving the pending classification queue also gives memories someone to point at.",
  },
  zh: {
    title: "人物",
    description: "同伴认识的每一个人、人与人之间的信任关系，以及他们同意分享的内容。",
    loading: "正在读取人物…",
    loadError: "无法读取人物视图",
    emptyTitle: "还没有记录任何人。",
    emptyHint:
      "当同伴遇见某人或提议一段关系时，人物会出现在这里。处理待分类队列也会让记忆有明确的对象。",
  },
};
