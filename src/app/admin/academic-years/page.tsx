import { Suspense } from "react";
import { AdminAcademicYearsView } from "@/components/admin/AdminAcademicYearsView";
import { RouteLoading } from "@/components/foundations";
import { getAdminAcademicYears } from "@/features/admin/queries";
import { requireRole } from "@/lib/auth";

async function AdminAcademicYearsContent() {
  await requireRole("admin");
  const academicYears = await getAdminAcademicYears();

  return <AdminAcademicYearsView academicYears={academicYears} />;
}

export default function AdminAcademicYearsPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminAcademicYearsContent />
    </Suspense>
  );
}
