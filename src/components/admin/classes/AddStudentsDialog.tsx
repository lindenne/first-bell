"use client";

import { useState } from "react";
import {
  Button,
  Caption,
  CheckRow,
  Dialog,
  DialogContent,
  DialogTrigger,
  FilterRow,
  FormMessage,
  Input,
  Notice,
  RowList,
  TextButton,
} from "@/components/foundations";
import { addStudentsToClassAction } from "@/features/admin/class-actions";
import type { AdminClassDetail } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { useAdminAction } from "../use-admin-action";

type StudentGroup = "withoutClass" | "everyone";

interface AddStudentsDialogProps {
  detail: AdminClassDetail;
}

export function AddStudentsDialog({ detail }: AddStudentsDialogProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.classPage;
  const { errorMessage, isPending, runAction, clearError } = useAdminAction();
  const [isOpen, setIsOpen] = useState(false);
  const [chosenGroup, setChosenGroup] = useState<StudentGroup | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const students = detail.otherStudents;
  const withoutClass = students.filter((student) => !student.className);
  const group =
    chosenGroup ?? (withoutClass.length > 0 ? "withoutClass" : "everyone");
  const searchText = searchQuery.trim().toLowerCase();
  const visibleStudents = (
    group === "withoutClass" ? withoutClass : students
  ).filter((student) =>
    `${student.fullName} ${student.username} ${student.className ?? ""}`
      .toLowerCase()
      .includes(searchText),
  );
  const visibleIds = visibleStudents.map((student) => student.id);
  const areAllSelected =
    visibleIds.length > 0 &&
    visibleIds.every((studentId) => selectedIds.includes(studentId));
  const movingStudents = students.filter(
    (student) => student.className && selectedIds.includes(student.id),
  );

  function handleOpenChange(shouldOpen: boolean) {
    setIsOpen(shouldOpen);
    setChosenGroup(null);
    setSearchQuery("");
    setSelectedIds([]);
    clearError();
  }

  function setSelected(studentIds: string[], isSelected: boolean) {
    setSelectedIds((current) => {
      const otherIds = current.filter(
        (studentId) => !studentIds.includes(studentId),
      );

      return isSelected ? [...otherIds, ...studentIds] : otherIds;
    });
  }

  function handleAdd() {
    runAction(
      () =>
        addStudentsToClassAction({
          classId: detail.id,
          studentIds: selectedIds,
        }),
      () => handleOpenChange(false),
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>{copy.addStudents}</Button>
      </DialogTrigger>

      <DialogContent
        size="lg"
        title={fillCopy(copy.addStudentsTitle, { class: detail.name })}
        closeLabel={dictionary.common.close}
      >
        <div className="space-y-4">
          <FilterRow
            label={copy.addStudents}
            options={[
              {
                value: "withoutClass",
                label: copy.withoutClass,
                count: withoutClass.length,
              },
              {
                value: "everyone",
                label: copy.everyone,
                count: students.length,
              },
            ]}
            value={group}
            onChange={setChosenGroup}
          />

          <Input
            type="search"
            aria-label={copy.searchStudents}
            placeholder={copy.searchStudents}
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />

          {visibleStudents.length === 0 ? (
            <Notice>
              {searchText ? dictionary.admin.noMatch : copy.nobodyLeft}
            </Notice>
          ) : (
            <>
              <TextButton
                onClick={() => setSelected(visibleIds, !areAllSelected)}
              >
                {areAllSelected
                  ? copy.selectNone
                  : fillCopy(copy.selectAll, { count: visibleIds.length })}
              </TextButton>

              <div className="max-h-[40vh] overflow-y-auto">
                <RowList>
                  {visibleStudents.map((student) => (
                    <li key={student.id}>
                      <CheckRow
                        checked={selectedIds.includes(student.id)}
                        onChange={(isSelected) =>
                          setSelected([student.id], isSelected)
                        }
                      >
                        <Caption tone="primary" emphasis className="min-w-0">
                          {student.fullName}
                        </Caption>

                        <Caption>
                          {student.className
                            ? fillCopy(copy.nowIn, { class: student.className })
                            : student.username}
                        </Caption>
                      </CheckRow>
                    </li>
                  ))}
                </RowList>
              </div>
            </>
          )}

          {movingStudents.length > 0 ? (
            <Caption tone="primary" role="status" className="block">
              {movingStudents.length === 1
                ? fillCopy(copy.moveOne, {
                    name: movingStudents[0].fullName,
                    from: movingStudents[0].className ?? "",
                    to: detail.name,
                  })
                : fillCopy(copy.moveMany, {
                    count: movingStudents.length,
                    to: detail.name,
                  })}
            </Caption>
          ) : null}

          {errorMessage ? (
            <FormMessage tone="error">{errorMessage}</FormMessage>
          ) : null}

          <Button
            fullWidth
            disabled={isPending || selectedIds.length === 0}
            onClick={handleAdd}
          >
            {selectedIds.length === 0
              ? copy.chooseStudents
              : fillCopy(
                  movingStudents.length > 0 ? copy.addAndMove : copy.addCount,
                  { count: selectedIds.length },
                )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
