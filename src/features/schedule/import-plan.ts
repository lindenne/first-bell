import { findByName, normalizeName } from "@/features/admin/import-plan";
import { parseTableText, type TableLine } from "@/lib/csv";
import {
  doTimeRangesOverlap,
  isValidTimeRange,
  type ScheduleDayOfWeek,
} from "@/lib/schedule";
import type {
  AdminSchedulePageData,
  ScheduleImportPlanRow,
  ScheduleImportProblem,
} from "./types";

// A whole school easily has more lessons a week than it has teachers.
export const MAX_SCHEDULE_ROWS = 2000;

const MAX_ROOM_LENGTH = 60;
const HEADER_WORDS = new Set(["class", "classes", "kelas"]);
const DAY_NAMES: Record<ScheduleDayOfWeek, string[]> = {
  1: ["1", "senin", "sen", "monday", "mon"],
  2: ["2", "selasa", "sel", "tuesday", "tue"],
  3: ["3", "rabu", "rab", "wednesday", "wed"],
  4: ["4", "kamis", "kam", "thursday", "thu"],
  5: ["5", "jumat", "jum", "friday", "fri"],
  6: ["6", "sabtu", "sab", "saturday", "sat"],
};

interface BusyLesson {
  classId: string;
  className: string;
  teacherId: string;
  teacherName: string;
  subjectName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export function readScheduleLines(text: string): TableLine[] {
  const lines = parseTableText(text);
  const firstCell = lines[0]?.cells[0]?.toLowerCase() ?? "";

  return HEADER_WORDS.has(firstCell) ? lines.slice(1) : lines;
}

function readDay(cell: string): ScheduleDayOfWeek | null {
  // Friday is written both as Jumat and as Jum'at.
  const name = cell.toLowerCase().replace(/[^a-z0-9]/g, "");
  const match = Object.entries(DAY_NAMES).find(([, names]) =>
    names.includes(name),
  );

  return match ? (Number(match[0]) as ScheduleDayOfWeek) : null;
}

/** Accepts 7:30, 07.30, 07:30:00 and 1:15 PM, which is how Excel copies times. */
export function readTime(cell: string): string | null {
  const match = /^(\d{1,2})[:.](\d{2})(?:[:.]\d{2})?\s*(am|pm)?$/i.exec(
    cell.trim(),
  );

  if (!match) {
    return null;
  }

  const [, hourText, minutes, period] = match;
  const hour = Number(hourText);

  if (Number(minutes) > 59 || hour > 23 || (period && (hour < 1 || hour > 12))) {
    return null;
  }

  const hourOfDay = period
    ? (hour % 12) + (period.toLowerCase() === "pm" ? 12 : 0)
    : hour;

  return `${String(hourOfDay).padStart(2, "0")}:${minutes}`;
}

function planRow(
  line: TableLine,
  data: AdminSchedulePageData,
  busyLessons: BusyLesson[],
): ScheduleImportPlanRow {
  const [
    classCell = "",
    dayCell = "",
    startCell = "",
    endCell = "",
    subjectCell = "",
    room = "",
  ] = line.cells;
  const schoolClass = findByName(data.classes, classCell);
  const dayOfWeek = readDay(dayCell);
  const startTime = readTime(startCell);
  const endTime = readTime(endCell);
  const subject = schoolClass?.subjects.find((candidate) =>
    [candidate.subjectCode, candidate.subjectName].some(
      (name) => normalizeName(name) === normalizeName(subjectCell),
    ),
  );

  const row: ScheduleImportPlanRow = {
    lineNumber: line.lineNumber,
    className: schoolClass?.name ?? classCell,
    dayOfWeek,
    startTime: startTime ?? startCell,
    endTime: endTime ?? endCell,
    subjectName: subject?.subjectName ?? subjectCell,
    teacherName: subject?.teacherName ?? null,
    room: room || null,
    status: "new",
    problem: null,
    problemValue: "",
    classId: schoolClass?.id ?? null,
    teacherId: subject?.teacherId ?? null,
    classSubjectId: subject?.classSubjectId ?? null,
    slotId: null,
  };

  function fail(
    problem: ScheduleImportProblem,
    problemValue = "",
  ): ScheduleImportPlanRow {
    return { ...row, status: "problem", problem, problemValue };
  }

  if (!schoolClass) {
    return classCell ? fail("unknownClass", classCell) : fail("missingClass");
  }

  if (!dayOfWeek) {
    return fail("unknownDay", dayCell);
  }

  if (!startTime || !endTime || !isValidTimeRange(startTime, endTime)) {
    return fail("badTime");
  }

  if (!subject) {
    return subjectCell
      ? fail("notTaught", subjectCell)
      : fail("missingSubject");
  }

  if (room.length > MAX_ROOM_LENGTH) {
    return fail("longRoom");
  }

  const sameSlot = data.slots.find(
    (slot) =>
      slot.classSubjectId === subject.classSubjectId &&
      slot.dayOfWeek === dayOfWeek &&
      slot.startTime === startTime &&
      slot.endTime === endTime,
  );

  if (sameSlot) {
    const isNewRoom = room !== "" && room !== sameSlot.room;

    return {
      ...row,
      status: isNewRoom ? "changed" : "unchanged",
      slotId: sameSlot.id,
    };
  }

  const overlapping = busyLessons.filter(
    (lesson) =>
      lesson.dayOfWeek === dayOfWeek &&
      doTimeRangesOverlap(
        startTime,
        endTime,
        lesson.startTime,
        lesson.endTime,
      ),
  );
  const classLesson = overlapping.find(
    (lesson) => lesson.classId === schoolClass.id,
  );
  const teacherLesson = overlapping.find(
    (lesson) => lesson.teacherId === subject.teacherId,
  );

  if (classLesson) {
    return fail(
      "classBusy",
      `${classLesson.subjectName} (${classLesson.startTime}–${classLesson.endTime})`,
    );
  }

  if (teacherLesson) {
    return fail(
      "teacherBusy",
      `${teacherLesson.className} (${teacherLesson.startTime}–${teacherLesson.endTime})`,
    );
  }

  return row;
}

/** Works out what every row would do, so it can be shown before it is saved. */
export function planScheduleImport(
  lines: TableLine[],
  data: AdminSchedulePageData,
): ScheduleImportPlanRow[] {
  const busyLessons: BusyLesson[] = [...data.slots];

  return lines.map((line) => {
    const row = planRow(line, data, busyLessons);

    // Rows above count too, so a list cannot clash with itself.
    if (
      row.status === "new" &&
      row.classId &&
      row.teacherId &&
      row.teacherName &&
      row.dayOfWeek
    ) {
      busyLessons.push({
        classId: row.classId,
        className: row.className,
        teacherId: row.teacherId,
        teacherName: row.teacherName,
        subjectName: row.subjectName,
        dayOfWeek: row.dayOfWeek,
        startTime: row.startTime,
        endTime: row.endTime,
      });
    }

    return row;
  });
}
