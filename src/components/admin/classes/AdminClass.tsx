"use client";

import {
  PageHeader,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/foundations";
import type { AdminClassDetail } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { ClassStudents } from "./ClassStudents";
import { ClassTeachersForm } from "./ClassTeachersForm";
import { EditClassDialog } from "./EditClassDialog";

interface AdminClassProps {
  detail: AdminClassDetail;
}

export function AdminClass({ detail }: AdminClassProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.classPage;

  return (
    <div className="space-y-8">
      <PageHeader
        parentHref="/admin/classes"
        parentLabel={dictionary.admin.classes}
        title={fillCopy(copy.title, { name: detail.name })}
        meta={detail.academicYearName}
      >
        <EditClassDialog detail={detail} />
      </PageHeader>

      <Tabs defaultValue="teachers">
        <TabsList plain>
          <TabsTrigger plain value="teachers">
            {copy.teachersTab}
          </TabsTrigger>

          <TabsTrigger plain value="students">
            {copy.studentsTab} {detail.students.length}
          </TabsTrigger>
        </TabsList>

        <TabsContent
          value="teachers"
          forceMount
          className="mt-8 data-[state=inactive]:hidden"
        >
          <ClassTeachersForm detail={detail} />
        </TabsContent>

        <TabsContent value="students" className="mt-8">
          <ClassStudents detail={detail} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
