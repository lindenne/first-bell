import { Suspense } from "react";
import { ImportSchedule } from "@/components/admin/schedule/import/ImportSchedule";
import { RouteLoading } from "@/components/foundations";
import { requireRole } from "@/lib/auth";

async function ImportScheduleContent() {
  await requireRole("admin");

  return <ImportSchedule />;
}

export default function ImportSchedulePage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <ImportScheduleContent />
    </Suspense>
  );
}
