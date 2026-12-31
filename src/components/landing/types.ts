import type { ReactNode } from "react";
import type { Dictionary, Locale } from "@/lib/i18n/types";

type LandingCopy = Dictionary["landing"];

export interface LandingSectionProps {
  copy: LandingCopy;
}

export interface LandingFrameProps extends LandingSectionProps {
  /** Arrives ready made, because the client top bar cannot read the profile itself. */
  brand: ReactNode;
  themeSwitch: ReactNode;
  locale: Locale;
}

export interface LandingBrandProps {
  locale: Locale;
  /** Adds the NPSN and address under the name. */
  hasDetails?: boolean;
}

export interface LandingPageProps {
  locale: Locale;
}
