import { Suspense } from "react";
import {
  EmptyState,
  PageContainer,
  RouteLoading,
} from "@/components/foundations";
import { StudentClassView } from "@/components/student/StudentClassView";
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
    activeExams,
  ] = await Promise.all([
    getStudentClassOverview(studentUser.id),
    getVisibleSchoolAnnouncementsForUser(studentUser),
    getStudentWeeklySchedule(studentUser.id),
    getStudentPersonalAttendance(studentUser.id),
    getStudentActiveExamsForHome(studentUser.id),
  ]);

  if (!overview) {
    return (
      <PageContainer>
        <EmptyState
          title="No class enrollment found"
          description="Ask your school administrator to assign you to a class."
        />
      </PageContainer>
    );
  }

  return (
    <StudentClassView
      overview={overview}
      announcements={announcements}
      scheduleSlots={scheduleSlots}
      attendanceSummary={attendanceSummary}
      activeExams={activeExams}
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
