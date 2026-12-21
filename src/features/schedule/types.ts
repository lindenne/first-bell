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
    teacherName: string;
  }>;
}

export interface AdminSchedulePageData {
  academicYearName: string;
  classes: AdminScheduleClassOption[];
  slots: ScheduleSlotItem[];
}

export interface TeachingDay {
  todaySlots: ScheduleSlotItem[];
  currentSlot: ScheduleSlotItem | null;
  nextSlot: ScheduleSlotItem | null;
  upcomingSlot: ScheduleSlotItem | null;
  endedSlotIds: string[];
  progress: number;
}
