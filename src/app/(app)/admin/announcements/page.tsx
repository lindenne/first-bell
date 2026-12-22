import { Suspense } from "react";
import { AdminAnnouncements } from "@/components/admin/announcements/AdminAnnouncements";
import { RouteLoading } from "@/components/foundations";
import {
  getAdminSchoolAnnouncements,
  getAudienceSizes,
} from "@/features/announcements/queries";
import { requireRole } from "@/lib/auth";

async function AdminAnnouncementsContent() {
  await requireRole("admin");
  const [announcements, audienceSizes] = await Promise.all([
    getAdminSchoolAnnouncements(),
    getAudienceSizes(),
  ]);

  return (
    <AdminAnnouncements
      announcements={announcements}
      audienceSizes={audienceSizes}
    />
  );
}

export default function AdminAnnouncementsPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminAnnouncementsContent />
    </Suspense>
  );
}
