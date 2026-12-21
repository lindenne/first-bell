import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginScreen } from "@/components/auth/LoginScreen";
import { RouteLoading } from "@/components/foundations";
import { getSchoolProfile } from "@/features/school/queries";
import { getCurrentUser, getRoleHomePath } from "@/lib/auth";
import { getServerI18n } from "@/lib/i18n/server";

async function LoginContent() {
  const currentUser = await getCurrentUser();

  if (currentUser) {
    redirect(getRoleHomePath(currentUser.role));
  }

  const [schoolProfile, { dictionary }] = await Promise.all([
    getSchoolProfile(),
    getServerI18n(),
  ]);

  return <LoginScreen dictionary={dictionary} schoolProfile={schoolProfile} />;
}

export default function LoginPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <LoginContent />
    </Suspense>
  );
}
