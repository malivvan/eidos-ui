import type { Strings } from "@/lib/i18n";

export interface MemoryText {
  title: string;
  description: string;
  placeholderTitle: string;
  placeholderBody: string;
}

export const MEMORY_TEXT: Strings<MemoryText> = {
  en: {
    title: "Memory",
    description:
      "Browse the memories the host exposes, write new ones, search what the brain knows, and curate the memory systems.",
    placeholderTitle: "Reading the memory surfaces…",
    placeholderBody:
      "This page reads the host's existing memory and classification operations; a general memory listing is not exposed yet.",
  },
  zh: {
    title: "记忆",
    description: "浏览宿主暴露的记忆、写入新记忆、搜索大脑所知，并管理记忆系统。",
    placeholderTitle: "正在读取记忆界面…",
    placeholderBody: "此页面读取宿主现有的记忆与分类操作；宿主尚未提供完整的记忆列表。",
  },
};
