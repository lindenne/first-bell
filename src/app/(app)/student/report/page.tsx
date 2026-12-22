import { Suspense } from "react";
import { RouteLoading } from "@/components/foundations";
import { StudentReport } from "@/components/student/report/StudentReport";
import { getTrustedTeacherOptions } from "@/features/reports/queries";
import { requireRole } from "@/lib/auth";

async function StudentReportContent() {
  const studentUser = await requireRole("student");
  const teacherOptions = await getTrustedTeacherOptions(studentUser.id);

  return <StudentReport teacherOptions={teacherOptions} />;
}

export default function StudentReportPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <StudentReportContent />
    </Suspense>
  );
}
