import { LOCALE_COOKIE_NAME, type Locale } from "./types";

export function saveLocaleCookie(locale: Locale): void {
  document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

export function hasSavedLocale(): boolean {
  return document.cookie
    .split("; ")
    .some((cookieItem) => cookieItem.startsWith(`${LOCALE_COOKIE_NAME}=`));
}
