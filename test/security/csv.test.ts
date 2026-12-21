import { describe, expect, it } from "vitest";
import { MAX_CSV_IMPORT_ROWS, parseStudentsCsv } from "@/lib/csv";

describe("student bulk CSV parser", () => {
  it("parses comma and semicolon delimited rows with optional header", () => {
    const commaCsv = [
      "NIS, Full Name, Class, Password",
      "260721, Raka Mahendra, 7A",
      "260722, Sinta Dewi, 7B, custom99",
    ].join("\n");

    const commaResult = parseStudentsCsv(commaCsv);
    expect(commaResult.errors).toHaveLength(0);
    expect(commaResult.rows).toHaveLength(2);
    expect(commaResult.rows[0]).toMatchObject({
      username: "260721",
      fullName: "Raka Mahendra",
      className: "7A",
      password: null,
    });
    expect(commaResult.rows[1]).toMatchObject({
      username: "260722",
      fullName: "Sinta Dewi",
      className: "7B",
      password: "custom99",
    });

    const semicolonResult = parseStudentsCsv("260723; Bagas Pratama; 7C");
    expect(semicolonResult.errors).toHaveLength(0);
    expect(semicolonResult.rows[0]?.fullName).toBe("Bagas Pratama");
  });

  it("reports malformed lines and caps maximum batch rows", () => {
    const malformed = parseStudentsCsv("onlyonecolumn\n260724, Valid Name, 7A");
    expect(malformed.rows).toHaveLength(1);
    expect(malformed.errors).toHaveLength(1);

    const oversizedLines = Array.from(
      { length: MAX_CSV_IMPORT_ROWS + 5 },
      (_, index) => `26${1000 + index}, Student ${index}, 7A`,
    ).join("\n");
    const oversizedResult = parseStudentsCsv(oversizedLines);
    expect(oversizedResult.rows).toHaveLength(MAX_CSV_IMPORT_ROWS);
    expect(oversizedResult.errors.length).toBeGreaterThan(0);
  });
});
