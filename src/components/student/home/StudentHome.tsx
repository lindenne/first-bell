"use client";

import { HomeAnnouncements } from "@/components/home/HomeAnnouncements";
import { LessonPanel } from "@/components/home/LessonPanel";
import { TodayLessons } from "@/components/home/TodayLessons";
import { PageContainer } from "@/components/foundations";
import type { SchoolAnnouncementItem } from "@/features/announcements/types";
import type { StudentPersonalAttendanceSummary } from "@/features/attendance/types";
import type { StudentExamListItem } from "@/features/exams/types";
import { getTeachingDay } from "@/features/schedule/teaching-day";
import type { ScheduleSlotItem } from "@/features/schedule/types";
import { getExamForNow } from "@/features/student/home-tasks";
import type { StudentClassOverview } from "@/features/student/types";
import { useClientClock } from "@/lib/use-client-clock";
import { ExamPanel } from "./ExamPanel";
import { StudentAttendance } from "./StudentAttendance";
import { StudentGreeting } from "./StudentGreeting";
import { SubjectList } from "./SubjectList";
import { ToDoList } from "./ToDoList";

interface StudentHomeProps {
  overview: StudentClassOverview;
  announcements: SchoolAnnouncementItem[];
  scheduleSlots: ScheduleSlotItem[];
  attendanceSummary: StudentPersonalAttendanceSummary;
  exams: StudentExamListItem[];
}

export function StudentHome({
  overview,
  announcements,
  scheduleSlots,
  attendanceSummary,
  exams,
}: StudentHomeProps) {
  const now = useClientClock();
  const schoolDay = now ? getTeachingDay(scheduleSlots, now) : null;
  const examForNow = now ? getExamForNow(exams, now) : null;

  return (
    <PageContainer className="space-y-10 lg:space-y-16">
      <StudentGreeting overview={overview} now={now} />

      <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        {examForNow ? (
          <ExamPanel exam={examForNow} />
        ) : (
          <LessonPanel
            audience="student"
            teachingDay={schoolDay}
            hasSchedule={scheduleSlots.length > 0}
          />
        )}

        <ToDoList
          tasks={overview.upcomingTasks}
          exams={exams.filter((exam) => exam !== examForNow)}
          now={now}
        />
      </div>

      <div className="grid grid-cols-1 gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="space-y-12">
          <TodayLessons
            audience="student"
            teachingDay={schoolDay}
            slots={scheduleSlots}
            now={now}
          />

          <SubjectList subjects={overview.subjects} />
        </div>

        <div className="space-y-12">
          <HomeAnnouncements announcements={announcements} />

          <StudentAttendance summary={attendanceSummary} />
        </div>
      </div>
    </PageContainer>
  );
}
