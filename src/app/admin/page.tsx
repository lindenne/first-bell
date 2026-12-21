import { Suspense } from "react";
import { AdminHome } from "@/components/admin/home/AdminHome";
import { RouteLoading } from "@/components/foundations";
import { getAdminHome } from "@/features/admin/home-queries";
import { getAdminSchoolAnnouncements } from "@/features/announcements/queries";
import { requireRole } from "@/lib/auth";

async function AdminHomeContent() {
  await requireRole("admin");

  const [home, announcements] = await Promise.all([
    getAdminHome(),
    getAdminSchoolAnnouncements(),
  ]);

  return <AdminHome home={home} announcements={announcements} />;
}

export default function AdminHomePage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminHomeContent />
    </Suspense>
  );
}
