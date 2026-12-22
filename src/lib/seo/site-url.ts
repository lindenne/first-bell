/**
 * Public address of the marketing site, or null when this copy of the app is not it.
 * Every school runs the same code, so only one copy may appear in search results.
 */
export function getSiteUrl(): URL | null {
  const configuredUrl = process.env.SITE_URL?.trim();

  if (!configuredUrl) {
    return null;
  }

  const isWebAddress = /^https?:\/\//.test(configuredUrl);

  if (!isWebAddress || !URL.canParse(configuredUrl)) {
    throw new Error(
      `SITE_URL must be a full address such as https://example.com, got "${configuredUrl}".`,
    );
  }

  return new URL(new URL(configuredUrl).origin);
}
