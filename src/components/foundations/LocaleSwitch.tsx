"use client";

import { useLocale } from "@/lib/i18n/context";

/** Single text control that names the language it switches to. */
export function LocaleSwitch() {
  const { locale, setLocale } = useLocale();

  const nextLocale = locale === "en" ? "id" : "en";
  const nextLocaleName = nextLocale === "id" ? "Bahasa Indonesia" : "English";

  return (
    <button
      type="button"
      lang={nextLocale}
      onClick={() => setLocale(nextLocale)}
      className="cursor-pointer font-heading text-caption font-medium underline-offset-4 hover:underline"
    >
      {nextLocaleName}
    </button>
  );
}
