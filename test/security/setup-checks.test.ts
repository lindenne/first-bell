import { describe, expect, it } from "vitest";
import { getSetupChecks } from "@/features/admin/setup-checks";
import type { SetupSnapshot } from "@/features/admin/types";

const COMPLETE_SCHOOL: SetupSnapshot = {
  hasActiveYear: true,
  hasCounselor: true,
  studentsWithoutClass: [],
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
