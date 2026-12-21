"use client";

import { ButtonLink } from "@/components/foundations";
import { PanelText, WallPanel } from "@/components/home/WallPanel";
import type { StudentExamListItem } from "@/features/exams/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface ExamPanelProps {
  exam: StudentExamListItem;
}

export function ExamPanel({ exam }: ExamPanelProps) {
  const copy = useLocale().dictionary.student.home;
  const isRunning = exam.status === "in_progress";

  return (
    <WallPanel>
      <PanelText
        lead={isRunning ? copy.examResumeTitle : copy.examReady}
        title={exam.title}
        detail={fillCopy(copy.examReadyDetail, {
          subject: exam.subjectName,
          questions: exam.questionCount,
          minutes: exam.durationMinutes,
        })}
      >
        <div className="pt-4">
          <ButtonLink href={`/student/exams/${exam.examId}`} variant="light">
            {isRunning ? copy.resumeExam : copy.startExam}
          </ButtonLink>
        </div>
      </PanelText>
    </WallPanel>
  );
}
