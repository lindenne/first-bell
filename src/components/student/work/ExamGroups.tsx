"use client";

import { Notice, RowList, SectionTitle } from "@/components/foundations";
import type { StudentExamListItem } from "@/features/exams/types";
import { groupExams } from "@/features/student/work";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { ExamRow } from "./ExamRow";

interface ExamGroupsProps {
  exams: StudentExamListItem[];
  now: Date | null;
  showSubject?: boolean;
}

export function ExamGroups({
  exams,
  now,
  showSubject = true,
}: ExamGroupsProps) {
  const { home, work } = useLocale().dictionary.student;

  if (exams.length === 0) {
    return <Notice>{work.noExams}</Notice>;
  }

  // Which group an exam belongs to depends on the time, so wait for the clock.
  if (!now) {
    return null;
  }

  const { open, upcoming, finished } = groupExams(exams, now);
  const groups = [
    { title: work.examsOpen, exams: open },
    { title: work.examsUpcoming, exams: upcoming },
    { title: work.examsFinished, exams: finished },
  ].filter((group) => group.exams.length > 0);

  return (
    <div className="space-y-10">
      {groups.map((group) => (
        <section key={group.title} className="space-y-4">
          <SectionTitle>{group.title}</SectionTitle>

          <RowList>
            {group.exams.map((exam) => (
              <ExamRow
                key={exam.examId}
                exam={exam}
                now={now}
                detail={fillCopy(
                  showSubject ? home.examReadyDetail : work.examDetail,
                  {
                    subject: exam.subjectName,
                    questions: exam.questionCount,
                    minutes: exam.durationMinutes,
                  },
                )}
              />
            ))}
          </RowList>
        </section>
      ))}
    </div>
  );
}
