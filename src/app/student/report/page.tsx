import { Suspense } from "react";
import { RouteLoading } from "@/components/foundations";
import { StudentReportView } from "@/components/student/StudentReportView";
import { getTrustedTeacherOptions } from "@/features/reports/queries";
import { requireRole } from "@/lib/auth";

async function StudentReportContent() {
  const studentUser = await requireRole("student");
  const teacherOptions = await getTrustedTeacherOptions(studentUser.id);

  return <StudentReportView teacherOptions={teacherOptions} />;
}

export default function StudentReportPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <StudentReportContent />
    </Suspense>
  );
}
