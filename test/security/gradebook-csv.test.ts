import { describe, expect, it } from "vitest";
import {
  buildGradebookCsv,
  buildGradebookFileName,
  escapeCsvCell,
} from "@/lib/gradebook-csv";

describe("Gradebook CSV export and formula injection safety", () => {
  it("neutralizes spreadsheet formula prefixes and escapes commas and quotes", () => {
    expect(escapeCsvCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(escapeCsvCell("+1+1")).toBe("'+1+1");
    expect(escapeCsvCell("-2+3")).toBe("'-2+3");
    expect(escapeCsvCell("@SUM(A1:A5)")).toBe("'@SUM(A1:A5)");
    expect(escapeCsvCell('Bima, "Class 7A"')).toBe('"Bima, ""Class 7A"""');
  });

  it("sanitizes exported file names", () => {
    expect(buildGradebookFileName("7A", "MTK")).toBe("Rekap_Nilai_7A_MTK.csv");
    expect(buildGradebookFileName("7A / IPA", "BIO 1")).toBe(
      "Rekap_Nilai_7A_IPA_BIO_1.csv",
    );
  });

  it("builds UTF8 BOM CSV with scores, statuses, missing counts, and averages", () => {
    const csvOutput = buildGradebookCsv({
      assignments: [
        {
          assignmentId: "a1",
          title: "Tugas 1",
          dueAt: null,
          maxScore: 100,
          submittedCount: 2,
          gradedCount: 1,
          totalStudents: 2,
        },
        {
          assignmentId: "a2",
          title: "Tugas 2",
          dueAt: null,
          maxScore: 100,
          submittedCount: 1,
          gradedCount: 1,
          totalStudents: 2,
        },
      ],
      rows: [
        {
          studentId: "s1",
          username: "260714",
          fullName: "Bima Pratama",
          cells: {
            a1: {
              assignmentId: "a1",
              status: "graded",
              score: 90,
              maxScore: 100,
            },
            a2: {
              assignmentId: "a2",
              status: "graded",
              score: 85,
              maxScore: 100,
            },
          },
          gradedCount: 2,
          missingCount: 0,
          averageScore: 87.5,
        },
        {
          studentId: "s2",
          username: "260702",
          fullName: "=Malicious Name",
          cells: {
            a1: {
              assignmentId: "a1",
              status: "submitted",
              score: null,
              maxScore: 100,
            },
            a2: {
              assignmentId: "a2",
              status: "missing",
              score: null,
              maxScore: 100,
            },
          },
          gradedCount: 0,
          missingCount: 1,
          averageScore: null,
        },
      ],
      headers: {
        nis: "NIS",
        studentName: "Siswa",
        missingCount: "Belum Kumpul",
        average: "Rata-rata",
        submittedLabel: "Dikumpulkan",
        missingLabel: "Belum",
      },
    });

    expect(csvOutput.startsWith("\uFEFF")).toBe(true);
    const lines = csvOutput.slice(1).split("\r\n");
    expect(lines[0]).toBe(
      "NIS,Siswa,Tugas 1 (/100),Tugas 2 (/100),Belum Kumpul,Rata-rata",
    );
    expect(lines[1]).toBe("260714,Bima Pratama,90,85,0,87.5");
    expect(lines[2]).toBe("260702,'=Malicious Name,Dikumpulkan,Belum,1,");
  });
});
