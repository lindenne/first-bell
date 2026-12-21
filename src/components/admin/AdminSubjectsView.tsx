"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import {
  Badge,
  Body,
  Button,
  Card,
  DataTable,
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
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/foundations";
import { createSubjectAction } from "@/features/admin/actions";
import type { AdminSubjectRow } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";

interface AdminSubjectsViewProps {
  subjects: AdminSubjectRow[];
}

export function AdminSubjectsView({ subjects }: AdminSubjectsViewProps) {
  const router = useRouter();
  const { dictionary } = useLocale();
  const copy = dictionary.admin;
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [subjectCode, setSubjectCode] = useState("");
  const [subjectName, setSubjectName] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleCreateSubject(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await createSubjectAction({
        code: subjectCode,
        name: subjectName,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to add subject.");

        return;
      }

      setSubjectCode("");
      setSubjectName("");
      setIsDialogOpen(false);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-default pb-5">
        <div className="space-y-1">
          <Kicker>{copy.kicker}</Kicker>
          <PageTitle>{copy.subjects}</PageTitle>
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
              <span>{copy.addSubject}</span>
            </Button>
          </DialogTrigger>

          <DialogContent
            title={copy.addSubject}
            closeLabel={dictionary.common.close}
          >
            <form onSubmit={handleCreateSubject} className="space-y-4">
              <FormField id="subject-code" label={copy.codeColumn}>
                <Input
                  id="subject-code"
                  required
                  value={subjectCode}
                  onChange={(event) => setSubjectCode(event.target.value)}
                  placeholder="e.g. IPS"
                />
              </FormField>

              <FormField id="subject-name" label={copy.nameColumn}>
                <Input
                  id="subject-name"
                  required
                  value={subjectName}
                  onChange={(event) => setSubjectName(event.target.value)}
                  placeholder="Social Studies (IPS)"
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

      <Card padded={false} className="overflow-hidden">
        <DataTable>
          <TableHead subtle>
            <TableHeaderCell>{copy.codeColumn}</TableHeaderCell>
            <TableHeaderCell>{copy.nameColumn}</TableHeaderCell>
            <TableHeaderCell>{copy.classes}</TableHeaderCell>
          </TableHead>

          <TableBody>
            {subjects.map((subject) => (
              <TableRow key={subject.id}>
                <TableCell>
                  <Mono emphasis>{subject.code}</Mono>
                </TableCell>

                <TableCell>
                  <Body>{subject.name}</Body>
                </TableCell>

                <TableCell>
                  <Badge tone="blue">{subject.assignedClassesCount}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </DataTable>
      </Card>
    </div>
  );
}
