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
} from "@/components/foundations";
import { createClassesAction } from "@/features/admin/class-actions";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { useAdminAction } from "../use-admin-action";
import { GradeChoice, type GradeLevel } from "./GradeChoice";

export function CreateClassesDialog() {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.classList;
  const { errorMessage, isPending, runAction, clearError } = useAdminAction();
  const [isOpen, setIsOpen] = useState(false);
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>("7");
  const [nameText, setNameText] = useState("");

  const names = nameText
    .split(/[,;\n]/)
    .map((name) => name.trim())
    .filter(Boolean);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    runAction(
      () => createClassesAction({ names, gradeLevel: Number(gradeLevel) }),
      () => {
        setNameText("");
        setIsOpen(false);
      },
    );
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(shouldOpen) => {
        setIsOpen(shouldOpen);
        clearError();
      }}
    >
      <DialogTrigger asChild>
        <Button>{copy.create}</Button>
      </DialogTrigger>

      <DialogContent
        title={copy.create}
        closeLabel={dictionary.common.close}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <GradeChoice value={gradeLevel} onChange={setGradeLevel} />

          <FormField
            id="class-names"
            label={copy.namesLabel}
            hint={copy.namesHint}
          >
            <Input
              id="class-names"
              required
              autoComplete="off"
              placeholder={`${gradeLevel}A, ${gradeLevel}B, ${gradeLevel}C`}
              value={nameText}
              onChange={(event) => setNameText(event.target.value)}
            />
          </FormField>

          {errorMessage ? (
            <FormMessage tone="error">{errorMessage}</FormMessage>
          ) : null}

          <Button
            type="submit"
            fullWidth
            disabled={isPending || names.length === 0}
          >
            {names.length > 1
              ? fillCopy(copy.createMany, { count: names.length })
              : copy.create}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
