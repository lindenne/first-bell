import type { ReactNode } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { getCurrentUser } from "@/lib/auth";

interface AdminLayoutProps {
  children: ReactNode;
}

async function getAdminName(): Promise<string | null> {
  const currentUser = await getCurrentUser();

  return currentUser?.fullName ?? null;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  // The name streams in on its own so pages never wait for it.
  return <AdminShell adminNamePromise={getAdminName()}>{children}</AdminShell>;
}
