import { Suspense } from "react";
import { RouteLoading } from "@/components/foundations";
import { TeacherReportsView } from "@/components/teacher/TeacherReportsView";
import { getStaffReportList } from "@/features/reports/queries";
import { requireRole } from "@/lib/auth";

async function TeacherReportsContent() {
  const teacherUser = await requireRole("teacher");
  const reports = await getStaffReportList(teacherUser);

  return (
    <TeacherReportsView
      reports={reports}
      isCounselor={teacherUser.isCounselor}
    />
  );
}

export default function TeacherReportsPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <TeacherReportsContent />
    </Suspense>
  );
}
