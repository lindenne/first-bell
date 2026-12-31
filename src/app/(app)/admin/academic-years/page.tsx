import { Suspense } from "react";
import { AdminYears } from "@/components/admin/years/AdminYears";
import { SetupStep } from "@/components/admin/guide/SetupStep";
import { RouteLoading } from "@/components/foundations";
import { getAdminAcademicYears } from "@/features/admin/queries";
import { requireRole } from "@/lib/auth";

async function AdminAcademicYearsContent() {
  await requireRole("admin");
  const years = await getAdminAcademicYears();

  return (
    <>
      <SetupStep kind="year" />

      <AdminYears years={years} />
    </>
  );
}

export default function AdminAcademicYearsPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminAcademicYearsContent />
    </Suspense>
  );
}
