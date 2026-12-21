import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RouteLoading } from "@/components/foundations";
import { TeacherReportDetailView } from "@/components/teacher/TeacherReportDetailView";
import { getStaffReportDetail } from "@/features/reports/queries";
import { requireRole } from "@/lib/auth";

async function TeacherReportDetailContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const [{ id }, teacherUser] = await Promise.all([
    paramsPromise,
    requireRole("teacher"),
  ]);
  const detail = await getStaffReportDetail(teacherUser, id);

  if (!detail) {
    notFound();
  }

  return (
    <TeacherReportDetailView
      detail={detail}
      isCounselor={teacherUser.isCounselor}
    />
  );
}

export default function TeacherReportDetailPage(
  props: PageProps<"/teacher/reports/[id]">,
) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <TeacherReportDetailContent paramsPromise={props.params} />
    </Suspense>
  );
}
