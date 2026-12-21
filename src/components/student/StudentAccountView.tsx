"use client";

import { ChangePasswordDialog } from "@/components/auth/ChangePasswordDialog";
import { SignOutButton } from "@/components/auth/SignOutButton";
import {
  Badge,
  Card,
  CardTitle,
  Divider,
  LocaleToggle,
  Mono,
  Muted,
  PageContainer,
  PageTitle,
  ThemeToggle,
} from "@/components/foundations";
import { PushNotificationToggle } from "@/components/notifications/PushNotificationToggle";
import type { StudentClassOverview } from "@/features/student/types";
import { useLocale } from "@/lib/i18n/context";

interface StudentAccountViewProps {
  overview: StudentClassOverview;
}

export function StudentAccountView({ overview }: StudentAccountViewProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.student;

  return (
    <PageContainer className="space-y-6">
      <header className="space-y-1">
        <PageTitle>{copy.accountPageTitle}</PageTitle>
        <Muted>{overview.academicYearName}</Muted>
      </header>

      <Card className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle>{overview.studentName}</CardTitle>
            <Mono>NIS {overview.studentUsername}</Mono>
          </div>

          <Badge tone="orange">
            {copy.navClass} {overview.className}
          </Badge>
        </div>

        <Divider />

        <div className="flex items-center justify-between gap-3">
          <Muted>{copy.homeroomLabel}</Muted>
          <CardTitle size="sm">
            {overview.homeroomTeacherName ?? "—"}
          </CardTitle>
        </div>
      </Card>

      <Card className="space-y-4">
        <CardTitle>{copy.accountPreferencesTitle}</CardTitle>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Muted>Theme</Muted>
          <ThemeToggle />
        </div>

        <Divider />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Muted>{dictionary.common.languageLabel}</Muted>
          <LocaleToggle />
        </div>

        <Divider />

        <PushNotificationToggle />
      </Card>

      <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:items-center">
        <ChangePasswordDialog triggerClassName="w-full sm:w-auto" />

        <SignOutButton variant="secondary" className="w-full sm:w-auto" />
      </div>
    </PageContainer>
  );
}
