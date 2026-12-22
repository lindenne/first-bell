import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminUser } from "@/components/admin/users/AdminUser";
import { RouteLoading } from "@/components/foundations";
import { getAdminUserDetail } from "@/features/admin/user-queries";
import { requireRole } from "@/lib/auth";

async function AdminUserContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const [{ id }, adminUser] = await Promise.all([
    paramsPromise,
    requireRole("admin"),
  ]);
  const user = await getAdminUserDetail(id, adminUser.id);

  if (!user) {
    notFound();
  }

  return <AdminUser key={user.id} user={user} />;
}

export default function AdminUserPage(props: PageProps<"/admin/users/[id]">) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminUserContent paramsPromise={props.params} />
    </Suspense>
  );
}
