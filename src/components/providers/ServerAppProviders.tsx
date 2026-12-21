import type { ReactNode } from "react";
import { getSchoolProfile } from "@/features/school/queries";
import { getServerLocale } from "@/lib/i18n/server";
import { getServerTheme } from "@/lib/theme/server";
import { AppProviders } from "./AppProviders";

interface ServerAppProvidersProps {
  children: ReactNode;
}

export async function ServerAppProviders({
  children,
}: ServerAppProvidersProps) {
  const [initialTheme, initialLocale, initialSchoolProfile] = await Promise.all(
    [getServerTheme(), getServerLocale(), getSchoolProfile()],
  );

  return (
    <AppProviders
      initialTheme={initialTheme}
      initialLocale={initialLocale}
      initialSchoolProfile={initialSchoolProfile}
    >
      {children}
    </AppProviders>
  );
}
