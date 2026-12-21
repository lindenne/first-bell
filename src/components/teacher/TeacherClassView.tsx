"use client";

import {
  PageHeader,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/foundations";
import type { TeacherClassAttendancePayload } from "@/features/attendance/types";
import type { ExamSummaryItem } from "@/features/exams/types";
import type {
  TeacherClassDetail,
  TeacherClassTab,
} from "@/features/teacher/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { TeacherAttendance } from "./attendance/TeacherAttendance";
import { AssignmentList } from "./classwork/AssignmentList";
import { MaterialList } from "./classwork/MaterialList";
import { StudentList } from "./classwork/StudentList";
import { TeacherGrades } from "./grades/TeacherGrades";
import { PublishDialog } from "./PublishDialog";
import { TeacherExamsTab } from "./TeacherExamsTab";

interface TeacherClassViewProps {
  detail: TeacherClassDetail;
  attendance: TeacherClassAttendancePayload;
  exams: ExamSummaryItem[];
  initialTab?: TeacherClassTab;
}

export function TeacherClassView({
  detail,
  attendance,
  exams,
  initialTab = "assignments",
}: TeacherClassViewProps) {
  const { dictionary } = useLocale();
  const teacherCopy = dictionary.teacher;
  const studentCount = detail.roster.length;
  const publishTargets = [
    {
      classSubjectId: detail.classSubjectId,
      className: detail.className,
      subjectName: detail.subjectName,
    },
  ];

  const tabs: Array<{ value: TeacherClassTab; label: string; count?: number }> =
    [
      {
        value: "assignments",
        label: dictionary.student.assignmentsTab,
        count: detail.assignments.length,
      },
      {
        value: "materials",
        label: dictionary.student.materialsTab,
        count: detail.posts.length,
      },
      { value: "roster", label: teacherCopy.rosterTab, count: studentCount },
      { value: "grades", label: teacherCopy.gradesTab },
      {
        value: "exams",
        label: dictionary.exams.tabLabel,
        count: exams.length,
      },
      { value: "attendance", label: dictionary.attendance.tabLabel },
    ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${detail.className} ${detail.subjectName}`}
        meta={
          studentCount === 1
            ? teacherCopy.home.oneStudent
            : fillCopy(teacherCopy.home.studentCount, { count: studentCount })
        }
      >
        <PublishDialog kind="material" classes={publishTargets} />

        <PublishDialog kind="assignment" classes={publishTargets} />
      </PageHeader>

      <Tabs defaultValue={initialTab}>
        <TabsList plain>
          {tabs.map((tab) => (
            <TabsTrigger key={tab.value} plain value={tab.value}>
              {tab.label} {tab.count}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="assignments" className="pt-2">
          <AssignmentList assignments={detail.assignments} />
        </TabsContent>

        <TabsContent value="materials" className="pt-4">
          <MaterialList posts={detail.posts} />
        </TabsContent>

        <TabsContent value="roster" className="pt-4">
          <StudentList students={detail.roster} />
        </TabsContent>

        <TabsContent value="grades" className="pt-4">
          <TeacherGrades
            className={detail.className}
            subjectCode={detail.subjectCode}
            assignments={detail.assignments}
            rows={detail.gradebook}
          />
        </TabsContent>

        <TabsContent value="exams" className="pt-4">
          <TeacherExamsTab
            classSubjectId={detail.classSubjectId}
            exams={exams}
          />
        </TabsContent>

        {/* Stays mounted so unsaved marks survive a look at another tab. */}
        <TabsContent
          forceMount
          value="attendance"
          className="pt-4 data-[state=inactive]:hidden"
        >
          <TeacherAttendance
            roster={detail.roster}
            initialAttendance={attendance}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
