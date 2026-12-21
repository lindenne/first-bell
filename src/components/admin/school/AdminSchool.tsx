"use client";

import { PageHeader } from "@/components/foundations";
import type { SchoolProfileData } from "@/features/school/types";
import { useLocale } from "@/lib/i18n/context";
import { SchoolDetailsForm } from "./SchoolDetailsForm";
import { SchoolLogo } from "./SchoolLogo";

interface AdminSchoolProps {
  profile: SchoolProfileData;
}

export function AdminSchool({ profile }: AdminSchoolProps) {
  const { dictionary } = useLocale();

  return (
    <div className="max-w-xl space-y-12">
      <PageHeader title={dictionary.admin.schoolSettings} />

      <SchoolLogo logoUrl={profile.logoUrl} />

      <SchoolDetailsForm profile={profile} />
    </div>
  );
}
