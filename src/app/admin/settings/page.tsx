import { Suspense } from "react";
import { AdminSchool } from "@/components/admin/school/AdminSchool";
import { RouteLoading } from "@/components/foundations";
import { getSchoolProfile } from "@/features/school/queries";
import { requireRole } from "@/lib/auth";

async function AdminSettingsContent() {
  await requireRole("admin");
  const profile = await getSchoolProfile();

  return <AdminSchool profile={profile} />;
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminSettingsContent />
    </Suspense>
  );
}
