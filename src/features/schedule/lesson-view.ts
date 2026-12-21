import type { LessonAudience, ScheduleSlotItem } from "./types";

/** Teachers tell lessons apart by class. Students are always in the same one. */
export function getLessonName(
  slot: ScheduleSlotItem,
  audience: LessonAudience,
): string {
  return audience === "teacher"
    ? `${slot.className} ${slot.subjectName}`
    : slot.subjectName;
}

export function getLessonHref(
  slot: ScheduleSlotItem,
  audience: LessonAudience,
): string {
  return audience === "teacher"
    ? `/teacher/classes/${slot.classSubjectId}`
    : `/student/subjects/${slot.classSubjectId}`;
}

export function getLessonDetail(
  slot: ScheduleSlotItem,
  audience: LessonAudience,
): string {
  return [audience === "student" ? slot.teacherName : null, slot.room]
    .filter(Boolean)
    .join(", ");
}
