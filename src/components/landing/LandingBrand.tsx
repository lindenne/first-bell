import { connection } from "next/server";
import { Suspense } from "react";
import {
  BrandLink,
  BrandMark,
  Caption,
  RosterMark,
} from "@/components/foundations";
import { getSchoolProfile } from "@/features/school/queries";
import { getSchoolDetailsLine } from "@/features/school/school-details";
import { getLandingPath } from "@/lib/i18n/types";
import type { LandingBrandProps } from "./types";

async function SchoolBrand({ locale, hasDetails = false }: LandingBrandProps) {
  // Read the profile on each visit, because a build may run without the school's database.
  await connection();

  const schoolProfile = await getSchoolProfile();
  const detailsLine = hasDetails ? getSchoolDetailsLine(schoolProfile) : null;

  return (
    <div className="min-w-0 space-y-2">
      <BrandLink href={getLandingPath(locale)} className="min-w-0">
        {schoolProfile.hasLogo ? (
          <BrandMark
            logoUrl={schoolProfile.logoUrl}
            schoolName={schoolProfile.schoolName}
          />
        ) : (
          <RosterMark />
        )}

        <Caption
          tone="inherit"
          emphasis
          title={schoolProfile.schoolName}
          className="min-w-0 truncate"
        >
          {schoolProfile.schoolName}
        </Caption>
      </BrandLink>

      {detailsLine ? <Caption tone="onNavy">{detailsLine}</Caption> : null}
    </div>
  );
}

/** School logo and name from the admin settings, or the app's own on a new install. */
export function LandingBrand(props: LandingBrandProps) {
  return (
    <Suspense fallback={<div className="h-8" aria-busy="true" />}>
      <SchoolBrand {...props} />
    </Suspense>
  );
}
