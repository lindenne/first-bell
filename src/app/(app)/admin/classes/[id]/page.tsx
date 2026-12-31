import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminClass } from "@/components/admin/classes/AdminClass";
import { SetupStep } from "@/components/admin/guide/SetupStep";
import { RouteLoading } from "@/components/foundations";
import { getAdminClassDetail } from "@/features/admin/class-queries";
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

  return (
    <>
      <SetupStep kind="lessons" />

      <AdminClass key={detail.id} detail={detail} />
    </>
  );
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
