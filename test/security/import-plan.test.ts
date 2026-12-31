import { describe, expect, it } from "vitest";
import { planImport, readImportLines } from "@/features/admin/import-plan";
import type { ImportKind, ImportSnapshot } from "@/features/admin/types";

const SNAPSHOT: ImportSnapshot = {
  users: [
    { id: "raka", username: "260701", role: "student" },
    { id: "sari", username: "guru.sari", role: "teacher" },
  ],
  classes: [
    { id: "class-7a", name: "7A" },
    { id: "class-7b", name: "7B" },
  ],
  subjects: [
    { id: "math", code: "MTK", name: "Matematika" },
    { id: "science", code: "IPA", name: "Ilmu Pengetahuan Alam" },
  ],
  classIdByStudentId: { raka: "class-7a" },
  lessons: [
    {
      classId: "class-7a",
      className: "7A",
      subjectId: "math",
      subjectName: "Matematika",
      teacherId: "sari",
      teacherName: "Sari",
    },
  ],
};

function plan(kind: ImportKind, text: string) {
  return planImport(kind, readImportLines(text), SNAPSHOT);
}

describe("what an import would do", () => {
  it("skips the title row and enrols a new student", () => {
    const rows = plan("student", "NIS\tNama\tKelas\n260799\tSinta\t7a");

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      status: "new",
      lineNumber: 2,
      classIds: ["class-7a"],
    });
  });

  it("shows a move, and leaves someone who is already right alone", () => {
    expect(plan("student", "260701,Raka,7B")[0]).toMatchObject({
      status: "changed",
      movedFrom: "7A",
    });
    expect(plan("student", "260701,Raka,7A")[0].status).toBe("unchanged");
    expect(plan("student", "260701,Raka")[0].status).toBe("unchanged");
  });

  it("explains every row that cannot be saved", () => {
    const problems = plan(
      "student",
      [
        "260801",
        "260802,Bima,9Z",
        "260803,Dewi,7A",
        "260803,Dewi lagi,7A",
        "guru.sari,Sari,7A",
        "260804,Gita,7A,abc",
      ].join("\n"),
    ).map((row) => row.problem);

    expect(problems).toEqual([
      "missingName",
      "unknownClass",
      null,
      "duplicate",
      "otherRole",
      "shortPassword",
    ]);
  });

  it("gives a teacher several classes and names who is replaced", () => {
    const [row] = plan("teacher", 'guru.budi,Budi,mtk,"7A, 7B"');

    expect(row).toMatchObject({
      status: "new",
      subjectId: "math",
      classIds: ["class-7a", "class-7b"],
      replacedTeachers: ["Sari"],
    });
    expect(plan("teacher", "guru.budi\tBudi\tMatematika\t7A 7B")[0].classIds)
      .toHaveLength(2);
  });

  it("accepts classes with commas between them, in any letter case", () => {
    const rows = plan(
      "teacher",
      [
        "Username, Full name, Subject, Classes",
        "guru.sari, Sari Wulandari, matematika, 7a, 7b",
        "guru.budi, Budi Santoso, IPA, 7A",
        "guru.test, Testing, ipa, 7A, 7B, rahasia1",
      ].join("\n"),
    );

    expect(rows.map((row) => row.problem)).toEqual([null, null, null]);
    expect(rows.map((row) => row.classNames.join(" "))).toEqual([
      "7A 7B",
      "7A",
      "7A 7B",
    ]);
    expect(rows.map((row) => row.password)).toEqual([null, null, "rahasia1"]);
  });

  it("names a missing class instead of blaming the password", () => {
    expect(plan("teacher", "guru.budi,Budi,IPA,7A,9Z")[0]).toMatchObject({
      problem: "unknownClass",
      problemValue: "9Z",
    });
    expect(plan("teacher", "guru.budi,Budi,IPA,7A,abc")[0].problem).toBe(
      "shortPassword",
    );
  });

  it("lets a new teacher fill one row for each subject", () => {
    const rows = plan(
      "teacher",
      "guru.budi;Budi;Matematika;7A\nguru.budi;Budi;Matematika;7B",
    );

    expect(rows.map((row) => row.status)).toEqual(["new", "changed"]);
  });

  it("asks for the missing half of a lesson", () => {
    expect(plan("teacher", "guru.budi,Budi,Matematika")[0].problem).toBe(
      "subjectWithoutClass",
    );
    expect(plan("teacher", "guru.budi,Budi,,7A")[0].problem).toBe(
      "classWithoutSubject",
    );
    expect(plan("teacher", "guru.budi,Budi,Sihir,7A")[0].problem).toBe(
      "unknownSubject",
    );
  });
});
