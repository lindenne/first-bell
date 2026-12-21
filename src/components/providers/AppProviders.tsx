"use client";

import type { ReactNode } from "react";
import type { SchoolProfileData } from "@/features/school/types";
import { LocaleProvider } from "@/lib/i18n/context";
import type { Locale } from "@/lib/i18n/types";
import { SchoolProfileProvider } from "@/lib/school/context";
import { ThemeProvider } from "@/lib/theme/context";
import type { ThemeMode } from "@/lib/theme/types";

interface AppProvidersProps {
  initialTheme: ThemeMode;
  initialLocale: Locale;
  initialSchoolProfile: SchoolProfileData;
  children: ReactNode;
}

export function AppProviders({
  initialTheme,
  initialLocale,
  initialSchoolProfile,
  children,
}: AppProvidersProps) {
  return (
    <ThemeProvider initialTheme={initialTheme}>
      <LocaleProvider initialLocale={initialLocale}>
        <SchoolProfileProvider initialProfile={initialSchoolProfile}>
          {children}
        </SchoolProfileProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}
