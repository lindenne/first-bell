"use client";

import { PageHeader } from "@/components/foundations";
import type { AdminUserDetail } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { AccountSection } from "./AccountSection";
import { CounselorSection } from "./CounselorSection";
import { describeUser } from "./describe-user";
import { StudentClassSection } from "./StudentClassSection";
import { TeacherLessons } from "./TeacherLessons";

interface AdminUserProps {
  user: AdminUserDetail;
}

export function AdminUser({ user }: AdminUserProps) {
  const { dictionary } = useLocale();
  const summary = describeUser(user, dictionary);

  return (
    <div className="max-w-3xl space-y-12">
      <PageHeader
        parentHref="/admin/users"
        parentLabel={dictionary.admin.users}
        title={user.fullName}
        meta={[dictionary.roles[user.role], user.username, summary]
          .filter(Boolean)
          .join(" · ")}
      />

      {user.role === "student" ? <StudentClassSection user={user} /> : null}

      {user.role === "teacher" ? <TeacherLessons user={user} /> : null}

      {user.role === "teacher" ? <CounselorSection user={user} /> : null}

      <AccountSection user={user} />
    </div>
  );
}
