"use client";

import type { ReactNode } from "react";
import { ChangePasswordDialog } from "@/components/auth/ChangePasswordDialog";
import { SignOutButton } from "@/components/auth/SignOutButton";
import {
  Caption,
  ChoiceGroup,
  PageContainer,
  PageHeader,
  RowList,
  SectionTitle,
} from "@/components/foundations";
import { PushNotificationToggle } from "@/components/notifications/PushNotificationToggle";
import type { StudentClassOverview } from "@/features/student/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { useTheme } from "@/lib/theme/context";

interface StudentAccountProps {
  overview: StudentClassOverview;
}

export function StudentAccount({ overview }: StudentAccountProps) {
  const { locale, dictionary, setLocale } = useLocale();
  const { theme, setTheme } = useTheme();
  const copy = dictionary.student.account;

  return (
    <PageContainer className="space-y-10">
      <PageHeader
        title={overview.studentName}
        meta={fillCopy(copy.identity, {
          number: overview.studentUsername,
          className: overview.className,
        })}
      />

      <div className="max-w-2xl space-y-10">
        <RowList>
          <AccountRow label={dictionary.student.homeroomLabel}>
            <Caption tone="primary" emphasis className="text-right">
              {overview.homeroomTeacherName ?? copy.noHomeroom}
            </Caption>
          </AccountRow>

          <AccountRow label={copy.schoolYear}>
            <Caption tone="primary" emphasis className="text-right">
              {overview.academicYearName}
            </Caption>
          </AccountRow>
        </RowList>

        <section className="space-y-4">
          <SectionTitle>{copy.settings}</SectionTitle>

          <RowList>
            <AccountRow label={dictionary.common.languageLabel}>
              <ChoiceGroup
                name="account-language"
                label={dictionary.common.languageLabel}
                options={[
                  { value: "id", label: "Indonesia" },
                  { value: "en", label: "English" },
                ]}
                value={locale}
                onChange={setLocale}
              />
            </AccountRow>

            <AccountRow label={copy.appearance}>
              <ChoiceGroup
                name="account-theme"
                label={copy.appearance}
                options={[
                  { value: "light", label: dictionary.common.lightMode },
                  { value: "dark", label: dictionary.common.darkMode },
                ]}
                value={theme}
                onChange={setTheme}
              />
            </AccountRow>

            <li className="flex min-h-16 flex-col justify-center py-2">
              <PushNotificationToggle />
            </li>
          </RowList>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row">
          <ChangePasswordDialog />

          <SignOutButton variant="secondary" />
        </div>
      </div>
    </PageContainer>
  );
}

interface AccountRowProps {
  label: string;
  children: ReactNode;
}

function AccountRow({ label, children }: AccountRowProps) {
  return (
    <li className="flex min-h-16 items-center justify-between gap-4 py-2">
      <Caption className="shrink-0">{label}</Caption>

      {children}
    </li>
  );
}
