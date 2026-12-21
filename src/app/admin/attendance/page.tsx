import { Suspense } from "react";
import { AdminAttendanceView } from "@/components/admin/AdminAttendanceView";
import { RouteLoading } from "@/components/foundations";
import { getAdminAttendanceOverview } from "@/features/attendance/queries";
import { requireRole } from "@/lib/auth";

async function AdminAttendanceContent() {
  await requireRole("admin");
  const overview = await getAdminAttendanceOverview();

  return <AdminAttendanceView initialOverview={overview} />;
}

export default function AdminAttendancePage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminAttendanceContent />
    </Suspense>
  );
}
