import type { Metadata } from "next";
import { Suspense } from "react";
import { PageNotFound } from "@/components/layout/PageNotFound";
import { RootDocument } from "@/components/layout/RootDocument";
import { BASE_METADATA } from "@/lib/seo/base-metadata";

export const metadata: Metadata = {
  ...BASE_METADATA,
  title: "First Bell",
};

export default function GlobalNotFound() {
  return (
    <RootDocument>
      <Suspense
        fallback={<div className="min-h-screen bg-canvas" aria-busy="true" />}
      >
        <PageNotFound homeHref="/" />
      </Suspense>
    </RootDocument>
  );
}
