"use client";

import { useLocale } from "@/lib/i18n/context";

export function LocaleToggle() {
  const { locale, dictionary, setLocale } = useLocale();

  const isEnglish = locale === "en";

  return (
    <div
      role="group"
      aria-label={dictionary.common.languageLabel}
      className="inline-flex items-center rounded-lg border border-border-default bg-subtle p-0.5 font-mono text-xs"
    >
      <button
        type="button"
        onClick={() => setLocale("en")}
        aria-pressed={isEnglish}
        className={`min-h-8 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
          isEnglish
            ? "bg-surface text-ink-primary"
            : "text-ink-secondary hover:text-ink-primary"
        }`}
      >
        EN
      </button>

      <button
        type="button"
        onClick={() => setLocale("id")}
        aria-pressed={!isEnglish}
        className={`min-h-8 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
          !isEnglish
            ? "bg-surface text-ink-primary"
            : "text-ink-secondary hover:text-ink-primary"
        }`}
      >
        ID
      </button>
    </div>
  );
}
