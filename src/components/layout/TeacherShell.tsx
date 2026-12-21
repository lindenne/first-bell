"use client";

import { Menu } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ChangePasswordDialog } from "@/components/auth/ChangePasswordDialog";
import { SignOutButton } from "@/components/auth/SignOutButton";
import {
  BrandLink,
  BrandMark,
  Button,
  CardTitle,
  Dialog,
  DialogContent,
  DialogTrigger,
  Divider,
  LocaleToggle,
  Muted,
  PageContainer,
  ThemeToggle,
} from "@/components/foundations";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { useLocale } from "@/lib/i18n/context";
import { useSchoolProfile } from "@/lib/school/context";

interface TeacherShellProps {
  children: ReactNode;
  navSlot?: ReactNode;
}

export function TeacherShell({ children, navSlot }: TeacherShellProps) {
  const { dictionary } = useLocale();
  const schoolProfile = useSchoolProfile();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="sticky top-0 z-20 border-b border-border-default bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-6">
          <div className="flex items-center gap-2">
            <Dialog open={isMenuOpen} onOpenChange={setIsMenuOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={dictionary.teacher.deskKicker}
                  className="px-2 sm:hidden"
                >
                  <Menu className="h-4 w-4" />
                </Button>
              </DialogTrigger>

              <DialogContent
                title={dictionary.teacher.deskKicker}
                closeLabel={dictionary.common.close}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <Muted size="sm">
                      {dictionary.common.lightMode} /{" "}
                      {dictionary.common.darkMode}
                    </Muted>
                    <ThemeToggle />
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <Muted size="sm">{dictionary.common.languageLabel}</Muted>
                    <LocaleToggle />
                  </div>

                  <Divider />

                  <div className="flex flex-col gap-2">
                    <ChangePasswordDialog fullWidth />
                    <SignOutButton variant="secondary" className="w-full" />
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            <BrandLink href="/teacher" className="min-w-0">
              <BrandMark />

              <div className="min-w-0">
                <CardTitle
                  size="sm"
                  className="max-w-44 truncate whitespace-nowrap sm:max-w-64"
                >
                  {schoolProfile.schoolName}
                </CardTitle>
                <Muted size="sm" className="hidden sm:block">
                  {dictionary.teacher.deskKicker}
                </Muted>
              </div>
            </BrandLink>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <NotificationBell />

            <div className="hidden items-center gap-2 sm:flex">
              <ThemeToggle />
              <LocaleToggle />
              <ChangePasswordDialog compact />
              <SignOutButton compact />
            </div>
          </div>
        </div>

        {navSlot}
      </header>

      <main className="flex-1">
        <PageContainer>{children}</PageContainer>
      </main>
    </div>
  );
}
