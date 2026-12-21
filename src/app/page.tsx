import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { RouteLoading } from "@/components/foundations";
import { LandingPage } from "@/components/landing/LandingPage";
import { getCurrentUser, getRoleHomePath } from "@/lib/auth";
import { getServerI18n } from "@/lib/i18n/server";

async function HomeContent(): Promise<ReactNode> {
  const currentUser = await getCurrentUser();

  if (currentUser) {
    redirect(getRoleHomePath(currentUser.role));
  }

  const { locale, dictionary } = await getServerI18n();

  return (
    <LandingPage
      copy={dictionary.landing}
      appName={dictionary.common.appName}
      locale={locale}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <HomeContent />
    </Suspense>
  );
}
