"use client";

import { useSchoolProfile } from "@/lib/school/context";

interface BrandMarkProps {
  logoUrl?: string | null;
  shortName?: string;
  schoolName?: string;
  size?: "sm" | "lg";
}

export function BrandMark({
  logoUrl,
  shortName,
  schoolName,
  size = "sm",
}: BrandMarkProps) {
  const schoolProfile = useSchoolProfile();
  const resolvedLogoUrl =
    logoUrl !== undefined ? logoUrl : schoolProfile.logoUrl;
  const resolvedShortName = shortName ?? schoolProfile.shortName;
  const resolvedSchoolName = schoolName ?? schoolProfile.schoolName;
  const dimensionClass =
    size === "lg" ? "h-14 w-14 rounded-xl text-base" : "h-8 w-8 rounded-lg text-xs";

  if (resolvedLogoUrl) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center overflow-hidden border border-border-default bg-surface ${dimensionClass}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={resolvedLogoUrl}
          alt={resolvedSchoolName}
          className="h-full w-full object-contain p-0.5"
        />
      </div>
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center bg-accent-orange font-heading font-semibold text-accent-on ${dimensionClass}`}
    >
      {resolvedShortName}
    </div>
  );
}
