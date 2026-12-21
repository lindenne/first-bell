"use client";

import { HomeAnnouncements } from "@/components/home/HomeAnnouncements";
import { Copy, Headline } from "@/components/foundations";
import type { AdminHomeData } from "@/features/admin/types";
import type { SchoolAnnouncementItem } from "@/features/announcements/types";
import { getTeachingDay } from "@/features/schedule/teaching-day";
import { formatFullDate } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { useClientClock } from "@/lib/use-client-clock";
import { AttendancePanel } from "./AttendancePanel";
import { MissingAttendance } from "./MissingAttendance";
import { SchoolTotals } from "./SchoolTotals";
import { SetupChecks } from "./SetupChecks";
import { SetupGuide } from "./SetupGuide";

interface AdminHomeProps {
  home: AdminHomeData;
  announcements: SchoolAnnouncementItem[];
}

export function AdminHome({ home, announcements }: AdminHomeProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.admin.home;
  const now = useClientClock();
  const endedSlotIds = now
    ? getTeachingDay(home.todayLessons, now).endedSlotIds
    : [];
  const missingLessons = home.todayLessons.filter(
    (lesson) => endedSlotIds.includes(lesson.id) && !lesson.hasAttendance,
  );

  const isBeingSetUp = home.guideSteps.some((step) => !step.isDone);

  return (
    <div className="space-y-12 lg:space-y-16">
      <header className="space-y-2">
        <Headline as="h1">
          {now ? formatFullDate(now, locale) : "\u00a0"}
        </Headline>

        <Copy>{home.academicYearName ?? copy.noYear}</Copy>
      </header>

      {isBeingSetUp ? (
        <SetupGuide steps={home.guideSteps} />
      ) : (
        <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <AttendancePanel lessons={home.todayLessons} />

          <MissingAttendance lessons={missingLessons} isReady={now !== null} />
        </div>
      )}

      <div className="grid grid-cols-1 gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        {isBeingSetUp ? null : <SetupChecks checks={home.checks} />}

        <HomeAnnouncements announcements={announcements} />
      </div>

      <SchoolTotals totals={home.totals} />
    </div>
  );
}
