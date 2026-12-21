"use client";

import { useState } from "react";
import {
  Caption,
  Copy,
  Headline,
  PageContainer,
  PageHeader,
  SectionTitle,
} from "@/components/foundations";
import { ClassCommentsPanel } from "@/components/comments/ClassCommentsPanel";
import { AttachmentList } from "@/components/media/AttachmentList";
import { VideoEmbed } from "@/components/media/VideoEmbed";
import type { ClassCommentItem } from "@/features/comments/types";
import type { StudentAssignmentDetail } from "@/features/student/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { isDateOverdue, useClientNowMs } from "@/lib/use-client-now";
import { AnswerForm } from "./AnswerForm";
import { SentAnswer } from "./SentAnswer";

interface StudentAssignmentProps {
  detail: StudentAssignmentDetail;
  initialComments: ClassCommentItem[];
}

export function StudentAssignment({
  detail,
  initialComments,
}: StudentAssignmentProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.student;
  const teacherCopy = dictionary.teacher;
  const nowMs = useClientNowMs();
  const [isChanging, setIsChanging] = useState(false);

  const isGraded = detail.status === "graded";
  const isLate =
    detail.status === "pending" && isDateOverdue(detail.dueAt, nowMs);
  const dueDate = formatShortDateTime(detail.dueAt, locale);
  const dueText = dueDate
    ? fillCopy(teacherCopy.classwork.due, { date: dueDate })
    : copy.noDueDate;
  const isFormOpen =
    detail.status === "pending" || (detail.status === "submitted" && isChanging);

  return (
    <PageContainer className="space-y-10">
      <PageHeader
        title={detail.title}
        parentHref={`/student/subjects/${detail.classSubjectId}`}
        parentLabel={detail.subjectName}
        meta={
          <>
            {dueText}.{" "}
            {fillCopy(teacherCopy.assignment.outOf, { max: detail.maxScore })}.{" "}
            {isLate ? (
              <Caption tone="danger" emphasis>
                {copy.home.late}
              </Caption>
            ) : null}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="space-y-12">
          {isGraded ? (
            <section className="space-y-4">
              <SectionTitle>{copy.work.scoreTitle}</SectionTitle>

              <div className="space-y-2 border-t border-border-default pt-4">
                <Headline>
                  {detail.score} / {detail.maxScore}
                </Headline>

                {detail.feedback ? (
                  <Copy
                    tone="primary"
                    className="whitespace-pre-wrap wrap-break-word"
                  >
                    {detail.feedback}
                  </Copy>
                ) : null}

                <Caption className="block">{detail.teacherName}</Caption>
              </div>
            </section>
          ) : null}

          <section className="space-y-4">
            <SectionTitle>{teacherCopy.assignment.instructions}</SectionTitle>

            <Copy className="whitespace-pre-wrap wrap-break-word border-t border-border-default pt-4">
              {detail.description}
            </Copy>

            <VideoEmbed url={detail.videoUrl} title={detail.title} />

            <AttachmentList attachments={detail.assignmentAttachments} />
          </section>

          {isFormOpen ? (
            <AnswerForm detail={detail} onClose={() => setIsChanging(false)} />
          ) : (
            <SentAnswer detail={detail} onChange={() => setIsChanging(true)} />
          )}
        </div>

        <ClassCommentsPanel
          assignmentId={detail.assignmentId}
          initialComments={initialComments}
        />
      </div>
    </PageContainer>
  );
}
