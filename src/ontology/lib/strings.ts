import type { Strings } from "@/lib/i18n";

export interface OntologyText {
  title: string;
  description: string;
  placeholderTitle: string;
  placeholderBody: string;
}

export const ONTOLOGY_PAGE_TEXT: Strings<OntologyText> = {
  en: {
    title: "Ontology",
    description:
      "The kinds of things the companion recognizes, their saved versions, and the instances the brain actually holds.",
    placeholderTitle: "Reading the ontology…",
    placeholderBody:
      "The model, its versions and the instance browser are being assembled from the host's existing ontology and graph reads.",
  },
  zh: {
    title: "本体",
    description: "同伴认识的事物种类、它们的已保存版本，以及大脑实际持有的实例。",
    placeholderTitle: "正在读本体…",
    placeholderBody: "模型、版本和实例浏览器正在从宿主现有的本体与图谱读取中构建。",
  },
};
