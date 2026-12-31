import { parseTableText, type TableLine } from "@/lib/csv";
import type {
  AdminOption,
  ImportKind,
  ImportPlanRow,
  ImportProblem,
  ImportSnapshot,
} from "./types";

export const MAX_IMPORT_ROWS = 500;

const MIN_PASSWORD_LENGTH = 6;
const HEADER_WORDS = new Set([
  "nis",
  "nisn",
  "nip",
  "id",
  "username",
  "no induk",
  "nomor induk",
]);

export function normalizeName(value: string): string {
  return value.toLowerCase().replace(/\s+/g, "");
}

export function findByName<Item extends { name: string }>(
  items: Item[],
  name: string,
): Item | undefined {
  return items.find((item) => normalizeName(item.name) === normalizeName(name));
}

/** Drops the title row that most spreadsheets start with. */
export function readImportLines(text: string): TableLine[] {
  const lines = parseTableText(text);
  const firstCell = lines[0]?.cells[0]?.toLowerCase() ?? "";

  return HEADER_WORDS.has(firstCell) ? lines.slice(1) : lines;
}

// People write "7A, 7B", "7A/7B" or "7A 7B". A name with a space, such as
// "7 A", still counts as one class when a class like that exists.
function resolveClasses(
  cell: string,
  classes: AdminOption[],
): { found: AdminOption[]; unknownName: string | null } {
  const names = cell
    .split(/[,;/+]/)
    .map((name) => name.trim())
    .filter(Boolean)
    .flatMap((name) => (findByName(classes, name) ? [name] : name.split(/\s+/)));
  const found = names.flatMap((name) => findByName(classes, name) ?? []);
  const unknownName = names.find((name) => !findByName(classes, name)) ?? null;

  return { found, unknownName };
}

// Never matches a usable password, because those have at least 6 characters.
const CLASS_LIKE_PATTERN = /^(\d{1,2}|[ivx]{1,3})[\s.-]?[a-z0-9]?$/i;

// In a list with commas, "7A, 7B" without quotes arrives as two columns.
function joinSplitClasses(cells: string[], classes: AdminOption[]): string[] {
  const [username = "", fullName = "", subject = "", firstClass = ""] = cells;
  const extraCells = cells.slice(4);

  if (!firstClass) {
    return cells;
  }

  const firstOtherIndex = extraCells.findIndex(
    (cell) => !findByName(classes, cell) && !CLASS_LIKE_PATTERN.test(cell),
  );
  const classCount =
    firstOtherIndex === -1 ? extraCells.length : firstOtherIndex;

  return [
    username,
    fullName,
    subject,
    [firstClass, ...extraCells.slice(0, classCount)].join(", "),
    ...extraCells.slice(classCount),
  ];
}

function planRow(
  kind: ImportKind,
  line: TableLine,
  snapshot: ImportSnapshot,
  usernamesAbove: Set<string>,
): ImportPlanRow {
  const cells =
    kind === "teacher"
      ? joinSplitClasses(line.cells, snapshot.classes)
      : line.cells;
  const [username = "", fullName = ""] = cells;
  const subjectCell = kind === "teacher" ? (cells[2] ?? "") : "";
  const classCell = cells[kind === "teacher" ? 3 : 2] ?? "";
  const password = cells[kind === "teacher" ? 4 : 3] || null;

  const existingUser = snapshot.users.find(
    (user) => user.username.toLowerCase() === username.toLowerCase(),
  );
  const { found: foundClasses, unknownName } = resolveClasses(
    classCell,
    snapshot.classes,
  );
  const subject = snapshot.subjects.find(
    (candidate) =>
      normalizeName(candidate.code) === normalizeName(subjectCell) ||
      normalizeName(candidate.name) === normalizeName(subjectCell),
  );
  const isRepeated = usernamesAbove.has(username.toLowerCase());

  const row: ImportPlanRow = {
    lineNumber: line.lineNumber,
    username,
    fullName,
    status: "unchanged",
    problem: null,
    problemValue: "",
    classNames: foundClasses.map((schoolClass) => schoolClass.name),
    subjectName: subject?.name ?? null,
    movedFrom: null,
    replacedTeachers: [],
    userId: existingUser?.id ?? null,
    password,
    classIds: foundClasses.map((schoolClass) => schoolClass.id),
    subjectId: subject?.id ?? null,
  };

  function fail(problem: ImportProblem, problemValue = ""): ImportPlanRow {
    return { ...row, status: "problem", problem, problemValue };
  }

  if (username.length < 2 || fullName.length < 2) {
    return fail("missingName");
  }

  // A teacher may fill several rows, one for each subject.
  if (kind === "student" && isRepeated) {
    return fail("duplicate");
  }

  if (existingUser && existingUser.role !== kind) {
    return fail("otherRole");
  }

  if (!existingUser && password && password.length < MIN_PASSWORD_LENGTH) {
    return fail("shortPassword");
  }

  if (unknownName) {
    return fail("unknownClass", unknownName);
  }

  if (kind === "student") {
    if (foundClasses.length > 1) {
      return fail("unknownClass", classCell);
    }

    const currentClassId = existingUser
      ? snapshot.classIdByStudentId[existingUser.id]
      : undefined;
    const isChanging =
      foundClasses.length === 1 && foundClasses[0].id !== currentClassId;
    const currentClass = snapshot.classes.find(
      (schoolClass) => schoolClass.id === currentClassId,
    );

    if (existingUser) {
      return {
        ...row,
        status: isChanging ? "changed" : "unchanged",
        movedFrom: isChanging ? (currentClass?.name ?? null) : null,
      };
    }

    return { ...row, status: "new" };
  }

  if (subjectCell && !subject) {
    return fail("unknownSubject", subjectCell);
  }

  if (subject && foundClasses.length === 0) {
    return fail("subjectWithoutClass", subject.name);
  }

  if (!subject && foundClasses.length > 0) {
    return fail("classWithoutSubject", classCell);
  }

  const lessonsNow = snapshot.lessons.filter(
    (lesson) =>
      lesson.subjectId === subject?.id && row.classIds.includes(lesson.classId),
  );
  const lessonsOfOthers = lessonsNow.filter(
    (lesson) => lesson.teacherId !== existingUser?.id,
  );
  const isChanging =
    lessonsOfOthers.length > 0 || lessonsNow.length < row.classIds.length;

  return {
    ...row,
    status: !existingUser && !isRepeated
      ? "new"
      : isChanging
        ? "changed"
        : "unchanged",
    replacedTeachers: Array.from(
      new Set(lessonsOfOthers.map((lesson) => lesson.teacherName)),
    ),
  };
}

/** Works out what every row would do, so it can be shown before it is saved. */
export function planImport(
  kind: ImportKind,
  lines: TableLine[],
  snapshot: ImportSnapshot,
): ImportPlanRow[] {
  const usernamesAbove = new Set<string>();

  return lines.map((line) => {
    const row = planRow(kind, line, snapshot, usernamesAbove);

    if (row.status !== "problem") {
      usernamesAbove.add(row.username.toLowerCase());
    }

    return row;
  });
}
