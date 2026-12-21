"use client";

import { useState, type SubmitEvent } from "react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogTrigger,
  FormMessage,
  TextButton,
} from "@/components/foundations";
import type { AdminUserDetail } from "@/features/admin/types";
import { resetUserPasswordAction } from "@/features/admin/user-actions";
import { useLocale } from "@/lib/i18n/context";
import { useAdminAction } from "../use-admin-action";
import { NewPasswordField } from "./NewPasswordField";

interface ResetPasswordDialogProps {
  user: AdminUserDetail;
}

export function ResetPasswordDialog({ user }: ResetPasswordDialogProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.people;
  const { errorMessage, isPending, runAction, clearError } = useAdminAction();
  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState("");

  function handleOpenChange(shouldOpen: boolean) {
    setIsOpen(shouldOpen);
    setPassword("");
    clearError();
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    runAction(
      () => resetUserPasswordAction({ userId: user.id, newPassword: password }),
      () => handleOpenChange(false),
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <TextButton>{copy.newPassword}</TextButton>
      </DialogTrigger>

      <DialogContent
        title={copy.newPassword}
        description={copy.newPasswordHint}
        closeLabel={dictionary.common.close}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <NewPasswordField
            id="reset-password"
            value={password}
            onChange={setPassword}
          />

          {errorMessage ? (
            <FormMessage tone="error">{errorMessage}</FormMessage>
          ) : null}

          <Button type="submit" fullWidth disabled={isPending}>
            {dictionary.common.save}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
