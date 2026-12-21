import type { SetupCheck, SetupSnapshot } from "./types";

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
