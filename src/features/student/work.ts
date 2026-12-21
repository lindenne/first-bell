import type { StudentExamListItem } from "@/features/exams/types";
import type { StudentTaskSummary } from "./types";

function getDueTime(task: StudentTaskSummary): number {
  return task.dueAt?.getTime() ?? Infinity;
}

export function isTaskLate(task: StudentTaskSummary, now: Date): boolean {
  return getDueTime(task) < now.getTime();
}

/**
 * What is due next comes first, because it can still be on time. Late work
 * follows, newest first, so old tasks never push today's work off the screen.
 */
export function sortTasksByUrgency(
  tasks: StudentTaskSummary[],
  now: Date,
): StudentTaskSummary[] {
  const upcomingTasks = tasks
    .filter((task) => !isTaskLate(task, now))
    .sort((firstTask, secondTask) => {
      const firstTime = getDueTime(firstTask);
      const secondTime = getDueTime(secondTask);

      return firstTime === secondTime ? 0 : firstTime - secondTime;
    });
  const lateTasks = tasks
    .filter((task) => isTaskLate(task, now))
    .sort(
      (firstTask, secondTask) => getDueTime(secondTask) - getDueTime(firstTask),
    );

  return [...upcomingTasks, ...lateTasks];
}

/** Whether a student can enter an exam at this moment. */
export function isExamOpen(exam: StudentExamListItem, now: Date): boolean {
  if (exam.status === "in_progress") {
    return true;
  }

  const hasStarted = !exam.startsAt || new Date(exam.startsAt) <= now;
  const hasEnded = exam.endsAt !== null && new Date(exam.endsAt) <= now;

  return exam.status === "not_started" && hasStarted && !hasEnded;
}

/** The exam to put in front of everything else, one already running first. */
export function getExamForNow(
  exams: StudentExamListItem[],
  now: Date,
): StudentExamListItem | null {
  const openExams = exams.filter((exam) => isExamOpen(exam, now));

  return (
    openExams.find((exam) => exam.status === "in_progress") ??
    openExams[0] ??
    null
  );
}

export function isExamUpcoming(exam: StudentExamListItem, now: Date): boolean {
  return (
    exam.status === "not_started" &&
    exam.startsAt !== null &&
    new Date(exam.startsAt) > now
  );
}

export function isExamMissed(exam: StudentExamListItem, now: Date): boolean {
  return (
    exam.status === "not_started" &&
    exam.endsAt !== null &&
    new Date(exam.endsAt) <= now
  );
}

interface ExamGroups {
  open: StudentExamListItem[];
  upcoming: StudentExamListItem[];
  finished: StudentExamListItem[];
}

/** A locked exam counts as open, because the student still has to finish it. */
export function groupExams(
  exams: StudentExamListItem[],
  now: Date,
): ExamGroups {
  const open = exams.filter(
    (exam) => exam.status === "locked" || isExamOpen(exam, now),
  );
  const upcoming = exams
    .filter((exam) => isExamUpcoming(exam, now))
    .sort((firstExam, secondExam) =>
      (firstExam.startsAt ?? "").localeCompare(secondExam.startsAt ?? ""),
    );
  const finished = exams.filter(
    (exam) => !open.includes(exam) && !upcoming.includes(exam),
  );

  return { open, upcoming, finished };
}
