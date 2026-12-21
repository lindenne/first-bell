import type {
  ExamOptionLetter,
  TeacherExamAttemptRow,
  TeacherExamQuestionItem,
} from "./types";

export const EXAM_OPTION_LETTERS: ExamOptionLetter[] = ["A", "B", "C", "D"];

/** Students who are stuck come first, then work that waits for the teacher. */
export const ATTEMPT_STATUS_ORDER: Array<TeacherExamAttemptRow["status"]> = [
  "locked",
  "pending_review",
  "in_progress",
  "graded",
  "not_started",
];

export function sortAttempts(
  attempts: TeacherExamAttemptRow[],
): TeacherExamAttemptRow[] {
  return ATTEMPT_STATUS_ORDER.flatMap((status) =>
    attempts.filter((attempt) => attempt.status === status),
  );
}

export function getAverageScore(
  attempts: TeacherExamAttemptRow[],
): number | null {
  const scores = attempts
    .map((attempt) => attempt.score)
    .filter((score) => score !== null);

  return scores.length > 0
    ? scores.reduce((sum, score) => sum + score, 0) / scores.length
    : null;
}

export function getOptionText(
  question: TeacherExamQuestionItem | undefined,
  letter: ExamOptionLetter,
): string {
  return question?.[`option${letter}`] ?? "";
}
