import { LandingClasswork } from "./LandingClasswork";
import { LandingClosing } from "./LandingClosing";
import { LandingExams } from "./LandingExams";
import { LandingHero } from "./LandingHero";
import { LandingReel } from "./LandingReel";
import { LandingReports } from "./LandingReports";
import { LandingRoles } from "./LandingRoles";
import { LandingTopBar } from "./LandingTopBar";
import type { LandingPageProps } from "./types";

export function LandingPage({ copy, appName, locale }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <LandingTopBar copy={copy} appName={appName} />

      <main>
        <LandingHero copy={copy} />

        <LandingReel copy={copy} locale={locale} />

        <LandingRoles copy={copy} />

        <LandingClasswork copy={copy} />

        <LandingExams copy={copy} />

        <LandingReports copy={copy} />
      </main>

      <LandingClosing copy={copy} appName={appName} />
    </div>
  );
}
