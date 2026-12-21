"use client";

import {
  Caption,
  Notice,
  RowList,
  SectionTitle,
  TextLink,
} from "@/components/foundations";
import type { AdminUserDetail } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { AssignLessonsDialog } from "./AssignLessonsDialog";
import { HandOverDialog } from "./HandOverDialog";

interface TeacherLessonsProps {
  user: AdminUserDetail;
}

export function TeacherLessons({ user }: TeacherLessonsProps) {
  const copy = useLocale().dictionary.admin.people;
  const ownLessons = user.lessons.filter(
    (lesson) => lesson.teacherId === user.id,
  );
  const taughtSubjects = user.subjects.filter((subject) =>
    ownLessons.some((lesson) => lesson.subjectId === subject.id),
  );

  return (
    <section className="space-y-5">
      <SectionTitle>{copy.lessonsTitle}</SectionTitle>

      {ownLessons.length === 0 ? (
        <Notice>{copy.lessonsEmpty}</Notice>
      ) : (
        <RowList>
          {taughtSubjects.map((subject) => (
            <li
              key={subject.id}
              className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4"
            >
              <Caption tone="primary" emphasis>
                {subject.name}
              </Caption>

              <span className="flex flex-wrap gap-x-5 gap-y-1">
                {ownLessons
                  .filter((lesson) => lesson.subjectId === subject.id)
                  .map((lesson) => (
                    <TextLink
                      key={lesson.classId}
                      href={`/admin/classes/${lesson.classId}`}
                    >
                      {lesson.className}
                    </TextLink>
                  ))}
              </span>
            </li>
          ))}
        </RowList>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {user.isActive ? <AssignLessonsDialog user={user} /> : null}

        {ownLessons.length > 0 ? (
          <HandOverDialog user={user} lessons={ownLessons} />
        ) : null}
      </div>
    </section>
  );
}
