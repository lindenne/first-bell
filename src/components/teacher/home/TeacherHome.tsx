"use client";

import { HomeAnnouncements } from "@/components/home/HomeAnnouncements";
import { LessonPanel } from "@/components/home/LessonPanel";
import { TodayLessons } from "@/components/home/TodayLessons";
import type { SchoolAnnouncementItem } from "@/features/announcements/types";
import { getTeachingDay } from "@/features/schedule/teaching-day";
import type { ScheduleSlotItem } from "@/features/schedule/types";
import type { TeacherDeskOverview } from "@/features/teacher/types";
import { useClientClock } from "@/lib/use-client-clock";
import { TeacherClassList } from "./TeacherClassList";
import { TeacherGreeting } from "./TeacherGreeting";

interface TeacherHomeProps {
  overview: TeacherDeskOverview;
  announcements: SchoolAnnouncementItem[];
  scheduleSlots: ScheduleSlotItem[];
}

export function TeacherHome({
  overview,
  announcements,
  scheduleSlots,
}: TeacherHomeProps) {
  const now = useClientClock();
  const teachingDay = now ? getTeachingDay(scheduleSlots, now) : null;

  return (
    <div className="space-y-12 lg:space-y-16">
      <TeacherGreeting overview={overview} now={now} />

      <div className="grid gap-x-12 gap-y-10 grid-cols-1 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <LessonPanel
          audience="teacher"
          teachingDay={teachingDay}
          hasSchedule={scheduleSlots.length > 0}
        />

        <TodayLessons
          audience="teacher"
          teachingDay={teachingDay}
          slots={scheduleSlots}
          now={now}
        />
      </div>

      <div className="grid gap-x-12 gap-y-12 grid-cols-1 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <TeacherClassList classes={overview.assignedClasses} />

        <HomeAnnouncements announcements={announcements} />
      </div>
    </div>
  );
}
