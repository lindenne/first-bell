"use client";

import { useEffect } from "react";
import { hasSavedLocale, saveLocaleCookie } from "@/lib/i18n/locale-cookie";
import type { Locale } from "@/lib/i18n/types";

interface LandingLocaleMemoryProps {
  locale: Locale;
}

/** Carries the language of a first visit from search over to the login page. */
export function LandingLocaleMemory({ locale }: LandingLocaleMemoryProps) {
  useEffect(() => {
    if (!hasSavedLocale()) {
      saveLocaleCookie(locale);
    }
  }, [locale]);

  return null;
}
