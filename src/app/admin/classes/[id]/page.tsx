import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminClassDetailView } from "@/components/admin/AdminClassDetailView";
import { RouteLoading } from "@/components/foundations";
import { getAdminClassDetail } from "@/features/admin/queries";
import { requireRole } from "@/lib/auth";

async function AdminClassDetailContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const [{ id }] = await Promise.all([paramsPromise, requireRole("admin")]);
  const detail = await getAdminClassDetail(id);

  if (!detail) {
    notFound();
  }

  return <AdminClassDetailView detail={detail} />;
}

export default function AdminClassDetailPage(
  props: PageProps<"/admin/classes/[id]">,
) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminClassDetailContent paramsPromise={props.params} />
    </Suspense>
  );
}
