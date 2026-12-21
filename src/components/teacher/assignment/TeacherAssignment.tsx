"use client";

import { useState } from "react";
import {
  Button,
  Copy,
  PageHeader,
  SectionTitle,
} from "@/components/foundations";
import { ClassCommentsPanel } from "@/components/comments/ClassCommentsPanel";
import { AttachmentList } from "@/components/media/AttachmentList";
import { VideoEmbed } from "@/components/media/VideoEmbed";
import type { ClassCommentItem } from "@/features/comments/types";
import type { TeacherAssignmentDetail } from "@/features/teacher/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { EditAssignmentDialog } from "./EditAssignmentDialog";
import { GradeDialog } from "./GradeDialog";
import { SubmissionList } from "./SubmissionList";

interface TeacherAssignmentProps {
  detail: TeacherAssignmentDetail;
  initialComments: ClassCommentItem[];
}

export function TeacherAssignment({
  detail,
  initialComments,
}: TeacherAssignmentProps) {
  const { locale, dictionary } = useLocale();
  const teacherCopy = dictionary.teacher;
  const copy = teacherCopy.assignment;
  const [isEditing, setIsEditing] = useState(false);
  const [gradingStudentId, setGradingStudentId] = useState<string | null>(null);

  const dueDate = formatShortDateTime(detail.dueAt, locale);
  const gradingRow = detail.rows.find(
    (row) => row.studentId === gradingStudentId,
  );
  const waitingRows = detail.rows.filter(
    (row) => row.status === "submitted" && row.studentId !== gradingStudentId,
  );

  return (
    <div className="space-y-12">
      <PageHeader
        title={detail.title}
        parentHref={`/teacher/classes/${detail.classSubjectId}`}
        parentLabel={`${detail.className} ${detail.subjectName}`}
        meta={`${
          dueDate
            ? fillCopy(teacherCopy.classwork.due, { date: dueDate })
            : dictionary.student.noDueDate
        }. ${fillCopy(copy.outOf, { max: detail.maxScore })}.`}
      >
        <Button variant="secondary" onClick={() => setIsEditing(true)}>
          {teacherCopy.editAssignment}
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <SubmissionList
          detail={detail}
          onGrade={(row) => setGradingStudentId(row.studentId)}
        />

        <div className="space-y-12">
          <section className="space-y-5">
            <SectionTitle>{copy.instructions}</SectionTitle>

            <Copy className="whitespace-pre-wrap wrap-break-word border-t border-border-default pt-4">
              {detail.description}
            </Copy>

            <VideoEmbed url={detail.videoUrl} title={detail.title} />

            <AttachmentList attachments={detail.attachments} />
          </section>

          <ClassCommentsPanel
            assignmentId={detail.assignmentId}
            initialComments={initialComments}
          />
        </div>
      </div>

      {isEditing ? (
        <EditAssignmentDialog
          detail={detail}
          onClose={() => setIsEditing(false)}
        />
      ) : null}

      {gradingRow ? (
        <GradeDialog
          key={gradingRow.studentId}
          detail={detail}
          row={gradingRow}
          waitingCount={waitingRows.length}
          onNext={() => setGradingStudentId(waitingRows[0]?.studentId ?? null)}
          onClose={() => setGradingStudentId(null)}
        />
      ) : null}
    </div>
  );
}
