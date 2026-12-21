export interface WorkspaceNavItem {
  href: string;
  labelKey:
    | "yourClasses"
    | "overviewTitle"
    | "announcements"
    | "schedule"
    | "attendance"
    | "classes"
    | "subjects"
    | "users"
    | "academicYears"
    | "schoolSettings";
  iconName:
    | "desk"
    | "overview"
    | "announcements"
    | "schedule"
    | "attendance"
    | "classes"
    | "subjects"
    | "users"
    | "terms"
    | "settings";
}
