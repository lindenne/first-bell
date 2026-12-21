"use client";

import { useState, type SubmitEvent } from "react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogTrigger,
  FormField,
  FormMessage,
  Input,
  TextButton,
} from "@/components/foundations";
import type { AdminUserDetail } from "@/features/admin/types";
import { updateUserAction } from "@/features/admin/user-actions";
import { useLocale } from "@/lib/i18n/context";
import { useAdminAction } from "../use-admin-action";

interface EditUserDialogProps {
  user: AdminUserDetail;
}

export function EditUserDialog({ user }: EditUserDialogProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.people;
  const { errorMessage, isPending, runAction, clearError } = useAdminAction();
  const [isOpen, setIsOpen] = useState(false);
  const [fullName, setFullName] = useState(user.fullName);
  const [username, setUsername] = useState(user.username);

  function handleOpenChange(shouldOpen: boolean) {
    setIsOpen(shouldOpen);
    setFullName(user.fullName);
    setUsername(user.username);
    clearError();
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    runAction(
      () => updateUserAction({ userId: user.id, fullName, username }),
      () => setIsOpen(false),
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <TextButton>{copy.edit}</TextButton>
      </DialogTrigger>

      <DialogContent
        title={copy.nameAndUsername}
        closeLabel={dictionary.common.close}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <FormField id="edit-user-name" label={copy.nameLabel}>
            <Input
              id="edit-user-name"
              required
              minLength={2}
              maxLength={120}
              autoComplete="off"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
            />
          </FormField>

          <FormField
            id="edit-user-username"
            label={user.role === "student" ? copy.studentNumber : copy.username}
            hint={copy.usernameHint}
          >
            <Input
              id="edit-user-username"
              required
              minLength={2}
              maxLength={60}
              autoComplete="off"
              autoCapitalize="none"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </FormField>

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
