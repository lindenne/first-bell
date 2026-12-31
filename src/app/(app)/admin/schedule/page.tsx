import { Suspense } from "react";
import { SetupStep } from "@/components/admin/guide/SetupStep";
import { AdminSchedule } from "@/components/admin/schedule/AdminSchedule";
import { RouteLoading } from "@/components/foundations";
import { getAdminScheduleData } from "@/features/schedule/queries";
import { requireRole } from "@/lib/auth";

async function AdminScheduleContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ class?: string | string[] }>;
}) {
  const [{ class: classId }] = await Promise.all([
    searchParamsPromise,
    requireRole("admin"),
  ]);
  const data = await getAdminScheduleData();
  const initialClassId = typeof classId === "string" ? classId : undefined;

  return (
    <>
      <SetupStep kind="timetable" />

      <AdminSchedule
        key={initialClassId}
        data={data}
        initialClassId={initialClassId}
      />
    </>
  );
}

export default function AdminSchedulePage(props: PageProps<"/admin/schedule">) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminScheduleContent searchParamsPromise={props.searchParams} />
    </Suspense>
  );
}
