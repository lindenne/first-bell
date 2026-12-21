import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { RouteLoading } from "@/components/foundations";
import { getCurrentUser, getRoleHomePath } from "@/lib/auth";

async function LoginContent() {
  const currentUser = await getCurrentUser();

  if (currentUser) {
    redirect(getRoleHomePath(currentUser.role));
  }

  return <LoginForm />;
}

export default function LoginPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <LoginContent />
    </Suspense>
  );
}
