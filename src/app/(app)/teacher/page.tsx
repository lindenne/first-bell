import { Suspense } from "react";
import { RouteLoading } from "@/components/foundations";
import { TeacherHome } from "@/components/teacher/home/TeacherHome";
import { getVisibleSchoolAnnouncementsForUser } from "@/features/announcements/queries";
import { getTeacherWeeklySchedule } from "@/features/schedule/queries";
import { getTeacherClassCards } from "@/features/teacher/queries";
import { requireRole } from "@/lib/auth";

async function TeacherHomeContent() {
  const teacherUser = await requireRole("teacher");
  const [classes, announcements, scheduleSlots] = await Promise.all([
    getTeacherClassCards(teacherUser.id),
    getVisibleSchoolAnnouncementsForUser(teacherUser),
    getTeacherWeeklySchedule(teacherUser.id),
  ]);

  return (
    <TeacherHome
      teacherName={teacherUser.fullName}
      classes={classes}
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
