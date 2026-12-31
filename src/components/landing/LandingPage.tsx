import { StaticThemeSwitch } from "@/components/foundations";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getLandingStructuredData } from "@/lib/seo/structured-data";
import { LandingBrand } from "./LandingBrand";
import { LandingClasswork } from "./LandingClasswork";
import { LandingClosing } from "./LandingClosing";
import { LandingExams } from "./LandingExams";
import { LandingHero } from "./LandingHero";
import { LandingLocaleMemory } from "./LandingLocaleMemory";
import { LandingReel } from "./LandingReel";
import { LandingReports } from "./LandingReports";
import { LandingRoles } from "./LandingRoles";
import { LandingTopBar } from "./LandingTopBar";
import type { LandingPageProps } from "./types";

export function LandingPage({ locale }: LandingPageProps) {
  const { common, landing: copy } = getDictionary(locale);
  const structuredData = getLandingStructuredData(locale);
  const themeSwitch = (
    <StaticThemeSwitch
      darkLabel={common.switchToDark}
      lightLabel={common.switchToLight}
    />
  );

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      {structuredData ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: structuredData }}
        />
      ) : null}

      <LandingLocaleMemory locale={locale} />

      <LandingTopBar
        copy={copy}
        brand={<LandingBrand locale={locale} />}
        themeSwitch={themeSwitch}
        locale={locale}
      />

      <main>
        <LandingHero copy={copy} />

        <LandingReel copy={copy} locale={locale} />

        <LandingRoles copy={copy} />

        <LandingClasswork copy={copy} />

        <LandingExams copy={copy} />

        <LandingReports copy={copy} />
      </main>

      <LandingClosing
        copy={copy}
        brand={<LandingBrand locale={locale} hasDetails />}
        themeSwitch={themeSwitch}
        locale={locale}
      />
    </div>
  );
}
