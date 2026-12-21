import { Suspense } from "react";
import { AdminScheduleView } from "@/components/admin/AdminScheduleView";
import { RouteLoading } from "@/components/foundations";
import { getAdminScheduleData } from "@/features/schedule/queries";
import { requireRole } from "@/lib/auth";

async function AdminScheduleContent() {
  await requireRole("admin");
  const scheduleData = await getAdminScheduleData();

  return <AdminScheduleView data={scheduleData} />;
}

export default function AdminSchedulePage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminScheduleContent />
    </Suspense>
  );
}
