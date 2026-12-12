// The one place the confidentiality scale is named.
//
// The numbers are eidos's wire values, and they are never re-numbered here:
// -1 means unset, 0 public, 0.25 friends, 0.5 close, 0.75 private, 1 intimate.
// A page may draw a level as a word, a badge or a select option, but the mapping
// and the words come from this module, so the whole frontend says the same thing
// about the same memory. The review queue (settings) is the first page to show
// a level; the class lives in the shared layer so the cortex view or a future
// memory surface can use the same vocabulary instead of inventing a second one.
//
// The review queue's own operation (`confidentiality.classify`) accepts only the
// five classified values. `-1` is the host's "unset" marker: it means the memory
// still awaits classification and is never offered as a choice in the form.

import type { Lang, Strings } from "@/lib/i18n";

export type ConfidentialityKey = "unset" | "public" | "friends" | "close" | "private" | "intimate";

export interface ConfidentialityLevel {
  /** The value on the wire. */
  value: number;
  /** The key its label is kept under in CONFIDENTIALITY_TEXT. */
  key: ConfidentialityKey;
}

/** The value a memory carries when it has not been classified. */
export const CONFIDENTIALITY_UNSET: ConfidentialityLevel = { value: -1, key: "unset" };

/** The five levels a memory can be classified as, lowest first. */
export const CLASSIFICATION_LEVELS: readonly ConfidentialityLevel[] = [
  { value: 0, key: "public" },
  { value: 0.25, key: "friends" },
  { value: 0.5, key: "close" },
  { value: 0.75, key: "private" },
  { value: 1, key: "intimate" },
];

/** The whole scale, unset last, for a legend that explains what the numbers mean. */
export const CONFIDENTIALITY_LEVELS: readonly ConfidentialityLevel[] = [
  ...CLASSIFICATION_LEVELS,
  CONFIDENTIALITY_UNSET,
];

/**
 * The level a stored value names. -1, a missing value and anything that is not
 * one of the five classified numbers all read as unset: the page never has to
 * guess what an unknown number is.
 */
export function confidentialityLevel(value: number | undefined): ConfidentialityLevel {
  if (value === undefined || !Number.isFinite(value)) return CONFIDENTIALITY_UNSET;
  return CLASSIFICATION_LEVELS.find((level) => level.value === value) ?? CONFIDENTIALITY_UNSET;
}

/** Whether a stored value names a classification. Public (0) counts; unset does not. */
export function confidentialitySet(value: number | undefined): boolean {
  return confidentialityLevel(value).key !== "unset";
}

/** The name of every level, in both languages. */
export const CONFIDENTIALITY_TEXT: Strings<Record<ConfidentialityKey, string>> = {
  en: {
    unset: "Not classified",
    public: "Public",
    friends: "Friends",
    close: "Close",
    private: "Private",
    intimate: "Intimate",
  },
  zh: {
    unset: "未分类",
    public: "公开",
    friends: "好友",
    close: "亲近",
    private: "私密",
    intimate: "亲密",
  },
};

/** A stored value's name in the app's language. */
export function confidentialityName(lang: Lang, value: number | undefined): string {
  return CONFIDENTIALITY_TEXT[lang][confidentialityLevel(value).key];
}

/** The number as the UI writes it: 0, 0.25, 0.5, 0.75, 1, or -1 for unset. */
export function confidentialityNumber(value: number | undefined): string {
  const level = confidentialityLevel(value);
  return level.key === "unset" ? "-1" : String(level.value);
}
