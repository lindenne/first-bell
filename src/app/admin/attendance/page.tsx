import { Suspense } from "react";
import { AdminAttendance } from "@/components/admin/attendance/AdminAttendance";
import { RouteLoading } from "@/components/foundations";
import { getAdminAttendancePage } from "@/features/attendance/admin-queries";
import { requireRole } from "@/lib/auth";

async function AdminAttendanceContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ month?: string | string[] }>;
}) {
  const [{ month }] = await Promise.all([
    searchParamsPromise,
    requireRole("admin"),
  ]);
  const page = await getAdminAttendancePage(
    typeof month === "string" ? month : undefined,
  );

  return <AdminAttendance key={page.month} page={page} />;
}

export default function AdminAttendancePage(
  props: PageProps<"/admin/attendance">,
) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminAttendanceContent searchParamsPromise={props.searchParams} />
    </Suspense>
  );
}
