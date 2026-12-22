"use client";

import Link from "next/link";
import { saveLocaleCookie } from "@/lib/i18n/locale-cookie";
import { getLandingPath, LOCALE_NAMES, type Locale } from "@/lib/i18n/types";

interface LocaleLinkProps {
  locale: Locale;
}

/** Real link to the landing page in the other language, so search engines can follow it. */
export function LocaleLink({ locale }: LocaleLinkProps) {
  const nextLocale = locale === "en" ? "id" : "en";

  return (
    <Link
      href={getLandingPath(nextLocale)}
      hrefLang={nextLocale}
      lang={nextLocale}
      prefetch={false}
      onClick={() => saveLocaleCookie(nextLocale)}
      className="whitespace-nowrap text-caption font-medium underline-offset-4 hover:underline"
    >
      {LOCALE_NAMES[nextLocale]}
    </Link>
  );
}
