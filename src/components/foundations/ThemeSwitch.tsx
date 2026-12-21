"use client";

import { useLocale } from "@/lib/i18n/context";
import { useTheme } from "@/lib/theme/context";

/** Single text control that names the theme it switches to. */
export function ThemeSwitch() {
  const { theme, toggleTheme } = useTheme();
  const { dictionary } = useLocale();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="cursor-pointer font-heading text-caption font-medium underline-offset-4 hover:underline"
    >
      {theme === "light"
        ? dictionary.common.switchToDark
        : dictionary.common.switchToLight}
    </button>
  );
}
