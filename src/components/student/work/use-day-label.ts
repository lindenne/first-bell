"use client";

import { formatShortDate, getDaysUntil } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";

/** Names a day the way people do when it is close: today, tomorrow, 27 Dec. */
export function useDayLabel(now: Date | null) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.student.home;

  return function getDayLabel(dateValue: Date | string): string {
    const daysUntil = now ? getDaysUntil(dateValue, now) : null;

    if (daysUntil === 0) {
      return copy.dueToday;
    }

    return daysUntil === 1
      ? copy.dueTomorrow
      : formatShortDate(dateValue, locale);
  };
}
