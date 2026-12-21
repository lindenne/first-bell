"use client";

import {
  Caption,
  ConfirmButton,
  FormMessage,
  RowList,
  SectionTitle,
} from "@/components/foundations";
import type { AdminUserDetail } from "@/features/admin/types";
import { toggleUserActiveAction } from "@/features/admin/user-actions";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { useAdminAction } from "../use-admin-action";
import { EditUserDialog } from "./EditUserDialog";
import { ResetPasswordDialog } from "./ResetPasswordDialog";

const ROW_CLASS =
  "flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4";

interface AccountSectionProps {
  user: AdminUserDetail;
}

export function AccountSection({ user }: AccountSectionProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.people;
  const { errorMessage, isPending, runAction } = useAdminAction();

  function describeStatus(): string {
    if (user.isSelf) {
      return copy.ownAccount;
    }

    if (user.isActive && user.lessonCount > 0) {
      return fillCopy(copy.stillTeaches, { count: user.lessonCount });
    }

    return user.isActive ? copy.canSignIn : copy.cannotSignIn;
  }

  return (
    <section className="space-y-4">
      <SectionTitle>{copy.accountTitle}</SectionTitle>

      <RowList>
        <li className={ROW_CLASS}>
          <div className="min-w-0">
            <Caption tone="primary" emphasis className="block">
              {copy.nameAndUsername}
            </Caption>

            <Caption className="block wrap-break-word">
              {user.fullName}, {user.username}
            </Caption>
          </div>

          <EditUserDialog user={user} />
        </li>

        <li className={ROW_CLASS}>
          <div className="min-w-0">
            <Caption tone="primary" emphasis className="block">
              {dictionary.auth.passwordLabel}
            </Caption>

            <Caption className="block">{copy.passwordHidden}</Caption>
          </div>

          <ResetPasswordDialog user={user} />
        </li>

        <li className={ROW_CLASS}>
          <div className="min-w-0">
            <Caption tone="primary" emphasis className="block">
              {user.isActive
                ? dictionary.common.active
                : dictionary.common.inactive}
            </Caption>

            <Caption className="block">{describeStatus()}</Caption>
          </div>

          {user.isSelf ? null : (
            <ConfirmButton
              key={String(user.isActive)}
              tone={user.isActive ? "danger" : "inherit"}
              label={user.isActive ? copy.deactivate : copy.activate}
              question={fillCopy(
                user.isActive
                  ? copy.deactivateQuestion
                  : copy.activateQuestion,
                { name: user.fullName },
              )}
              confirmLabel={user.isActive ? copy.deactivate : copy.activate}
              cancelLabel={dictionary.common.cancel}
              disabled={isPending}
              onConfirm={() =>
                runAction(() => toggleUserActiveAction(user.id))
              }
            />
          )}
        </li>
      </RowList>

      {errorMessage ? (
        <FormMessage tone="error">{errorMessage}</FormMessage>
      ) : null}
    </section>
  );
}
