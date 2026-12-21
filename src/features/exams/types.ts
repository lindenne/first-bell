export type ExamQuestionType = "multiple_choice" | "essay";
export type ExamOptionLetter = "A" | "B" | "C" | "D";
export type ExamGradingStatus = "in_progress" | "pending_review" | "graded";

export interface ExamSettings {
  title: string;
  description: string;
  durationMinutes: number;
  startsAt: string | null;
  endsAt: string | null;
  shuffleQuestions: boolean;
  showScoreImmediately: boolean;
}

export interface ExamSummaryItem {
  examId: string;
  classSubjectId: string;
  className: string;
  subjectCode: string;
  subjectName: string;
  title: string;
  durationMinutes: number;
  startsAt: string | null;
  endsAt: string | null;
  questionCount: number;
  totalPoints: number;
  isPublished: boolean;
  submittedCount: number;
  inProgressCount: number;
  lockedCount: number;
  pendingReviewCount: number;
  totalStudents: number;
}

export interface TeacherExamQuestionItem {
  id: string;
  orderIndex: number;
  type: ExamQuestionType;
  prompt: string;
  optionA: string | null;
  optionB: string | null;
  optionC: string | null;
  optionD: string | null;
  correctOption: ExamOptionLetter | null;
  points: number;
}

export interface TeacherExamAnswerReviewItem {
  questionId: string;
  type: ExamQuestionType;
  prompt: string;
  maxPoints: number;
  selectedOption: ExamOptionLetter | null;
  correctOption: ExamOptionLetter | null;
  essayText: string | null;
  awardedPoints: number | null;
  teacherFeedback: string | null;
}

export interface TeacherExamAttemptRow {
  studentId: string;
  studentName: string;
  studentUsername: string;
  attemptId: string | null;
  status: "not_started" | "in_progress" | "locked" | "pending_review" | "graded";
  startedAt: string | null;
  submittedAt: string | null;
  isLocked: boolean;
  violationCount: number;
  lastViolationReason: string | null;
  answeredCount: number;
  earnedPoints: number | null;
  maxPoints: number | null;
  score: number | null;
  answers: TeacherExamAnswerReviewItem[];
}

export interface TeacherExamDetail {
  examId: string;
  classSubjectId: string;
  className: string;
  subjectCode: string;
  subjectName: string;
  title: string;
  description: string;
  durationMinutes: number;
  startsAt: string | null;
  endsAt: string | null;
  shuffleQuestions: boolean;
  showScoreImmediately: boolean;
  isPublished: boolean;
  totalPoints: number;
  hasEssayQuestions: boolean;
  questions: TeacherExamQuestionItem[];
  attempts: TeacherExamAttemptRow[];
}

export interface StudentExamListItem {
  examId: string;
  classSubjectId: string;
  subjectCode: string;
  subjectName: string;
  title: string;
  durationMinutes: number;
  startsAt: string | null;
  endsAt: string | null;
  questionCount: number;
  status: "not_started" | "in_progress" | "locked" | "pending_review" | "graded";
  score: number | null;
  showScoreImmediately: boolean;
}

export interface StudentExamOptionView {
  letter: ExamOptionLetter;
  text: string;
}

export interface StudentExamQuestionView {
  id: string;
  type: ExamQuestionType;
  prompt: string;
  points: number;
  options: StudentExamOptionView[];
}

export interface StudentExamAttempt {
  attemptId: string;
  startedAt: string;
  expiresAt: string;
  submittedAt: string | null;
  isLocked: boolean;
  violationCount: number;
  lastViolationReason: string | null;
  gradingStatus: ExamGradingStatus;
  earnedPoints: number | null;
  maxPoints: number | null;
  score: number | null;
}

export interface StudentExamRunnerData {
  examId: string;
  classSubjectId: string;
  className: string;
  subjectCode: string;
  subjectName: string;
  title: string;
  description: string;
  durationMinutes: number;
  startsAt: string | null;
  endsAt: string | null;
  showScoreImmediately: boolean;
  questionCount: number;
  totalPoints: number;
  hasEssayQuestions: boolean;
  serverNowIso: string;
  attempt: StudentExamAttempt | null;
  questions: StudentExamQuestionView[];
  savedAnswers: Record<
    string,
    {
      selectedOption: ExamOptionLetter | null;
      essayText: string;
    }
  >;
}
