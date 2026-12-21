"use client";

import { Moon, Sun } from "lucide-react";
import { useLocale } from "@/lib/i18n/context";
import { useTheme } from "@/lib/theme/context";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const { dictionary } = useLocale();

  const isLight = theme === "light";

  return (
    <div
      role="group"
      aria-label="Theme"
      className="inline-flex items-center rounded-lg border border-border-default bg-subtle p-0.5"
    >
      <button
        type="button"
        onClick={() => setTheme("light")}
        aria-pressed={isLight}
        aria-label={dictionary.common.lightMode}
        className={`inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 py-1 font-heading text-xs font-medium transition-colors cursor-pointer sm:px-2.5 ${
          isLight
            ? "bg-surface text-ink-primary"
            : "text-ink-secondary hover:text-ink-primary"
        }`}
      >
        <Sun className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">{dictionary.common.lightMode}</span>
      </button>

      <button
        type="button"
        onClick={() => setTheme("dark")}
        aria-pressed={!isLight}
        aria-label={dictionary.common.darkMode}
        className={`inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 py-1 font-heading text-xs font-medium transition-colors cursor-pointer sm:px-2.5 ${
          !isLight
            ? "bg-surface text-ink-primary"
            : "text-ink-secondary hover:text-ink-primary"
        }`}
      >
        <Moon className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">{dictionary.common.darkMode}</span>
      </button>
    </div>
  );
}
