import type { Locale } from "./i18n/types";

export function formatShortDateTime(
  dateValue: Date | string | null,
  locale: Locale,
): string | null {
  if (!dateValue) {
    return null;
  }

  const parsedDate =
    typeof dateValue === "string" ? new Date(dateValue) : dateValue;
  const intlLocale = locale === "id" ? "id-ID" : "en-US";

  return new Intl.DateTimeFormat(intlLocale, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsedDate);
}

export function formatShortDate(
  dateValue: Date | string,
  locale: Locale,
): string {
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-GB", {
    day: "numeric",
    month: "short",
  }).format(new Date(dateValue));
}

/** 24 hour time, the way the timetable writes it. */
export function formatTime(dateValue: Date | string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(dateValue));
}

export function formatFullDate(dateValue: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(dateValue);
}

export type DayPart = "morning" | "lateMorning" | "midday" | "afternoon" | "evening";

export function getDayPart(dateValue: Date): DayPart {
  const hour = dateValue.getHours();

  if (hour < 11) {
    return "morning";
  }

  // Indonesian switches greeting at eleven and again at three. English waits for noon.
  if (hour < 12) {
    return "lateMorning";
  }

  if (hour < 15) {
    return "midday";
  }

  return hour < 18 ? "afternoon" : "evening";
}

export function formatIsoDateLabel(isoDate: string, locale: Locale): string {
  const parts = isoDate.split("-").map((segment) => Number.parseInt(segment, 10));
  if (parts.length !== 3 || parts.some((part) => Number.isNaN(part))) {
    return isoDate;
  }

  const utcDate = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  const intlLocale = locale === "id" ? "id-ID" : "en-US";

  return new Intl.DateTimeFormat(intlLocale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(utcDate);
}

export function formatMonthLabel(monthKey: string, locale: Locale): string {
  const parts = monthKey.split("-").map((segment) => Number.parseInt(segment, 10));
  if (parts.length !== 2 || parts.some((part) => Number.isNaN(part))) {
    return monthKey;
  }

  const utcDate = new Date(Date.UTC(parts[0], parts[1] - 1, 1));
  const intlLocale = locale === "id" ? "id-ID" : "en-US";

  return new Intl.DateTimeFormat(intlLocale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(utcDate);
}

/** Value for a date and time field, in the time zone of the person using it. */
export function formatDateTimeInput(dateValue: Date | string | null): string {
  if (!dateValue) {
    return "";
  }

  const parsedDate = new Date(dateValue);
  const localTime =
    parsedDate.getTime() - parsedDate.getTimezoneOffset() * 60_000;

  return new Date(localTime).toISOString().slice(0, 16);
}

/** Whole calendar days from now, so tonight is 0 and tomorrow morning is 1. */
export function getDaysUntil(dateValue: Date | string, now: Date): number {
  const target = new Date(dateValue);
  const targetDay = Date.UTC(
    target.getFullYear(),
    target.getMonth(),
    target.getDate(),
  );
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());

  return (targetDay - today) / 86_400_000;
}
