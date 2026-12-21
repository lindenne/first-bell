"use client";

import { useState, type SubmitEvent } from "react";
import {
  Button,
  Caption,
  CheckRow,
  Dialog,
  DialogContent,
  DialogTrigger,
  FormField,
  FormMessage,
  Notice,
  RowList,
  Select,
} from "@/components/foundations";
import type { AdminUserDetail } from "@/features/admin/types";
import { assignTeacherAction } from "@/features/admin/user-actions";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { useAdminAction } from "../use-admin-action";

interface AssignLessonsDialogProps {
  user: AdminUserDetail;
}

/** One subject, any number of classes. Shows who would be replaced. */
export function AssignLessonsDialog({ user }: AssignLessonsDialogProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.people;
  const { errorMessage, isPending, runAction, clearError } = useAdminAction();
  const [isOpen, setIsOpen] = useState(false);
  const [subjectId, setSubjectId] = useState("");
  const [classIds, setClassIds] = useState<string[]>([]);

  const lessonsOfSubject = user.lessons.filter(
    (lesson) => lesson.subjectId === subjectId,
  );

  function openWithFirstSubject(shouldOpen: boolean) {
    const taughtSubjectId = user.lessons.find(
      (lesson) => lesson.teacherId === user.id,
    )?.subjectId;

    setIsOpen(shouldOpen);
    setSubjectId(taughtSubjectId ?? user.subjects[0]?.id ?? "");
    setClassIds([]);
    clearError();
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    runAction(
      () => assignTeacherAction({ teacherId: user.id, subjectId, classIds }),
      () => setIsOpen(false),
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={openWithFirstSubject}>
      <DialogTrigger asChild>
        <Button>{copy.addLessons}</Button>
      </DialogTrigger>

      <DialogContent
        title={copy.addLessons}
        description={user.fullName}
        closeLabel={dictionary.common.close}
      >
        {user.subjects.length === 0 || user.classes.length === 0 ? (
          <Notice>{copy.needsClasses}</Notice>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <FormField id="lesson-subject" label={copy.subjectLabel}>
              <Select
                id="lesson-subject"
                value={subjectId}
                onChange={(event) => {
                  setSubjectId(event.target.value);
                  setClassIds([]);
                }}
              >
                {user.subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </Select>
            </FormField>

            <div className="max-h-[40vh] overflow-y-auto">
              <RowList>
                {user.classes.map((schoolClass) => {
                  const lesson = lessonsOfSubject.find(
                    (candidate) => candidate.classId === schoolClass.id,
                  );
                  const isOwn = lesson?.teacherId === user.id;

                  return (
                    <li key={schoolClass.id}>
                      <CheckRow
                        checked={isOwn || classIds.includes(schoolClass.id)}
                        disabled={isOwn}
                        onChange={(isChecked) =>
                          setClassIds((current) =>
                            isChecked
                              ? [...current, schoolClass.id]
                              : current.filter(
                                  (classId) => classId !== schoolClass.id,
                                ),
                          )
                        }
                      >
                        <Caption tone="primary" emphasis>
                          {schoolClass.name}
                        </Caption>

                        {lesson ? (
                          <Caption>
                            {isOwn
                              ? copy.alreadyTeaches
                              : fillCopy(copy.replaces, {
                                  name: lesson.teacherName,
                                })}
                          </Caption>
                        ) : null}
                      </CheckRow>
                    </li>
                  );
                })}
              </RowList>
            </div>

            {errorMessage ? (
              <FormMessage tone="error">{errorMessage}</FormMessage>
            ) : null}

            <Button
              type="submit"
              fullWidth
              disabled={isPending || classIds.length === 0}
            >
              {classIds.length === 0
                ? copy.chooseClasses
                : fillCopy(copy.saveLessons, { count: classIds.length })}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
