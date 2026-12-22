import type { ReactNode } from "react";
import { RootDocument } from "@/components/layout/RootDocument";
import { getLandingMetadata } from "@/lib/seo/landing-metadata";

export const metadata = getLandingMetadata("en");

export default function EnglishLandingLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <RootDocument locale="en">{children}</RootDocument>;
}
