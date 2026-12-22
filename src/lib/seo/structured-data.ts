import { getDictionary } from "@/lib/i18n/dictionaries";
import { getLandingPath, LOCALES, type Locale } from "@/lib/i18n/types";
import { getSiteUrl } from "./site-url";

/** Describes the app to search engines, or returns null on a private copy. */
export function getLandingStructuredData(locale: Locale): string | null {
  const siteUrl = getSiteUrl();

  if (!siteUrl) {
    return null;
  }

  const { common, landing } = getDictionary(locale);
  const pageUrl = new URL(getLandingPath(locale), siteUrl).href;

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl.origin}/#website`,
        name: common.appName,
        url: siteUrl.href,
        inLanguage: LOCALES,
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${siteUrl.origin}/#app`,
        name: common.appName,
        description: landing.seo.description,
        url: pageUrl,
        applicationCategory: "EducationalApplication",
        operatingSystem: "Web",
        inLanguage: LOCALES,
      },
    ],
  };

  // Escape the opening bracket so no text can close the script tag early.
  return JSON.stringify(structuredData).replace(/</g, "\\u003c");
}
