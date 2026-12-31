import type { ScheduleDayOfWeek } from "@/lib/schedule";

export interface ScheduleSlotItem {
  id: string;
  classSubjectId: string;
  classId: string;
  className: string;
  subjectName: string;
  subjectCode: string;
  teacherId: string;
  teacherName: string;
  dayOfWeek: ScheduleDayOfWeek;
  startTime: string;
  endTime: string;
  room: string | null;
}

export interface AdminScheduleClassOption {
  id: string;
  name: string;
  gradeLevel: number;
  subjects: Array<{
    classSubjectId: string;
    subjectCode: string;
    subjectName: string;
    teacherId: string;
    teacherName: string;
  }>;
}

export interface AdminSchedulePageData {
  academicYearName: string | null;
  classes: AdminScheduleClassOption[];
  slots: ScheduleSlotItem[];
}

/** Who is looking at a timetable. It decides how a lesson is named and linked. */
export type LessonAudience = "teacher" | "student";

export interface TeachingDay {
  todaySlots: ScheduleSlotItem[];
  currentSlot: ScheduleSlotItem | null;
  nextSlot: ScheduleSlotItem | null;
  upcomingSlot: ScheduleSlotItem | null;
  endedSlotIds: string[];
  progress: number;
}

/** Two lessons of one teacher at the same time. */
export interface TimetableClash {
  first: ScheduleSlotItem;
  second: ScheduleSlotItem;
}

export type ScheduleImportProblem =
  | "missingClass"
  | "unknownClass"
  | "unknownDay"
  | "badTime"
  | "missingSubject"
  | "notTaught"
  | "longRoom"
  | "classBusy"
  | "teacherBusy";

export interface ScheduleImportRow {
  lineNumber: number;
  className: string;
  dayOfWeek: ScheduleDayOfWeek | null;
  startTime: string;
  endTime: string;
  subjectName: string;
  teacherName: string | null;
  room: string | null;
  status: "new" | "changed" | "unchanged" | "problem";
  problem: ScheduleImportProblem | null;
  /** What the problem is about, such as a class name nobody made yet. */
  problemValue: string;
}

export interface ScheduleImportPlanRow extends ScheduleImportRow {
  classId: string | null;
  teacherId: string | null;
  classSubjectId: string | null;
  /** The lesson already in the timetable, when there is one. */
  slotId: string | null;
}

export interface ScheduleImportPreview {
  ok: boolean;
  error?: string;
  rows?: ScheduleImportRow[];
}

export interface ScheduleImportResult {
  ok: boolean;
  error?: string;
  createdCount?: number;
  changedCount?: number;
  skippedCount?: number;
}
