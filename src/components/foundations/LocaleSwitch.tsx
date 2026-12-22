"use client";

import { useLocale } from "@/lib/i18n/context";
import { LOCALE_NAMES } from "@/lib/i18n/types";

/** Single text control that names the language it switches to. */
export function LocaleSwitch() {
  const { locale, setLocale } = useLocale();

  const nextLocale = locale === "en" ? "id" : "en";

  return (
    <button
      type="button"
      lang={nextLocale}
      onClick={() => setLocale(nextLocale)}
      className="cursor-pointer text-caption font-medium underline-offset-4 hover:underline"
    >
      {LOCALE_NAMES[nextLocale]}
    </button>
  );
}
