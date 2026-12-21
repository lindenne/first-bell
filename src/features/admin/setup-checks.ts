import { findTimetableClashes } from "@/features/schedule/clashes";
import type { ScheduleSlotItem } from "@/features/schedule/types";
import type { GuideStep, SetupCheck, SetupSnapshot } from "./types";

/** Finds what is still missing before every class can run normally. */
export function getSetupChecks(snapshot: SetupSnapshot): SetupCheck[] {
  if (!snapshot.hasActiveYear) {
    return [{ kind: "noActiveYear", names: [] }];
  }

  const checks: SetupCheck[] = [
    {
      kind: "noHomeroom",
      names: snapshot.classes
        .filter((schoolClass) => !schoolClass.hasHomeroomTeacher)
        .map((schoolClass) => schoolClass.name),
    },
    {
      kind: "noSubjects",
      names: snapshot.classes
        .filter((schoolClass) => schoolClass.lessons.length === 0)
        .map((schoolClass) => schoolClass.name),
    },
    {
      kind: "noStudents",
      names: snapshot.classes
        .filter((schoolClass) => schoolClass.studentCount === 0)
        .map((schoolClass) => schoolClass.name),
    },
    {
      kind: "inactiveTeacher",
      names: snapshot.classes.flatMap((schoolClass) =>
        schoolClass.lessons
          .filter((lesson) => !lesson.hasActiveTeacher)
          .map((lesson) => `${schoolClass.name} ${lesson.subjectName}`),
      ),
    },
    { kind: "doubleBooked", names: snapshot.doubleBookedTeachers },
    {
      kind: "noTimetable",
      names: snapshot.classes.flatMap((schoolClass) =>
        schoolClass.lessons
          .filter((lesson) => !lesson.isScheduled)
          .map((lesson) => `${schoolClass.name} ${lesson.subjectName}`),
      ),
    },
    { kind: "noClass", names: snapshot.studentsWithoutClass },
  ];

  const missingChecks = checks.filter((check) => check.names.length > 0);

  return snapshot.hasCounselor
    ? missingChecks
    : [{ kind: "noCounselor", names: [] }, ...missingChecks];
}

export function getDoubleBookedTeachers(slots: ScheduleSlotItem[]): string[] {
  const names = findTimetableClashes(slots).map(
    (clash) => clash.first.teacherName,
  );

  return Array.from(new Set(names));
}

interface GuideCounts {
  hasActiveYear: boolean;
  subjects: number;
  classes: number;
  teachers: number;
  students: number;
  lessons: number;
  timetableSlots: number;
}

/** The order in which a new school, or a new school year, is set up. */
export function getGuideSteps(counts: GuideCounts): GuideStep[] {
  return [
    { kind: "year", isDone: counts.hasActiveYear },
    { kind: "subjects", isDone: counts.subjects > 0 },
    { kind: "classes", isDone: counts.classes > 0 },
    { kind: "teachers", isDone: counts.teachers > 0 },
    { kind: "students", isDone: counts.students > 0 },
    { kind: "lessons", isDone: counts.lessons > 0 },
    { kind: "timetable", isDone: counts.timetableSlots > 0 },
  ];
}
