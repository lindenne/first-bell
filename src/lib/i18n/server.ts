import { cookies } from "next/headers";
import { getDictionary } from "./dictionaries";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  type Dictionary,
  type Locale,
} from "./types";

export async function getServerLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const savedLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;

  if (savedLocale === "id" || savedLocale === "en") {
    return savedLocale;
  }

  return DEFAULT_LOCALE;
}

export async function getServerI18n(): Promise<{
  locale: Locale;
  dictionary: Dictionary;
}> {
  const locale = await getServerLocale();

  return {
    locale,
    dictionary: getDictionary(locale),
  };
}
