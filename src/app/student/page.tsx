import { Suspense } from "react";
import { RouteLoading } from "@/components/foundations";
import { StudentHome } from "@/components/student/home/StudentHome";
import { StudentWithoutClass } from "@/components/student/home/StudentWithoutClass";
import { getVisibleSchoolAnnouncementsForUser } from "@/features/announcements/queries";
import { getStudentPersonalAttendance } from "@/features/attendance/queries";
import { getStudentActiveExamsForHome } from "@/features/exams/queries";
import { getStudentWeeklySchedule } from "@/features/schedule/queries";
import { getStudentClassOverview } from "@/features/student/queries";
import { requireRole } from "@/lib/auth";

async function StudentHomeContent() {
  const studentUser = await requireRole("student");
  const [
    overview,
    announcements,
    scheduleSlots,
    attendanceSummary,
    exams,
  ] = await Promise.all([
    getStudentClassOverview(studentUser.id),
    getVisibleSchoolAnnouncementsForUser(studentUser),
    getStudentWeeklySchedule(studentUser.id),
    getStudentPersonalAttendance(studentUser.id),
    getStudentActiveExamsForHome(studentUser.id),
  ]);

  if (!overview) {
    return <StudentWithoutClass />;
  }

  return (
    <StudentHome
      overview={overview}
      announcements={announcements}
      scheduleSlots={scheduleSlots}
      attendanceSummary={attendanceSummary}
      exams={exams}
    />
  );
}

export default function StudentHomePage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <StudentHomeContent />
    </Suspense>
  );
}
