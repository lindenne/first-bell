"use client";

import { Copy, Headline } from "@/components/foundations";
import type { TeacherClassCardItem } from "@/features/teacher/types";
import { formatFullDate, getDayPart } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { PublishDialog } from "../PublishDialog";

interface TeacherGreetingProps {
  teacherName: string;
  classes: TeacherClassCardItem[];
  now: Date | null;
}

export function TeacherGreeting({
  teacherName,
  classes,
  now,
}: TeacherGreetingProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.teacher;

  // A title such as "Mr." must not end up alone at the end of a line.
  const unbrokenName = teacherName.replace(". ", ".\u00a0");
  const greeting = now
    ? copy.greetings[getDayPart(now)]
    : copy.greetings.morning;

  return (
    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
      <div
        className={`space-y-2 transition-opacity duration-500 ${
          now ? "opacity-100" : "opacity-0"
        }`}
      >
        <Headline as="h1">
          {greeting}, {unbrokenName}
        </Headline>

        <Copy>{now ? formatFullDate(now, locale) : "\u00a0"}</Copy>
      </div>

      {classes.length > 0 ? (
        <div className="flex flex-wrap gap-3">
          <PublishDialog kind="material" classes={classes} />

          <PublishDialog kind="assignment" classes={classes} />
        </div>
      ) : null}
    </header>
  );
}
