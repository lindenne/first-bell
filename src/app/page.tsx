import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { RouteLoading } from "@/components/foundations";
import { getCurrentUser, getRoleHomePath } from "@/lib/auth";

async function RootRedirectContent(): Promise<ReactNode> {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/login");
  }

  redirect(getRoleHomePath(currentUser.role));
}

export default function HomePage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <RootRedirectContent />
    </Suspense>
  );
}
