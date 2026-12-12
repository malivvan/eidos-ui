// The words every eidos page's frame uses, in both languages.
//
// The theme and language toggles, and the top bar that holds them, are the
// shared layer's (components/shell), so their copy is too: the cortex view, the
// settings console and the tools page each mount the same pieces, and one table
// means three pages cannot label the same button three ways. The chat draws no
// frame. A page keeps its own strings for everything else — the cortex view's
// SHELL_TEXT spreads this table in and adds its own.

import type { Lang, Strings } from "@/lib/i18n";

export interface ViewText {
  /** The points of the frame (lib/frame), named as the bar shows them. */
  chat: string;
  cortex: string;
  memory: string;
  people: string;
  ontology: string;
  settings: string;
  tools: string;

  /** The brand link's accessible name: it goes to the cortex view from either page. */
  home: string;
  /** The menu button and the menu it opens. */
  menu: string;
  navigation: string;

  theme: string;
  light: string;
  dark: string;
  auto: string;

  /** The language toggle's accessible name. */
  language: string;
  /** Each language's name in itself, so it can be found by someone who cannot read the other. */
  langName: Record<Lang, string>;
}

export const VIEW_TEXT: Strings<ViewText> = {
  en: {
    chat: "Chat",
    cortex: "Cortex",
    memory: "Memory",
    people: "People",
    ontology: "Ontology",
    settings: "Settings",
    tools: "Tools",

    home: "EIDOS, graph",
    menu: "Menu",
    navigation: "Navigation",

    theme: "Theme",
    light: "Light",
    dark: "Dark",
    auto: "Match system",

    language: "Language",
    langName: { en: "English", zh: "中文" },
  },
  zh: {
    chat: "对话",
    cortex: "图谱",
    memory: "记忆",
    people: "人物",
    ontology: "本体",
    settings: "设置",
    tools: "工具",

    home: "EIDOS，图谱",
    menu: "菜单",
    navigation: "导航",

    theme: "主题",
    light: "浅色",
    dark: "深色",
    auto: "跟随系统",

    language: "语言",
    langName: { en: "English", zh: "中文" },
  },
};
