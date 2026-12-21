"use client";

import { Copy, Headline } from "@/components/foundations";
import type { TeacherDeskOverview } from "@/features/teacher/types";
import { formatFullDate, getDayPart } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { PublishDialog } from "../PublishDialog";

interface TeacherGreetingProps {
  overview: TeacherDeskOverview;
  now: Date | null;
}

export function TeacherGreeting({ overview, now }: TeacherGreetingProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.teacher;

  // A title such as "Mr." must not end up alone at the end of a line.
  const teacherName = overview.teacherName.replace(". ", ".\u00a0");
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
          {greeting}, {teacherName}
        </Headline>

        <Copy>{now ? formatFullDate(now, locale) : "\u00a0"}</Copy>
      </div>

      {overview.assignedClasses.length > 0 ? (
        <div className="flex flex-wrap gap-3">
          <PublishDialog kind="material" classes={overview.assignedClasses} />

          <PublishDialog kind="assignment" classes={overview.assignedClasses} />
        </div>
      ) : null}
    </header>
  );
}
