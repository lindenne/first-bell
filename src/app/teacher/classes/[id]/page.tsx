import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RouteLoading } from "@/components/foundations";
import { TeacherClassView } from "@/components/teacher/TeacherClassView";
import { getTeacherClassAttendance } from "@/features/attendance/queries";
import { getTeacherExamsForClass } from "@/features/exams/queries";
import { getTeacherClassDetail } from "@/features/teacher/queries";
import { TEACHER_CLASS_TABS } from "@/features/teacher/types";
import { requireRole } from "@/lib/auth";

async function TeacherClassContent({
  paramsPromise,
  searchParamsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
  searchParamsPromise: Promise<{ tab?: string | string[] }>;
}) {
  const [{ id }, { tab }, teacherUser] = await Promise.all([
    paramsPromise,
    searchParamsPromise,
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

  const initialTab = TEACHER_CLASS_TABS.find((tabName) => tabName === tab);

  return (
    <TeacherClassView
      initialTab={initialTab}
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
      <TeacherClassContent
        paramsPromise={props.params}
        searchParamsPromise={props.searchParams}
      />
    </Suspense>
  );
}
