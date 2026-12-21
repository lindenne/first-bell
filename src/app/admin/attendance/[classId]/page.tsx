import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminClassAttendanceView } from "@/components/admin/attendance/AdminClassAttendanceView";
import { RouteLoading } from "@/components/foundations";
import { getAdminClassAttendance } from "@/features/attendance/admin-queries";
import { requireRole } from "@/lib/auth";

async function ClassAttendanceContent({
  paramsPromise,
  searchParamsPromise,
}: {
  paramsPromise: Promise<{ classId: string }>;
  searchParamsPromise: Promise<{ month?: string | string[] }>;
}) {
  const [{ classId }, { month }] = await Promise.all([
    paramsPromise,
    searchParamsPromise,
    requireRole("admin"),
  ]);
  const attendance = await getAdminClassAttendance(
    classId,
    typeof month === "string" ? month : undefined,
  );

  if (!attendance) {
    notFound();
  }

  return <AdminClassAttendanceView attendance={attendance} />;
}

export default function ClassAttendancePage(
  props: PageProps<"/admin/attendance/[classId]">,
) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <ClassAttendanceContent
        paramsPromise={props.params}
        searchParamsPromise={props.searchParams}
      />
    </Suspense>
  );
}
