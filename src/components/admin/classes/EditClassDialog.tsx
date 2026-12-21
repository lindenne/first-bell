"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import {
  Button,
  Caption,
  ConfirmButton,
  Dialog,
  DialogContent,
  DialogTrigger,
  FormField,
  FormMessage,
  Input,
} from "@/components/foundations";
import {
  deleteClassAction,
  updateClassAction,
} from "@/features/admin/class-actions";
import type { AdminClassDetail } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { useAdminAction } from "../use-admin-action";
import { GradeChoice, type GradeLevel } from "./GradeChoice";

interface EditClassDialogProps {
  detail: AdminClassDetail;
}

export function EditClassDialog({ detail }: EditClassDialogProps) {
  const router = useRouter();
  const { dictionary } = useLocale();
  const copy = dictionary.admin.classPage;
  const { errorMessage, isPending, runAction, clearError } = useAdminAction();
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, startDeleting] = useTransition();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState(detail.name);
  const [gradeLevel, setGradeLevel] = useState(
    String(detail.gradeLevel) as GradeLevel,
  );
  const isEmpty =
    detail.students.length === 0 &&
    detail.subjects.every((subject) => subject.teacherId === null);

  function handleOpenChange(shouldOpen: boolean) {
    setIsOpen(shouldOpen);
    setName(detail.name);
    setGradeLevel(String(detail.gradeLevel) as GradeLevel);
    setDeleteError(null);
    clearError();
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    runAction(
      () =>
        updateClassAction({
          classId: detail.id,
          name,
          gradeLevel: Number(gradeLevel),
        }),
      () => setIsOpen(false),
    );
  }

  function handleDelete() {
    startDeleting(async () => {
      const result = await deleteClassAction(detail.id);

      if (!result.ok) {
        setDeleteError(result.error ?? dictionary.common.actionFailed);

        return;
      }

      setIsOpen(false);
      router.push("/admin/classes");
    });
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="secondary">{copy.edit}</Button>
      </DialogTrigger>

      <DialogContent title={copy.edit} closeLabel={dictionary.common.close}>
        <form onSubmit={handleSubmit} className="space-y-6">
          <FormField id="class-name" label={copy.nameLabel}>
            <Input
              id="class-name"
              required
              maxLength={40}
              autoComplete="off"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </FormField>

          <GradeChoice value={gradeLevel} onChange={setGradeLevel} />

          {(errorMessage ?? deleteError) ? (
            <FormMessage tone="error">{errorMessage ?? deleteError}</FormMessage>
          ) : null}

          <Button type="submit" fullWidth disabled={isPending || isDeleting}>
            {dictionary.common.save}
          </Button>
        </form>

        <div className="mt-6 border-t border-border-default pt-5">
          {isEmpty ? (
            <ConfirmButton
              label={copy.delete}
              question={fillCopy(copy.deleteQuestion, { class: detail.name })}
              confirmLabel={copy.delete}
              cancelLabel={dictionary.common.cancel}
              disabled={isPending || isDeleting}
              onConfirm={handleDelete}
            />
          ) : (
            <Caption>{copy.deleteHint}</Caption>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
