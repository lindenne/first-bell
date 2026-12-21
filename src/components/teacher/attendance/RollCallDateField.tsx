"use client";

import { useState } from "react";
import { Input } from "@/components/foundations";
import { isRollCallDate } from "@/features/attendance/roll-call";

interface RollCallDateFieldProps {
  label: string;
  value: string;
  todayDate: string;
  disabled: boolean;
  onChange: (nextDate: string) => void;
}

export function RollCallDateField({
  label,
  value,
  todayDate,
  disabled,
  onChange,
}: RollCallDateFieldProps) {
  const [typedDate, setTypedDate] = useState<string | null>(null);

  function handleChange(nextDate: string) {
    setTypedDate(nextDate);

    if (isRollCallDate(nextDate, todayDate)) {
      onChange(nextDate);
    }
  }

  return (
    <Input
      type="date"
      aria-label={label}
      value={typedDate ?? value}
      max={todayDate}
      disabled={disabled}
      onChange={(event) => handleChange(event.target.value)}
      onBlur={() => setTypedDate(null)}
      className="sm:w-44"
    />
  );
}
