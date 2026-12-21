import { enDictionary } from "./en";
import { idDictionary } from "./id";
import type { Dictionary, Locale } from "./types";

const dictionaries: Record<Locale, Dictionary> = {
  en: enDictionary,
  id: idDictionary,
};

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
