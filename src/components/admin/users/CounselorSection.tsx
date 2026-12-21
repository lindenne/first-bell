"use client";

import {
  ConfirmButton,
  Copy,
  FormMessage,
  SectionTitle,
} from "@/components/foundations";
import type { AdminUserDetail } from "@/features/admin/types";
import { toggleTeacherCounselorAction } from "@/features/admin/user-actions";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { useAdminAction } from "../use-admin-action";

interface CounselorSectionProps {
  user: AdminUserDetail;
}

export function CounselorSection({ user }: CounselorSectionProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.people;
  const { errorMessage, isPending, runAction } = useAdminAction();

  return (
    <section className="space-y-4">
      <SectionTitle>{copy.counselor}</SectionTitle>

      <Copy>{user.isCounselor ? copy.isCounselor : copy.notCounselor}</Copy>

      <ConfirmButton
        key={String(user.isCounselor)}
        tone="inherit"
        label={user.isCounselor ? copy.stopCounselor : copy.makeCounselor}
        question={fillCopy(
          user.isCounselor
            ? copy.stopCounselorQuestion
            : copy.makeCounselorQuestion,
          { name: user.fullName },
        )}
        confirmLabel={user.isCounselor ? copy.stopCounselor : copy.makeCounselor}
        cancelLabel={dictionary.common.cancel}
        disabled={isPending}
        onConfirm={() => runAction(() => toggleTeacherCounselorAction(user.id))}
      />

      {errorMessage ? (
        <FormMessage tone="error">{errorMessage}</FormMessage>
      ) : null}
    </section>
  );
}
