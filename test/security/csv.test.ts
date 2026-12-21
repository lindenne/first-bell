import { describe, expect, it } from "vitest";
import { parseTableText } from "@/lib/csv";

function readCells(text: string): string[][] {
  return parseTableText(text).map((line) => line.cells);
}

describe("reading rows from a CSV file or a paste", () => {
  it("reads tabs from Excel, semicolons and commas", () => {
    const expected = [["260721", "Raka Mahendra", "7A"]];

    expect(readCells("260721\tRaka Mahendra\t7A")).toEqual(expected);
    expect(readCells("260721; Raka Mahendra; 7A")).toEqual(expected);
    expect(readCells("260721, Raka Mahendra, 7A")).toEqual(expected);
  });

  it("keeps a comma inside quotes and ignores the mark Excel adds", () => {
    expect(readCells('\uFEFFguru.sari,"Sari, S.Pd",Math,"7A, 7B"')).toEqual([
      ["guru.sari", "Sari, S.Pd", "Math", "7A, 7B"],
    ]);
  });

  it("skips empty rows but keeps the row numbers people see", () => {
    expect(parseTableText("one,two\r\n\r\n,\r\nthree,four")).toEqual([
      { lineNumber: 1, cells: ["one", "two"] },
      { lineNumber: 4, cells: ["three", "four"] },
    ]);
  });
});
