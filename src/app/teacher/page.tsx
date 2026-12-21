import { Suspense } from "react";
import { EmptyState, RouteLoading } from "@/components/foundations";
import { TeacherDeskView } from "@/components/teacher/TeacherDeskView";
import { getVisibleSchoolAnnouncementsForUser } from "@/features/announcements/queries";
import { getTeacherWeeklySchedule } from "@/features/schedule/queries";
import { getTeacherDeskOverview } from "@/features/teacher/queries";
import { requireRole } from "@/lib/auth";

async function TeacherHomeContent() {
  const teacherUser = await requireRole("teacher");
  const [overview, announcements, scheduleSlots] = await Promise.all([
    getTeacherDeskOverview(teacherUser.id),
    getVisibleSchoolAnnouncementsForUser(teacherUser),
    getTeacherWeeklySchedule(teacherUser.id),
  ]);

  if (!overview) {
    return (
      <EmptyState
        title="Teacher profile unavailable"
        description="Contact your school administrator for assistance."
      />
    );
  }

  return (
    <TeacherDeskView
      overview={overview}
      announcements={announcements}
      scheduleSlots={scheduleSlots}
    />
  );
}

export default function TeacherHomePage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <TeacherHomeContent />
    </Suspense>
  );
}
