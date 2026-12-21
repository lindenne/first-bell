import { LandingClasswork } from "./LandingClasswork";
import { LandingClosing } from "./LandingClosing";
import { LandingExams } from "./LandingExams";
import { LandingHero } from "./LandingHero";
import { LandingReports } from "./LandingReports";
import { LandingRoles } from "./LandingRoles";
import { LandingTopBar } from "./LandingTopBar";
import type { LandingBrandedProps } from "./types";

export function LandingPage({ copy, appName }: LandingBrandedProps) {
  return (
    <div data-brand="navy" className="min-h-screen bg-canvas text-ink-primary">
      <LandingTopBar copy={copy} appName={appName} />

      <main>
        <LandingHero copy={copy} />

        <LandingRoles copy={copy} />

        <LandingClasswork copy={copy} />

        <LandingExams copy={copy} />

        <LandingReports copy={copy} />
      </main>

      <LandingClosing copy={copy} appName={appName} />
    </div>
  );
}
