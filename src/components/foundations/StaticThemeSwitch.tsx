"use client";

import { applyTheme } from "@/lib/theme/theme-choice";

interface StaticThemeSwitchProps {
  darkLabel: string;
  lightLabel: string;
}

/** Theme control for prebuilt pages, where the server cannot know the saved theme. */
export function StaticThemeSwitch({
  darkLabel,
  lightLabel,
}: StaticThemeSwitchProps) {
  function handleClick() {
    const isDark = document.documentElement.dataset.theme === "dark";
    applyTheme(isDark ? "light" : "dark");
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="cursor-pointer whitespace-nowrap text-caption font-medium underline-offset-4 hover:underline"
    >
      {/* CSS picks the label so the right one shows before scripts load. */}
      <span className="[[data-theme=dark]_&]:hidden">{darkLabel}</span>

      <span className="hidden [[data-theme=dark]_&]:inline">{lightLabel}</span>
    </button>
  );
}
