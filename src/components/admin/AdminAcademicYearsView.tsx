"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import {
  Badge,
  Button,
  Card,
  CardTitle,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  FormField,
  FormMessage,
  Input,
  Kicker,
  Mono,
  PageTitle,
} from "@/components/foundations";
import {
  createAcademicYearAction,
  setActiveAcademicYearAction,
} from "@/features/admin/actions";
import type { AdminAcademicYearRow } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";

interface AdminAcademicYearsViewProps {
  academicYears: AdminAcademicYearRow[];
}

export function AdminAcademicYearsView({
  academicYears,
}: AdminAcademicYearsViewProps) {
  const router = useRouter();
  const { dictionary } = useLocale();
  const copy = dictionary.admin;
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [termName, setTermName] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleCreateTerm(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await createAcademicYearAction({
        name: termName,
        setActive: false,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to create term.");

        return;
      }

      setTermName("");
      setIsDialogOpen(false);
      router.refresh();
    });
  }

  function handleActivate(yearId: string) {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await setActiveAcademicYearAction(yearId);
      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to activate term.");

        return;
      }

      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-default pb-5">
        <div className="space-y-1">
          <Kicker>{copy.kicker}</Kicker>
          <PageTitle>{copy.academicYears}</PageTitle>
        </div>

        <Dialog
          open={isDialogOpen}
          onOpenChange={(open) => {
            setIsDialogOpen(open);
            setErrorMessage(null);
          }}
        >
          <DialogTrigger asChild>
            <Button variant="accent" size="sm">
              <Plus className="h-3.5 w-3.5" />
              <span>{copy.createTerm}</span>
            </Button>
          </DialogTrigger>

          <DialogContent
            title={copy.createTerm}
            closeLabel={dictionary.common.close}
          >
            <form onSubmit={handleCreateTerm} className="space-y-4">
              <FormField id="term-name" label={copy.nameColumn}>
                <Input
                  id="term-name"
                  required
                  value={termName}
                  onChange={(event) => setTermName(event.target.value)}
                  placeholder="2026/2027 - Semester 2"
                />
              </FormField>

              {errorMessage ? (
                <FormMessage tone="error">{errorMessage}</FormMessage>
              ) : null}

              <div className="flex justify-end gap-2 pt-1">
                <DialogClose asChild>
                  <Button variant="secondary" size="sm">
                    {dictionary.common.cancel}
                  </Button>
                </DialogClose>

                <Button
                  type="submit"
                  variant="accent"
                  size="sm"
                  disabled={isPending}
                >
                  {isPending
                    ? dictionary.common.loading
                    : dictionary.common.save}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </header>

      <div className="space-y-3">
        {academicYears.map((yearItem) => (
          <Card
            key={yearItem.id}
            accentTone={yearItem.isActive ? "green" : undefined}
            accentEdge="left"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <div className="space-y-1">
              <CardTitle>{yearItem.name}</CardTitle>
              <Mono>
                {yearItem.classCount} {copy.classes}
              </Mono>
            </div>

            <div className="flex items-center gap-2">
              <Badge tone={yearItem.isActive ? "green" : "neutral"}>
                {yearItem.isActive
                  ? dictionary.common.active
                  : dictionary.common.inactive}
              </Badge>

              {!yearItem.isActive ? (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={isPending}
                  onClick={() => handleActivate(yearItem.id)}
                >
                  {dictionary.common.active}
                </Button>
              ) : null}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
