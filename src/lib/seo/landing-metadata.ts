import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getLandingPath, LOCALES, type Locale } from "@/lib/i18n/types";
import { BASE_METADATA, PRIVATE_ROBOTS } from "./base-metadata";
import { getSiteUrl } from "./site-url";

const OPEN_GRAPH_LOCALES: Record<Locale, string> = {
  en: "en_US",
  id: "id_ID",
};

/** Links every language version, with English for visitors who read neither. */
export function getLanguageAlternates(siteUrl: URL): Record<string, string> {
  const alternates: Record<string, string> = {};

  for (const locale of LOCALES) {
    alternates[locale] = new URL(getLandingPath(locale), siteUrl).href;
  }

  alternates["x-default"] = alternates.en;

  return alternates;
}

export function getLandingMetadata(locale: Locale): Metadata {
  const siteUrl = getSiteUrl();
  const { common, landing } = getDictionary(locale);
  const { title, description, shareTitle } = landing.seo;

  const metadata: Metadata = {
    ...BASE_METADATA,
    title,
    description,
    openGraph: {
      type: "website",
      siteName: common.appName,
      title: shareTitle,
      description,
      locale: OPEN_GRAPH_LOCALES[locale],
      alternateLocale: LOCALES.filter(
        (otherLocale) => otherLocale !== locale,
      ).map((otherLocale) => OPEN_GRAPH_LOCALES[otherLocale]),
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
    },
  };

  if (!siteUrl) {
    return { ...metadata, robots: PRIVATE_ROBOTS };
  }

  const pageUrl = new URL(getLandingPath(locale), siteUrl).href;

  return {
    ...metadata,
    metadataBase: siteUrl,
    openGraph: { ...metadata.openGraph, url: pageUrl },
    alternates: {
      canonical: pageUrl,
      languages: getLanguageAlternates(siteUrl),
    },
    robots: {
      index: true,
      follow: true,
      "max-image-preview": "large",
    },
  };
}
