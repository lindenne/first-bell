import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { RootDocument } from "@/components/layout/RootDocument";
import { ServerAppProviders } from "@/components/providers/ServerAppProviders";
import { BASE_METADATA, PRIVATE_ROBOTS } from "@/lib/seo/base-metadata";

export const metadata: Metadata = {
  ...BASE_METADATA,
  title: "First Bell",
  description: "Middle school classroom platform",
  robots: PRIVATE_ROBOTS,
};

export default function AppRootLayout({ children }: { children: ReactNode }) {
  return (
    <RootDocument>
      <Suspense
        fallback={<div className="min-h-screen bg-canvas" aria-busy="true" />}
      >
        <ServerAppProviders>{children}</ServerAppProviders>
      </Suspense>
    </RootDocument>
  );
}
