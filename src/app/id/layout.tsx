import type { ReactNode } from "react";
import { RootDocument } from "@/components/layout/RootDocument";
import { getLandingMetadata } from "@/lib/seo/landing-metadata";

export const metadata = getLandingMetadata("id");

export default function IndonesianLandingLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <RootDocument locale="id">{children}</RootDocument>;
}
