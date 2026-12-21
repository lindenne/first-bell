"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import {
  ActionLink,
  Badge,
  Body,
  Button,
  Card,
  DataTable,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  FilterPills,
  FormField,
  FormMessage,
  Input,
  Kicker,
  Mono,
  PageTitle,
  TableBody,
  TableCell,
  TableEmptyRow,
  TableHead,
  TableHeaderCell,
  TableRow,
  TableToolbar,
} from "@/components/foundations";
import { createClassAction } from "@/features/admin/actions";
import type { AdminClassRow } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";

interface AdminClassesViewProps {
  classes: AdminClassRow[];
}

export function AdminClassesView({ classes }: AdminClassesViewProps) {
  const router = useRouter();
  const { dictionary } = useLocale();
  const copy = dictionary.admin;
  const [selectedGrade, setSelectedGrade] = useState<number | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [className, setClassName] = useState("");
  const [gradeLevel, setGradeLevel] = useState("7");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredClasses = classes.filter((schoolClass) => {
    const matchesGrade =
      selectedGrade === "all" || schoolClass.gradeLevel === selectedGrade;
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const matchesSearch =
      normalizedQuery.length === 0 ||
      schoolClass.name.toLowerCase().includes(normalizedQuery) ||
      (schoolClass.homeroomTeacherName ?? "")
        .toLowerCase()
        .includes(normalizedQuery);

    return matchesGrade && matchesSearch;
  });

  function handleCreateClass(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await createClassAction({
        name: className,
        gradeLevel: Number(gradeLevel),
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to create class.");

        return;
      }

      setClassName("");
      setGradeLevel("7");
      setIsDialogOpen(false);
      router.refresh();
    });
  }

  const gradeOptions: Array<{ value: number | "all"; label: string }> = [
    { value: "all", label: copy.gradeFilterAll },
    { value: 7, label: `${copy.gradePrefix} 7` },
    { value: 8, label: `${copy.gradePrefix} 8` },
    { value: 9, label: `${copy.gradePrefix} 9` },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-default pb-5">
        <div className="space-y-1">
          <Kicker>{copy.kicker}</Kicker>
          <PageTitle>{copy.classes}</PageTitle>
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
              <span>{copy.createClass}</span>
            </Button>
          </DialogTrigger>

          <DialogContent
            title={copy.createClass}
            closeLabel={dictionary.common.close}
          >
            <form onSubmit={handleCreateClass} className="space-y-4">
              <FormField id="class-name" label={copy.classColumn}>
                <Input
                  id="class-name"
                  required
                  value={className}
                  onChange={(event) => setClassName(event.target.value)}
                  placeholder="e.g. 8A"
                />
              </FormField>

              <FormField id="class-grade" label={copy.gradePrefix}>
                <Input
                  id="class-grade"
                  type="number"
                  required
                  min={7}
                  max={9}
                  value={gradeLevel}
                  onChange={(event) => setGradeLevel(event.target.value)}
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
        <TableToolbar>
          <FilterPills
            options={gradeOptions}
            value={selectedGrade}
            onChange={setSelectedGrade}
          />

          <Input
            type="search"
            compact
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder={dictionary.common.searchPlaceholder}
            className="w-full sm:w-60"
          />
        </TableToolbar>

        <DataTable>
          <TableHead>
            <TableHeaderCell>{copy.classColumn}</TableHeaderCell>
            <TableHeaderCell>{copy.homeroomColumn}</TableHeaderCell>
            <TableHeaderCell>{copy.studentsColumn}</TableHeaderCell>
            <TableHeaderCell>{copy.subjectsColumn}</TableHeaderCell>
            <TableHeaderCell align="right">{copy.actionColumn}</TableHeaderCell>
          </TableHead>

          <TableBody>
            {filteredClasses.length === 0 ? (
              <TableEmptyRow colSpan={5} message={dictionary.common.noData} />
            ) : (
              filteredClasses.map((schoolClass) => {
                const isFullyMapped =
                  schoolClass.totalSubjectsCount > 0 &&
                  schoolClass.mappedSubjectsCount >=
                    schoolClass.totalSubjectsCount;

                return (
                  <TableRow key={schoolClass.id}>
                    <TableCell>
                      <Mono emphasis>{schoolClass.name}</Mono>
                    </TableCell>

                    <TableCell>
                      <Body>
                        {schoolClass.homeroomTeacherName ?? copy.unassigned}
                      </Body>
                    </TableCell>

                    <TableCell>
                      <Mono>{schoolClass.studentCount}</Mono>
                    </TableCell>

                    <TableCell>
                      <Badge tone={isFullyMapped ? "green" : "orange"}>
                        {schoolClass.mappedSubjectsCount} /{" "}
                        {schoolClass.totalSubjectsCount}
                      </Badge>
                    </TableCell>

                    <TableCell align="right">
                      <ActionLink
                        href={`/admin/classes/${schoolClass.id}`}
                        showArrow
                      >
                        {copy.manage}
                      </ActionLink>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </DataTable>
      </Card>
    </div>
  );
}
