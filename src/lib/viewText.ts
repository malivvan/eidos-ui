// The words every eidos page's frame uses, in both languages.
//
// The theme and language toggles, and the top bar that holds them, are the
// shared layer's (components/shell), so their copy is too: every framed page
// mounts the same pieces, and one table means no two pages can label the same
// button two ways. The chat draws no frame. A page keeps its own strings for
// everything else — the cortex view's SHELL_TEXT spreads this table in and adds
// its own.

import type { Lang, Strings } from "@/lib/i18n";

export interface ViewText {
  /** The points of the frame (lib/frame), named as the bar shows them. */
  memory: string;
  graph: string;
  people: string;
  ontology: string;
  tools: string;
  metrics: string;
  settings: string;

  /** The brand link's accessible name: it goes to the conversation at the site root. */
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
    memory: "Memory",
    graph: "Graph",
    people: "People",
    ontology: "Ontology",
    tools: "Tools",
    metrics: "Metrics",
    settings: "Settings",

    home: "EIDOS, chat",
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
    memory: "记忆",
    graph: "图谱",
    people: "人物",
    ontology: "本体",
    tools: "工具",
    metrics: "指标",
    settings: "设置",

    home: "EIDOS，对话",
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
