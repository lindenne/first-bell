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
import type { AdminAcademicYearRow } from "@/features/admin/types";
import {
  deleteAcademicYearAction,
  renameAcademicYearAction,
  setActiveAcademicYearAction,
} from "@/features/admin/year-actions";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { useAdminAction } from "../use-admin-action";

interface YearSettingsProps {
  year: AdminAcademicYearRow;
  activeYearName: string;
  onDone: () => void;
}

export function YearSettings({
  year,
  activeYearName,
  onDone,
}: YearSettingsProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.yearList;
  const { errorMessage, isPending, runAction } = useAdminAction();
  const [name, setName] = useState(year.name);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    runAction(
      () => renameAcademicYearAction({ academicYearId: year.id, name }),
      onDone,
    );
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-6">
        <FormField id="year-name" label={copy.nameLabel}>
          <Input
            id="year-name"
            required
            minLength={3}
            maxLength={80}
            autoComplete="off"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </FormField>

        {errorMessage ? (
          <FormMessage tone="error">{errorMessage}</FormMessage>
        ) : null}

        <Button type="submit" fullWidth disabled={isPending}>
          {dictionary.common.save}
        </Button>
      </form>

      {year.isActive ? null : (
        <div className="space-y-5 border-t border-border-default pt-5">
          <ConfirmButton
            label={copy.activate}
            question={fillCopy(copy.activateQuestion, {
              next: year.name,
              current: activeYearName,
            })}
            confirmLabel={copy.activateConfirm}
            cancelLabel={dictionary.common.cancel}
            tone="inherit"
            disabled={isPending}
            onConfirm={() =>
              runAction(() => setActiveAcademicYearAction(year.id), onDone)
            }
          />

          {year.canDelete ? (
            <ConfirmButton
              label={copy.delete}
              question={fillCopy(copy.deleteQuestion, {
                year: year.name,
                count: year.classCount,
              })}
              confirmLabel={copy.delete}
              cancelLabel={dictionary.common.cancel}
              disabled={isPending}
              onConfirm={() =>
                runAction(() => deleteAcademicYearAction(year.id), onDone)
              }
            />
          ) : (
            <Caption className="block">{copy.deleteHint}</Caption>
          )}
        </div>
      )}
    </div>
  );
}
