import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { getPreferredLocale } from "@/lib/i18n/preferred-locale";
import { getLandingMetadata } from "@/lib/seo/landing-metadata";
import { getSiteUrl } from "@/lib/seo/site-url";
import { getLandingStructuredData } from "@/lib/seo/structured-data";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("search visibility", () => {
  it("keeps a school copy out of search results", () => {
    vi.stubEnv("SITE_URL", "");

    expect(getLandingMetadata("id").robots).toMatchObject({ index: false });
    expect(getLandingMetadata("id").alternates).toBeUndefined();
    expect(getLandingStructuredData("id")).toBeNull();
    expect(sitemap()).toEqual([]);
    expect(robots().sitemap).toBeUndefined();
  });

  it("links both languages on the public site", () => {
    vi.stubEnv("SITE_URL", "https://bell.example/");

    const languages = {
      id: "https://bell.example/id",
      en: "https://bell.example/en",
      "x-default": "https://bell.example/en",
    };

    expect(getLandingMetadata("id").robots).toMatchObject({ index: true });
    expect(getLandingMetadata("id").alternates).toEqual({
      canonical: "https://bell.example/id",
      languages,
    });
    expect(sitemap()).toEqual([
      { url: languages.id, alternates: { languages } },
      { url: languages.en, alternates: { languages } },
    ]);
  });

  it("rejects an address without a protocol", () => {
    vi.stubEnv("SITE_URL", "bell.example");

    expect(() => getSiteUrl()).toThrow("SITE_URL");
  });
});

describe("getPreferredLocale", () => {
  it.each([
    [null, "en"],
    ["id-ID,id;q=0.9,en;q=0.8", "id"],
    ["en;q=0.5, id;q=0.9", "id"],
    ["fr-FR,fr;q=0.9", "en"],
    ["id;q=0, en", "en"],
  ])("reads %s as %s", (header, expectedLocale) => {
    expect(getPreferredLocale(header)).toBe(expectedLocale);
  });
});
