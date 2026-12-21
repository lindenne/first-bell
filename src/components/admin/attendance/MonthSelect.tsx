"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { Select } from "@/components/foundations";
import type { AttendanceMonth } from "@/features/attendance/types";
import { formatMonthLabel } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";

export function MonthSelect({ month, availableMonths }: AttendanceMonth) {
  const router = useRouter();
  const pathname = usePathname();
  const { locale, dictionary } = useLocale();
  const [isPending, startTransition] = useTransition();

  return (
    <Select
      fullWidth={false}
      aria-label={dictionary.attendance.monthLabel}
      value={month}
      disabled={isPending}
      onChange={(event) => {
        const nextMonth = event.target.value;

        startTransition(() => router.push(`${pathname}?month=${nextMonth}`));
      }}
    >
      {availableMonths.map((monthKey) => (
        <option key={monthKey} value={monthKey}>
          {formatMonthLabel(monthKey, locale)}
        </option>
      ))}
    </Select>
  );
}
