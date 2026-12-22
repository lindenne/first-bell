import { DEFAULT_LOCALE, isLocale, type Locale } from "./types";

/** Picks the best supported language from an Accept-Language header. */
export function getPreferredLocale(acceptLanguage: string | null): Locale {
  const rankedLanguages = (acceptLanguage ?? "")
    .split(",")
    .map((languageItem) => {
      const [languageTag, ...parameters] = languageItem.trim().split(";");
      const quality = parameters
        .map((parameter) => parameter.trim())
        .find((parameter) => parameter.startsWith("q="));

      return {
        language: languageTag.toLowerCase().split("-")[0],
        weight: quality ? Number(quality.slice(2)) : 1,
      };
    })
    .filter(({ weight }) => weight > 0)
    .sort((first, second) => second.weight - first.weight);

  for (const { language } of rankedLanguages) {
    if (isLocale(language)) {
      return language;
    }
  }

  return DEFAULT_LOCALE;
}
