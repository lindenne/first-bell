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
