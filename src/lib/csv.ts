export interface ParsedStudentCsvRow {
  lineNumber: number;
  username: string;
  fullName: string;
  className: string | null;
  password: string | null;
}

export interface StudentCsvParseResult {
  rows: ParsedStudentCsvRow[];
  errors: string[];
}

export const MAX_CSV_IMPORT_ROWS = 200;

export function parseStudentsCsv(rawText: string): StudentCsvParseResult {
  const rawLines = rawText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim());

  const rows: ParsedStudentCsvRow[] = [];
  const errors: string[] = [];

  for (let lineIndex = 0; lineIndex < rawLines.length; lineIndex += 1) {
    const lineText = rawLines[lineIndex];
    if (!lineText) {
      continue;
    }

    const lineNumber = lineIndex + 1;
    // Support both comma and semicolon delimiters since regional Excel exports often use semicolons.
    const delimiter =
      lineText.includes(";") && !lineText.includes(",") ? ";" : ",";
    const columns = lineText
      .split(delimiter)
      .map((cell) => cell.trim().replace(/^"|"$/g, ""));

    const firstColumnLower = columns[0]?.toLowerCase() ?? "";
    if (
      lineIndex === 0 &&
      (firstColumnLower === "nis" ||
        firstColumnLower === "username" ||
        firstColumnLower === "id")
    ) {
      continue;
    }

    if (rows.length >= MAX_CSV_IMPORT_ROWS) {
      errors.push(
        `Import limit is ${MAX_CSV_IMPORT_ROWS} rows per batch. Extra rows were skipped.`,
      );
      break;
    }

    const username = columns[0] ?? "";
    const fullName = columns[1] ?? "";
    const className = columns[2] ? columns[2] : null;
    const password = columns[3] ? columns[3] : null;

    if (username.length < 2 || fullName.length < 2) {
      errors.push(
        `Line ${lineNumber}: expected at least "NIS, Full Name" (got "${lineText}").`,
      );
      continue;
    }

    rows.push({
      lineNumber,
      username,
      fullName,
      className,
      password,
    });
  }

  return { rows, errors };
}
