import { Suspense } from "react";
import { AdminSchoolProfileView } from "@/components/admin/AdminSchoolProfileView";
import { RouteLoading } from "@/components/foundations";
import { getSchoolProfile } from "@/features/school/queries";
import { requireRole } from "@/lib/auth";

async function AdminSettingsContent() {
  await requireRole("admin");
  const profile = await getSchoolProfile();

  return <AdminSchoolProfileView initialProfile={profile} />;
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminSettingsContent />
    </Suspense>
  );
}
