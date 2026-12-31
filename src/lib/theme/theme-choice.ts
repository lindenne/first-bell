import { THEME_COOKIE_NAME, type ThemeMode } from "./types";

/** Shows a theme at once and remembers it for every page. */
export function applyTheme(theme: ThemeMode): void {
  document.documentElement.dataset.theme = theme;
  // Persist theme in a cookie so server rendered pages match on next load without a flash.
  document.cookie = `${THEME_COOKIE_NAME}=${theme}; path=/; max-age=31536000; samesite=lax`;
}
