import type { MetadataRoute } from "next";
import { getLandingPath, LOCALES } from "@/lib/i18n/types";
import { getLanguageAlternates } from "@/lib/seo/landing-metadata";
import { getSiteUrl } from "@/lib/seo/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();

  if (!siteUrl) {
    return [];
  }

  return LOCALES.map((locale) => ({
    url: new URL(getLandingPath(locale), siteUrl).href,
    alternates: { languages: getLanguageAlternates(siteUrl) },
  }));
}
