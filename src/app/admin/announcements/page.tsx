import { Suspense } from "react";
import { AdminAnnouncementsView } from "@/components/admin/AdminAnnouncementsView";
import { RouteLoading } from "@/components/foundations";
import { getAdminSchoolAnnouncements } from "@/features/announcements/queries";
import { requireRole } from "@/lib/auth";

async function AdminAnnouncementsContent() {
  await requireRole("admin");
  const announcements = await getAdminSchoolAnnouncements();

  return <AdminAnnouncementsView announcements={announcements} />;
}

export default function AdminAnnouncementsPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminAnnouncementsContent />
    </Suspense>
  );
}
