import type { Dictionary } from "@/lib/i18n/types";

export type LandingCopy = Dictionary["landing"];

export interface LandingSectionProps {
  copy: LandingCopy;
}

export interface LandingBrandedProps extends LandingSectionProps {
  appName: string;
}
