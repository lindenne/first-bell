import type {
  AttendanceStatus,
  RollCallDraft,
  StatusCounts,
  TeacherClassAttendancePayload,
} from "./types";

export const ATTENDANCE_STATUSES: AttendanceStatus[] = [
  "present",
  "sick",
  "excused",
  "absent",
];

/** Everyone starts as present so a teacher only marks the exceptions. */
export function buildRollCallDraft(
  studentIds: string[],
  recordsByDate: TeacherClassAttendancePayload["recordsByDate"],
  sessionDate: string,
): RollCallDraft {
  const savedSession = recordsByDate[sessionDate];
  const statuses: RollCallDraft["statuses"] = {};

  for (const studentId of studentIds) {
    statuses[studentId] = savedSession?.statuses[studentId] ?? {
      status: "present",
      note: "",
    };
  }

  return { topicNote: savedSession?.topicNote ?? "", statuses };
}

export function countStatuses(draft: RollCallDraft): StatusCounts {
  const counts: StatusCounts = { present: 0, sick: 0, excused: 0, absent: 0 };

  for (const entry of Object.values(draft.statuses)) {
    counts[entry.status] += 1;
  }

  return counts;
}

/** Reads as a sentence, such as "28 present, 1 sick". Empty groups are left out. */
export function describeCounts(
  counts: StatusCounts,
  words: Record<AttendanceStatus, string>,
): string {
  return ATTENDANCE_STATUSES.filter((status) => counts[status] > 0)
    .map((status) => `${counts[status]} ${words[status]}`)
    .join(", ");
}

/** A date field reports half typed years, so only settle on a plausible past day. */
export function isRollCallDate(dateText: string, todayDate: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(dateText) &&
    dateText >= "2000-01-01" &&
    dateText <= todayDate
  );
}
