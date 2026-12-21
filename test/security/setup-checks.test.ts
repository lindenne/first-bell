import { describe, expect, it } from "vitest";
import {
  getDoubleBookedTeachers,
  getGuideSteps,
  getSetupChecks,
} from "@/features/admin/setup-checks";
import type { SetupSnapshot } from "@/features/admin/types";
import type { ScheduleSlotItem } from "@/features/schedule/types";

const COMPLETE_SCHOOL: SetupSnapshot = {
  hasActiveYear: true,
  hasCounselor: true,
  studentsWithoutClass: [],
  doubleBookedTeachers: [],
  classes: [
    {
      name: "7A",
      hasHomeroomTeacher: true,
      studentCount: 30,
      lessons: [
        { subjectName: "Math", hasActiveTeacher: true, isScheduled: true },
      ],
    },
  ],
};

describe("what an admin still has to set up", () => {
  it("stays quiet when nothing is missing", () => {
    expect(getSetupChecks(COMPLETE_SCHOOL)).toEqual([]);
  });

  it("asks only for a school year before anything else", () => {
    expect(
      getSetupChecks({
        ...COMPLETE_SCHOOL,
        hasActiveYear: false,
        hasCounselor: false,
      }),
    ).toEqual([{ kind: "noActiveYear", names: [] }]);
  });

  it("names what is missing and puts a missing counselor first", () => {
    const checks = getSetupChecks({
      hasActiveYear: true,
      hasCounselor: false,
      studentsWithoutClass: ["Bima"],
      doubleBookedTeachers: [],
      classes: [
        {
          name: "7B",
          hasHomeroomTeacher: false,
          studentCount: 0,
          lessons: [
            { subjectName: "IPA", hasActiveTeacher: false, isScheduled: false },
          ],
        },
        {
          name: "8A",
          hasHomeroomTeacher: true,
          studentCount: 28,
          lessons: [],
        },
      ],
    });

    expect(checks).toEqual([
      { kind: "noCounselor", names: [] },
      { kind: "noHomeroom", names: ["7B"] },
      { kind: "noSubjects", names: ["8A"] },
      { kind: "noStudents", names: ["7B"] },
      { kind: "inactiveTeacher", names: ["7B IPA"] },
      { kind: "noTimetable", names: ["7B IPA"] },
      { kind: "noClass", names: ["Bima"] },
    ]);
  });
});

const MONDAY_LESSON: ScheduleSlotItem = {
  id: "first",
  classSubjectId: "math-7a",
  classId: "7a",
  className: "7A",
  subjectName: "Math",
  subjectCode: "MATH",
  teacherId: "sari",
  teacherName: "Sari",
  dayOfWeek: 1,
  startTime: "07:30",
  endTime: "08:50",
  room: null,
};

describe("a teacher with two classes at once", () => {
  it("is named only when the hours really overlap", () => {
    const overlapping = { ...MONDAY_LESSON, id: "second", startTime: "08:00" };
    const nextLesson = {
      ...MONDAY_LESSON,
      id: "third",
      startTime: "08:50",
      endTime: "10:10",
    };

    expect(getDoubleBookedTeachers([MONDAY_LESSON, overlapping])).toEqual([
      "Sari",
    ]);
    expect(getDoubleBookedTeachers([MONDAY_LESSON, nextLesson])).toEqual([]);
    expect(
      getDoubleBookedTeachers([
        MONDAY_LESSON,
        { ...overlapping, teacherId: "budi", teacherName: "Budi" },
      ]),
    ).toEqual([]);
  });
});

describe("the first setup guide", () => {
  it("starts with a school year and ends with the timetable", () => {
    const steps = getGuideSteps({
      hasActiveYear: true,
      subjects: 4,
      classes: 0,
      teachers: 0,
      students: 0,
      lessons: 0,
      timetableSlots: 0,
    });

    expect(steps[0]).toEqual({ kind: "year", isDone: true });
    expect(steps.find((step) => !step.isDone)?.kind).toBe("classes");
    expect(steps.at(-1)?.kind).toBe("timetable");
  });
});
