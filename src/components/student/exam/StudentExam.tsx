"use client";

import type { StudentExamRunnerData } from "@/features/exams/types";
import { ExamResult } from "./ExamResult";
import { ExamSession } from "./ExamSession";
import { ExamStart } from "./ExamStart";

interface StudentExamProps {
  data: StudentExamRunnerData;
}

export function StudentExam({ data }: StudentExamProps) {
  const { attempt } = data;

  if (!attempt) {
    return <ExamStart data={data} />;
  }

  if (attempt.submittedAt) {
    return <ExamResult data={data} attempt={attempt} />;
  }

  // The server holds questions back while locked. Start over once they arrive,
  // otherwise the answers saved earlier would show as empty.
  const hasQuestions = data.questions.length > 0;

  return (
    <ExamSession
      key={`${attempt.attemptId}:${hasQuestions}`}
      data={data}
      attempt={attempt}
    />
  );
}
