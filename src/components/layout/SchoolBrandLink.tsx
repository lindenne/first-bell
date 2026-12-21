"use client";

import {
  BrandLink,
  BrandMark,
  Caption,
  RosterMark,
} from "@/components/foundations";
import { useSchoolProfile } from "@/lib/school/context";

export function SchoolBrandLink({ href }: { href: string }) {
  const schoolProfile = useSchoolProfile();

  return (
    <BrandLink href={href} className="min-w-0 text-ink-primary">
      {schoolProfile.hasLogo ? <BrandMark /> : <RosterMark />}

      <Caption tone="primary" emphasis className="max-w-40 truncate lg:max-w-56">
        {schoolProfile.schoolName}
      </Caption>
    </BrandLink>
  );
}
