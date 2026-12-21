"use client";

import { KeyRound } from "lucide-react";
import { useState, useTransition, type SubmitEvent } from "react";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  FormField,
  FormMessage,
  Input,
  MenuButton,
} from "@/components/foundations";
import { changeOwnPasswordAction } from "@/features/auth/actions";
import { useLocale } from "@/lib/i18n/context";

interface ChangePasswordDialogProps {
  compact?: boolean;
  isMenuItem?: boolean;
  fullWidth?: boolean;
  triggerClassName?: string;
}

export function ChangePasswordDialog({
  compact = false,
  isMenuItem = false,
  fullWidth = false,
  triggerClassName = "",
}: ChangePasswordDialogProps) {
  const { dictionary } = useLocale();
  const authCopy = dictionary.auth;
  const [isOpen, setIsOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isUpdated, setIsUpdated] = useState(false);
  const [isPending, startTransition] = useTransition();

  function resetFields() {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setErrorMessage(null);
    setIsUpdated(false);
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsUpdated(false);

    startTransition(async () => {
      const result = await changeOwnPasswordAction({
        currentPassword,
        newPassword,
        confirmPassword,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to update password.");

        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setIsUpdated(true);
    });
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (!open) {
          resetFields();
        }
      }}
    >
      <DialogTrigger asChild>
        {isMenuItem ? (
          <MenuButton>{authCopy.changePasswordButton}</MenuButton>
        ) : (
          <Button
            variant={compact ? "ghost" : "secondary"}
            size={compact ? "sm" : "md"}
            fullWidth={fullWidth}
            className={triggerClassName}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span className={compact ? "hidden sm:inline" : ""}>
              {authCopy.changePasswordButton}
            </span>
          </Button>
        )}
      </DialogTrigger>

      <DialogContent
        title={authCopy.changePasswordTitle}
        description={authCopy.changePasswordDescription}
        closeLabel={dictionary.common.close}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField
            id="change-current-password"
            label={authCopy.currentPasswordLabel}
          >
            <Input
              id="change-current-password"
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
          </FormField>

          <FormField id="change-new-password" label={authCopy.newPasswordLabel}>
            <Input
              id="change-new-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
            />
          </FormField>

          <FormField
            id="change-confirm-password"
            label={authCopy.confirmPasswordLabel}
          >
            <Input
              id="change-confirm-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </FormField>

          {errorMessage ? (
            <FormMessage tone="error">{errorMessage}</FormMessage>
          ) : null}

          {isUpdated ? (
            <FormMessage tone="success">
              {authCopy.passwordUpdatedMessage}
            </FormMessage>
          ) : null}

          <div className="flex justify-end gap-2 pt-1">
            <DialogClose asChild>
              <Button variant="secondary" size="sm">
                {dictionary.common.close}
              </Button>
            </DialogClose>

            <Button
              type="submit"
              variant="accent"
              size="sm"
              disabled={isPending}
            >
              {isPending ? dictionary.common.loading : dictionary.common.save}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
