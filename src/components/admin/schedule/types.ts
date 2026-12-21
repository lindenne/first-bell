import type { ScheduleDayOfWeek } from "@/lib/schedule";

export type TimetableView = "class" | "teacher";

/** What the lesson form opens with. A new lesson gets its hours suggested. */
export interface LessonDraft {
  slotId: string | null;
  classId: string;
  classSubjectId: string;
  dayOfWeek: ScheduleDayOfWeek;
  startTime?: string;
  endTime?: string;
  room?: string;
}
