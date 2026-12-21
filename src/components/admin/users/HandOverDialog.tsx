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
  RowList,
  Select,
} from "@/components/foundations";
import type { AdminLesson, AdminUserDetail } from "@/features/admin/types";
import { handOverLessonsAction } from "@/features/admin/user-actions";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { useAdminAction } from "../use-admin-action";

interface HandOverDialogProps {
  user: AdminUserDetail;
  lessons: AdminLesson[];
}

function getLessonKey(lesson: AdminLesson): string {
  return `${lesson.classId} ${lesson.subjectId}`;
}

/** Starts with nothing ticked, so one lesson can move without the others. */
export function HandOverDialog({ user, lessons }: HandOverDialogProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.people;
  const { errorMessage, isPending, runAction, clearError } = useAdminAction();
  const [isOpen, setIsOpen] = useState(false);
  const [newTeacherId, setNewTeacherId] = useState("");
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);

  function handleOpenChange(shouldOpen: boolean) {
    setIsOpen(shouldOpen);
    setNewTeacherId("");
    setSelectedKeys([]);
    clearError();
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    runAction(
      () =>
        handOverLessonsAction({
          teacherId: user.id,
          newTeacherId,
          lessons: lessons
            .filter((lesson) => selectedKeys.includes(getLessonKey(lesson)))
            .map(({ classId, subjectId }) => ({ classId, subjectId })),
        }),
      () => handleOpenChange(false),
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="secondary">{copy.handOver}</Button>
      </DialogTrigger>

      <DialogContent
        title={copy.handOver}
        description={copy.handOverHint}
        closeLabel={dictionary.common.close}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="max-h-[40vh] overflow-y-auto">
            <RowList>
              <li>
                <CheckRow
                  checked={selectedKeys.length === lessons.length}
                  onChange={(isChecked) =>
                    setSelectedKeys(isChecked ? lessons.map(getLessonKey) : [])
                  }
                >
                  <Caption tone="primary">{copy.allLessons}</Caption>
                </CheckRow>
              </li>

              {lessons.map((lesson) => {
                const lessonKey = getLessonKey(lesson);

                return (
                  <li key={lessonKey}>
                    <CheckRow
                      checked={selectedKeys.includes(lessonKey)}
                      onChange={(isChecked) =>
                        setSelectedKeys((current) =>
                          isChecked
                            ? [...current, lessonKey]
                            : current.filter((key) => key !== lessonKey),
                        )
                      }
                    >
                      <Caption tone="primary" emphasis>
                        {lesson.className} {lesson.subjectName}
                      </Caption>
                    </CheckRow>
                  </li>
                );
              })}
            </RowList>
          </div>

          <FormField id="new-teacher" label={copy.newTeacher}>
            <Select
              id="new-teacher"
              required
              value={newTeacherId}
              onChange={(event) => setNewTeacherId(event.target.value)}
            >
              <option value="" disabled>
                {copy.chooseTeacher}
              </option>

              {user.otherTeachers.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.name}
                </option>
              ))}
            </Select>
          </FormField>

          {errorMessage ? (
            <FormMessage tone="error">{errorMessage}</FormMessage>
          ) : null}

          <Button
            type="submit"
            fullWidth
            disabled={isPending || selectedKeys.length === 0 || !newTeacherId}
          >
            {selectedKeys.length === 0
              ? copy.chooseLessons
              : fillCopy(copy.handOverCount, { count: selectedKeys.length })}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
