import type { GuideStepKind } from "@/features/admin/types";

export const STEP_LINKS: Record<GuideStepKind, string> = {
  year: "/admin/academic-years",
  subjects: "/admin/subjects",
  classes: "/admin/classes",
  teachers: "/admin/users/import?kind=teacher",
  students: "/admin/users/import?kind=student",
  lessons: "/admin/classes?step=lessons",
  timetable: "/admin/schedule",
};
