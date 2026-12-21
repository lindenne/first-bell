"use client";

import { useState, type SubmitEvent } from "react";
import {
  Button,
  ChoiceGroup,
  Dialog,
  DialogContent,
  DialogTrigger,
  FormField,
  FormMessage,
  Input,
  Label,
  Select,
} from "@/components/foundations";
import type { AdminOption, UserRole } from "@/features/admin/types";
import { createUserAction } from "@/features/admin/user-actions";
import { useLocale } from "@/lib/i18n/context";
import { useAdminAction } from "../use-admin-action";
import { NewPasswordField } from "./NewPasswordField";

const ROLES: UserRole[] = ["student", "teacher", "admin"];

interface CreateUserDialogProps {
  initialRole: UserRole;
  classes: AdminOption[];
}

export function CreateUserDialog({
  initialRole,
  classes,
}: CreateUserDialogProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.people;
  const { errorMessage, isPending, runAction, clearError } = useAdminAction();
  const [isOpen, setIsOpen] = useState(false);
  const [role, setRole] = useState<UserRole>(initialRole);
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [classId, setClassId] = useState("");

  function handleOpenChange(shouldOpen: boolean) {
    setIsOpen(shouldOpen);
    setRole(initialRole);
    setUsername("");
    setFullName("");
    setPassword("");
    setClassId("");
    clearError();
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    runAction(
      () =>
        createUserAction({
          username,
          fullName,
          role,
          password,
          classId: role === "student" && classId ? classId : null,
        }),
      () => handleOpenChange(false),
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>{copy.addOne}</Button>
      </DialogTrigger>

      <DialogContent title={copy.addOne} closeLabel={dictionary.common.close}>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-1.5">
            <Label className="block">{copy.roleLabel}</Label>

            <ChoiceGroup
              name="new-user-role"
              label={copy.roleLabel}
              options={ROLES.map((roleOption) => ({
                value: roleOption,
                label: dictionary.roles[roleOption],
                emphasis: "strong",
              }))}
              value={role}
              onChange={setRole}
            />
          </div>

          <FormField id="new-user-name" label={copy.nameLabel}>
            <Input
              id="new-user-name"
              required
              minLength={2}
              maxLength={120}
              autoComplete="off"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
            />
          </FormField>

          <FormField
            id="new-user-username"
            label={role === "student" ? copy.studentNumber : copy.username}
            hint={copy.usernameHint}
          >
            <Input
              id="new-user-username"
              required
              minLength={2}
              maxLength={60}
              autoComplete="off"
              autoCapitalize="none"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </FormField>

          {role === "student" ? (
            <FormField id="new-user-class" label={copy.classLabel}>
              <Select
                id="new-user-class"
                value={classId}
                onChange={(event) => setClassId(event.target.value)}
              >
                <option value="">{copy.withoutClass}</option>

                {classes.map((schoolClass) => (
                  <option key={schoolClass.id} value={schoolClass.id}>
                    {schoolClass.name}
                  </option>
                ))}
              </Select>
            </FormField>
          ) : null}

          <NewPasswordField
            id="new-user-password"
            value={password}
            onChange={setPassword}
          />

          {errorMessage ? (
            <FormMessage tone="error">{errorMessage}</FormMessage>
          ) : null}

          <Button type="submit" fullWidth disabled={isPending}>
            {copy.addOne}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
