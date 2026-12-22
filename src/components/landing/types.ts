import type { Dictionary, Locale } from "@/lib/i18n/types";

type LandingCopy = Dictionary["landing"];

export interface LandingSectionProps {
  copy: LandingCopy;
}

export interface LandingBrandedProps extends LandingSectionProps {
  appName: string;
  locale: Locale;
}

export interface LandingPageProps {
  locale: Locale;
}
