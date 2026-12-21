import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RouteLoading } from "@/components/foundations";
import { TeacherClassView } from "@/components/teacher/TeacherClassView";
import { getTeacherClassAttendance } from "@/features/attendance/queries";
import { getTeacherExamsForClass } from "@/features/exams/queries";
import { getTeacherClassDetail } from "@/features/teacher/queries";
import { requireRole } from "@/lib/auth";

async function TeacherClassContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const [{ id }, teacherUser] = await Promise.all([
    paramsPromise,
    requireRole("teacher"),
  ]);
  const [detail, attendance, classExams] = await Promise.all([
    getTeacherClassDetail(teacherUser.id, id),
    getTeacherClassAttendance(teacherUser.id, id),
    getTeacherExamsForClass(teacherUser.id, id),
  ]);

  if (!detail || !attendance) {
    notFound();
  }

  return (
    <TeacherClassView
      detail={detail}
      initialAttendance={attendance}
      exams={classExams}
    />
  );
}

export default function TeacherClassPage(
  props: PageProps<"/teacher/classes/[id]">,
) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <TeacherClassContent paramsPromise={props.params} />
    </Suspense>
  );
}
