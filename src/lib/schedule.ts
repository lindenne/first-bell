export type ScheduleDayOfWeek = 1 | 2 | 3 | 4 | 5 | 6;

export const SCHEDULE_DAYS: ScheduleDayOfWeek[] = [1, 2, 3, 4, 5, 6];

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseTimeToMinutes(timeValue: string): number | null {
  const match = TIME_PATTERN.exec(timeValue.trim());
  if (!match) {
    return null;
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  return hours * 60 + minutes;
}

export function isValidTimeRange(startTime: string, endTime: string): boolean {
  const startMinutes = parseTimeToMinutes(startTime);
  const endMinutes = parseTimeToMinutes(endTime);

  if (startMinutes === null || endMinutes === null) {
    return false;
  }

  return endMinutes > startMinutes;
}

export function doTimeRangesOverlap(
  firstStart: string,
  firstEnd: string,
  secondStart: string,
  secondEnd: string,
): boolean {
  const firstStartMinutes = parseTimeToMinutes(firstStart);
  const firstEndMinutes = parseTimeToMinutes(firstEnd);
  const secondStartMinutes = parseTimeToMinutes(secondStart);
  const secondEndMinutes = parseTimeToMinutes(secondEnd);

  if (
    firstStartMinutes === null ||
    firstEndMinutes === null ||
    secondStartMinutes === null ||
    secondEndMinutes === null
  ) {
    return false;
  }

  // Adjacent slots where one ends exactly when the next begins do not overlap.
  return (
    firstStartMinutes < secondEndMinutes && secondStartMinutes < firstEndMinutes
  );
}
