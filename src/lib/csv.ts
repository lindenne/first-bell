export interface TableLine {
  lineNumber: number;
  cells: string[];
}

const DELIMITERS = ["\t", ";", ","];

function splitLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let cell = "";
  let isQuoted = false;

  for (let position = 0; position < line.length; position += 1) {
    const character = line[position];

    if (character === '"') {
      if (isQuoted && line[position + 1] === '"') {
        cell += '"';
        position += 1;
      } else {
        isQuoted = !isQuoted;
      }
    } else if (character === delimiter && !isQuoted) {
      cells.push(cell.trim());
      cell = "";
    } else {
      cell += character;
    }
  }

  return [...cells, cell.trim()];
}

/**
 * Reads rows from a CSV file or from cells pasted out of Excel or Sheets. Pasted
 * cells arrive with tabs, and Indonesian Excel saves CSV with semicolons.
 */
export function parseTableText(rawText: string): TableLine[] {
  const lines = rawText.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/);
  const firstLine = lines.find((line) => line.trim().length > 0) ?? "";
  const delimiter =
    DELIMITERS.find((candidate) => firstLine.includes(candidate)) ?? ",";

  return lines
    .map((line, lineIndex) => ({
      lineNumber: lineIndex + 1,
      cells: splitLine(line, delimiter),
    }))
    .filter((line) => line.cells.some((cell) => cell.length > 0));
}
