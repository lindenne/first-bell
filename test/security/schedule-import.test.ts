import { describe, expect, it } from "vitest";
import {
  planScheduleImport,
  readScheduleLines,
  readTime,
} from "@/features/schedule/import-plan";
import type { AdminSchedulePageData } from "@/features/schedule/types";

const MATH = { subjectCode: "MTK", subjectName: "Matematika" };
const SARI = { teacherId: "sari", teacherName: "Sari" };
const BUDI = { teacherId: "budi", teacherName: "Budi" };

const DATA: AdminSchedulePageData = {
  academicYearName: "2026/2027",
  classes: [
    {
      id: "7a",
      name: "7A",
      gradeLevel: 7,
      subjects: [
        { classSubjectId: "7a-math", ...MATH, ...SARI },
        {
          classSubjectId: "7a-science",
          subjectCode: "IPA",
          subjectName: "Ilmu Pengetahuan Alam",
          ...BUDI,
        },
      ],
    },
    {
      id: "7b",
      name: "7B",
      gradeLevel: 7,
      subjects: [{ classSubjectId: "7b-math", ...MATH, ...SARI }],
    },
  ],
  slots: [
    {
      id: "existing",
      classSubjectId: "7a-math",
      classId: "7a",
      className: "7A",
      ...MATH,
      ...SARI,
      dayOfWeek: 1,
      startTime: "07:30",
      endTime: "08:10",
      room: null,
    },
  ],
};

function plan(...lines: string[]) {
  return planScheduleImport(readScheduleLines(lines.join("\n")), DATA);
}

describe("a pasted timetable", () => {
  it("reads both languages, any letter case and the times Excel copies", () => {
    const rows = plan(
      "Kelas,Hari,Mulai,Selesai,Mapel,Ruang",
      "7a,selasa,7.30,08:10:00,mtk,Lab",
      "7A,Jum'at,07:30,08:10,ilmu pengetahuan alam",
      "7B,Wednesday,07:30,08:10,Matematika",
    );

    expect(rows.map((row) => row.status)).toEqual(["new", "new", "new"]);
    expect(rows.map((row) => row.dayOfWeek)).toEqual([2, 5, 3]);
    expect(rows[0]).toMatchObject({
      lineNumber: 2,
      classSubjectId: "7a-math",
      startTime: "07:30",
      endTime: "08:10",
      teacherName: "Sari",
      room: "Lab",
    });
    expect(readTime("1:15 PM")).toBe("13:15");
    expect(readTime("12:05 am")).toBe("00:05");
    expect(readTime("24:00")).toBeNull();
    expect(readTime("7:60")).toBeNull();
  });

  it("leaves a known lesson alone, except for its room", () => {
    const [same, moved] = plan(
      "7A,Senin,07:30,08:10,MTK",
      "7A,Senin,07:30,08:10,MTK,Aula",
    );

    expect(same.status).toBe("unchanged");
    expect(moved).toMatchObject({ status: "changed", slotId: "existing" });
  });

  it("refuses clashes with the timetable and with rows above", () => {
    const rows = plan(
      "7A,Senin,08:00,08:40,IPA",
      "7B,Senin,07:30,08:10,MTK",
      "7A,Senin,08:10,08:50,IPA",
      "7A,Senin,08:30,09:10,MTK",
    );

    expect(rows.map((row) => row.problem)).toEqual([
      "classBusy",
      "teacherBusy",
      null,
      "classBusy",
    ]);
  });

  it("explains every other row that cannot be saved", () => {
    const rows = plan(
      ",Senin,09:00,09:40,MTK",
      "9Z,Senin,09:00,09:40,MTK",
      "7A,Minggu,09:00,09:40,MTK",
      "7A,Senin,09:40,09:00,MTK",
      "7A,Senin,09:00,09:40",
      "7B,Senin,09:00,09:40,IPA",
      `7A,Senin,09:00,09:40,MTK,${"x".repeat(61)}`,
    );

    expect(rows.map((row) => row.problem)).toEqual([
      "missingClass",
      "unknownClass",
      "unknownDay",
      "badTime",
      "missingSubject",
      "notTaught",
      "longRoom",
    ]);
  });
});
