"use client";

import { Menu } from "lucide-react";
import { Suspense, useState, type ReactNode } from "react";
import {
  BrandScope,
  Button,
  Dialog,
  DialogContent,
  DialogTrigger,
  Divider,
} from "@/components/foundations";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import type { TeacherNavigation } from "@/features/teacher/types";
import { useLocale } from "@/lib/i18n/context";
import { AccountMenuItems } from "./AccountMenuItems";
import { SchoolBrandLink } from "./SchoolBrandLink";
import { TeacherAccountMenu, TeacherMobileNav, TeacherNav } from "./TeacherNav";

interface TeacherShellProps {
  navigationPromise: Promise<TeacherNavigation | null>;
  children: ReactNode;
}

export function TeacherShell({
  navigationPromise,
  children,
}: TeacherShellProps) {
  const { dictionary } = useLocale();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <BrandScope className="flex min-h-screen flex-col bg-canvas text-ink-primary">
      <header className="sticky top-0 z-20 border-b border-border-default bg-canvas/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex min-w-0 md:flex-1">
            <SchoolBrandLink href="/teacher" />
          </div>

          <div className="hidden md:block">
            <Suspense fallback={null}>
              <TeacherNav navigationPromise={navigationPromise} />
            </Suspense>
          </div>

          <div className="flex items-center justify-end gap-1 md:flex-1 md:gap-4">
            <NotificationBell />

            <div className="hidden md:block">
              <Suspense fallback={null}>
                <TeacherAccountMenu navigationPromise={navigationPromise} />
              </Suspense>
            </div>

            <Dialog open={isMenuOpen} onOpenChange={setIsMenuOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="ghost"
                  aria-label={dictionary.teacher.menuLabel}
                  className="-mr-3 px-3 md:hidden"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </DialogTrigger>

              <DialogContent
                title={dictionary.teacher.menuLabel}
                closeLabel={dictionary.common.close}
              >
                <div className="-mx-3 space-y-3">
                  <Suspense fallback={null}>
                    <TeacherMobileNav
                      navigationPromise={navigationPromise}
                      onNavigate={() => setIsMenuOpen(false)}
                    />
                  </Suspense>

                  <Divider className="mx-3" />

                  <AccountMenuItems />
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8 sm:py-12">
        {children}
      </main>
    </BrandScope>
  );
}
