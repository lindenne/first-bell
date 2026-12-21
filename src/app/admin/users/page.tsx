import { Suspense } from "react";
import { AdminUsers } from "@/components/admin/users/AdminUsers";
import { RouteLoading } from "@/components/foundations";
import type { UserRole } from "@/features/admin/types";
import { getAdminUsersPage } from "@/features/admin/user-queries";
import { requireRole } from "@/lib/auth";

const ROLES: UserRole[] = ["student", "teacher", "admin"];

async function AdminUsersContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{
    role?: string | string[];
    class?: string | string[];
  }>;
}) {
  const [{ role, class: classFilter }] = await Promise.all([
    searchParamsPromise,
    requireRole("admin"),
  ]);
  const { users, classes } = await getAdminUsersPage();

  return (
    <AdminUsers
      // A link that asks for a group has to win over the filters kept from before.
      key={`${role} ${classFilter}`}
      users={users}
      classes={classes}
      initialRole={ROLES.find((roleName) => roleName === role)}
      startsWithoutClass={classFilter === "none"}
    />
  );
}

export default function AdminUsersPage(props: PageProps<"/admin/users">) {
  return (
    <Suspense fallback={<RouteLoading />}>
      <AdminUsersContent searchParamsPromise={props.searchParams} />
    </Suspense>
  );
}
