"use client";

import { Copy, Headline } from "@/components/foundations";
import type { StudentClassOverview } from "@/features/student/types";
import { formatFullDate, getDayPart } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface StudentGreetingProps {
  overview: StudentClassOverview;
  now: Date | null;
}

export function StudentGreeting({ overview, now }: StudentGreetingProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.student.home;
  const { greetings } = dictionary.teacher;
  const greeting = greetings[now ? getDayPart(now) : "morning"];
  const classLine = fillCopy(copy.classOnly, { className: overview.className });

  return (
    <header
      className={`transition-opacity duration-500 ${
        now ? "opacity-100" : "opacity-0"
      }`}
    >
      <Headline as="h1" className="pb-2">
        {greeting},{" "}
        <span className="block sm:inline">{overview.studentName}</span>
      </Headline>

      <Copy>
        {classLine}
        {now ? `. ${formatFullDate(now, locale)}` : ""}
      </Copy>
    </header>
  );
}
