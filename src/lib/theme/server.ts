import { cookies } from "next/headers";
import { DEFAULT_THEME, THEME_COOKIE_NAME, type ThemeMode } from "./types";

export async function getServerTheme(): Promise<ThemeMode> {
  const cookieStore = await cookies();
  const savedTheme = cookieStore.get(THEME_COOKIE_NAME)?.value;

  if (savedTheme === "dark" || savedTheme === "light") {
    return savedTheme;
  }

  return DEFAULT_THEME;
}
