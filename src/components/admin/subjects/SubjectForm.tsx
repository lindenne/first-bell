"use client";

import { useState, type SubmitEvent } from "react";
import {
  Button,
  Caption,
  ConfirmButton,
  FormField,
  FormMessage,
  Input,
} from "@/components/foundations";
import {
  deleteSubjectAction,
  saveSubjectAction,
} from "@/features/admin/subject-actions";
import type { AdminSubjectRow } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { useAdminAction } from "../use-admin-action";

interface SubjectFormProps {
  /** Left out for a new subject. */
  subject?: AdminSubjectRow;
  onDone: () => void;
}

export function SubjectForm({ subject, onDone }: SubjectFormProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.subjectList;
  const { errorMessage, isPending, runAction } = useAdminAction();
  const [name, setName] = useState(subject?.name ?? "");
  const [code, setCode] = useState(subject?.code ?? "");

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    runAction(
      () => saveSubjectAction({ subjectId: subject?.id, name, code }),
      onDone,
    );
  }

  return (
    <div>
      <form onSubmit={handleSubmit} className="space-y-6">
        <FormField id="subject-name" label={copy.nameLabel}>
          <Input
            id="subject-name"
            required
            minLength={2}
            maxLength={100}
            autoComplete="off"
            placeholder={copy.namePlaceholder}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </FormField>

        <FormField
          id="subject-code"
          label={copy.codeLabel}
          hint={copy.codeHint}
        >
          <Input
            id="subject-code"
            required
            minLength={2}
            maxLength={20}
            autoComplete="off"
            value={code}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
          />
        </FormField>

        {errorMessage ? (
          <FormMessage tone="error">{errorMessage}</FormMessage>
        ) : null}

        <Button type="submit" fullWidth disabled={isPending}>
          {dictionary.common.save}
        </Button>
      </form>

      {subject ? (
        <div className="mt-6 border-t border-border-default pt-5">
          {subject.canDelete ? (
            <ConfirmButton
              label={copy.delete}
              question={fillCopy(copy.deleteQuestion, { name: subject.name })}
              confirmLabel={copy.delete}
              cancelLabel={dictionary.common.cancel}
              disabled={isPending}
              onConfirm={() =>
                runAction(() => deleteSubjectAction(subject.id), onDone)
              }
            />
          ) : (
            <Caption>{copy.deleteHint}</Caption>
          )}
        </div>
      ) : null}
    </div>
  );
}
