"use client";

import { useState, type SubmitEvent } from "react";
import {
  Button,
  Caption,
  FormField,
  FormMessage,
  Input,
  Select,
} from "@/components/foundations";
import type { YearCopyScope } from "@/features/admin/copy-year";
import { createAcademicYearAction } from "@/features/admin/year-actions";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { useAdminAction } from "../use-admin-action";

const COPY_CHOICES = ["everything", "teachers", "nothing"] as const;

interface CreateYearFormProps {
  activeYearName: string | null;
  onDone: () => void;
}

export function CreateYearForm({
  activeYearName,
  onDone,
}: CreateYearFormProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.yearList;
  const { errorMessage, isPending, runAction } = useAdminAction();
  const [name, setName] = useState("");
  const [copyChoice, setCopyChoice] = useState<YearCopyScope | "nothing">(
    "everything",
  );

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    runAction(
      () => createAcademicYearAction({ name, copy: copyChoice }),
      onDone,
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <FormField id="year-name" label={copy.nameLabel}>
        <Input
          id="year-name"
          required
          minLength={3}
          maxLength={80}
          autoComplete="off"
          placeholder={copy.namePlaceholder}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </FormField>

      {activeYearName ? (
        <FormField
          id="year-copy"
          label={fillCopy(copy.copyLabel, { year: activeYearName })}
          hint={copy.copyHints[copyChoice]}
        >
          <Select
            id="year-copy"
            value={copyChoice}
            onChange={(event) =>
              setCopyChoice(event.target.value as YearCopyScope | "nothing")
            }
          >
            {COPY_CHOICES.map((choice) => (
              <option key={choice} value={choice}>
                {copy.copyChoices[choice]}
              </option>
            ))}
          </Select>
        </FormField>
      ) : null}

      {errorMessage ? (
        <FormMessage tone="error">{errorMessage}</FormMessage>
      ) : null}

      <Button type="submit" fullWidth disabled={isPending}>
        {dictionary.common.save}
      </Button>

      {activeYearName ? (
        <Caption className="block">{copy.notActiveYet}</Caption>
      ) : null}
    </form>
  );
}
