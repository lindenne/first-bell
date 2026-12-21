"use client";

import { ArrowUpRight, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import {
  BackLink,
  Badge,
  Body,
  Button,
  Card,
  CardTitle,
  Divider,
  FilterPills,
  FormMessage,
  InsetPanel,
  Mono,
  Muted,
  PageTitle,
  SectionTitle,
  Select,
  Textarea,
} from "@/components/foundations";
import { AttachmentList } from "@/components/media/AttachmentList";
import {
  addReportCollaboratorAction,
  escalateReportToCounselorAction,
  sendStaffReportReplyAction,
  updateReportStatusAction,
} from "@/features/reports/actions";
import type {
  ReportStatus,
  StaffReportDetail,
} from "@/features/reports/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";

interface TeacherReportDetailViewProps {
  detail: StaffReportDetail;
  isCounselor: boolean;
}

function getStatusBadgeTone(status: ReportStatus) {
  if (status === "resolved") {
    return "green" as const;
  }

  if (status === "in_review") {
    return "blue" as const;
  }

  if (status === "dismissed") {
    return "neutral" as const;
  }

  return "orange" as const;
}

export function TeacherReportDetailView({
  detail,
  isCounselor,
}: TeacherReportDetailViewProps) {
  const router = useRouter();
  const { locale, dictionary } = useLocale();
  const copy = dictionary.reports;

  const [selectedStatus, setSelectedStatus] = useState<ReportStatus>(
    detail.status,
  );
  const [selectedTeacherId, setSelectedTeacherId] = useState("");
  const [replyVisibility, setReplyVisibility] = useState<"public" | "internal">(
    "public",
  );
  const [replyText, setReplyText] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleStatusSave(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await updateReportStatusAction({
        reportId: detail.id,
        status: selectedStatus,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to update status.");

        return;
      }

      router.refresh();
    });
  }

  function handleSendReply(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await sendStaffReportReplyAction({
        reportId: detail.id,
        message: replyText,
        isInternalNote: replyVisibility === "internal",
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to send reply.");

        return;
      }

      setReplyText("");
      router.refresh();
    });
  }

  function handleEscalate() {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await escalateReportToCounselorAction(detail.id);
      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to escalate report.");

        return;
      }

      router.refresh();
    });
  }

  function handleAddCollaborator(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedTeacherId) {
      return;
    }

    setErrorMessage(null);

    startTransition(async () => {
      const result = await addReportCollaboratorAction({
        reportId: detail.id,
        teacherId: selectedTeacherId,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to add teacher.");

        return;
      }

      setSelectedTeacherId("");
      router.refresh();
    });
  }

  const replyModeOptions: Array<{
    value: "public" | "internal";
    label: string;
  }> = [
    { value: "public", label: copy.publicReplyOption },
    { value: "internal", label: copy.internalNoteOption },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-3 border-b border-border-default pb-5">
        <BackLink href="/teacher/reports">{copy.backToReports}</BackLink>

        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={getStatusBadgeTone(detail.status)}>
                {copy.statuses[detail.status]}
              </Badge>

              <Badge tone="neutral">{copy.categories[detail.category]}</Badge>

              {!isCounselor && detail.routedToCounselor ? (
                <Badge tone="green">{copy.alreadyWithCounselor}</Badge>
              ) : null}

              <Mono>{formatShortDateTime(detail.createdAt, locale)}</Mono>
            </div>

            <PageTitle>{detail.location}</PageTitle>

            {detail.incidentDate ? (
              <Muted>{detail.incidentDate}</Muted>
            ) : null}
          </div>

          {!detail.routedToCounselor && !isCounselor ? (
            <Button
              size="sm"
              variant="secondary"
              disabled={isPending}
              onClick={handleEscalate}
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              <span>{copy.escalateToCounselor}</span>
            </Button>
          ) : null}
        </header>
      </div>

      {errorMessage ? (
        <FormMessage tone="error">{errorMessage}</FormMessage>
      ) : null}

      <Card className="space-y-4">
        <Body className="whitespace-pre-wrap">{detail.description}</Body>

        {detail.attachments.length > 0 ? (
          <AttachmentList attachments={detail.attachments} showImagePreviews />
        ) : null}
      </Card>

      <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle size="sm">{copy.statusLabel}</CardTitle>

        <form
          onSubmit={handleStatusSave}
          className="flex w-full items-center gap-2 sm:w-auto"
        >
          <Select
            compact
            fullWidth={false}
            aria-label={copy.statusLabel}
            value={selectedStatus}
            onChange={(event) =>
              setSelectedStatus(event.target.value as ReportStatus)
            }
            className="min-w-0 flex-1 sm:w-48 sm:flex-none"
          >
            <option value="new">{copy.statuses.new}</option>
            <option value="in_review">{copy.statuses.in_review}</option>
            <option value="resolved">{copy.statuses.resolved}</option>
            <option value="dismissed">{copy.statuses.dismissed}</option>
          </Select>

          <Button
            type="submit"
            size="sm"
            variant="accent"
            disabled={isPending}
            className="shrink-0"
          >
            {copy.updateStatus}
          </Button>
        </form>
      </Card>

      <Card className="space-y-3">
        <div className="space-y-1">
          <CardTitle size="sm">{copy.involvedStaffTitle}</CardTitle>
          <Muted size="sm">{copy.involvedStaffHint}</Muted>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {detail.routedToCounselor ? (
            <Badge tone="green">{copy.counselorBadge}</Badge>
          ) : null}

          {detail.assignedTeacherName ? (
            <Badge tone="blue">{detail.assignedTeacherName}</Badge>
          ) : null}

          {detail.collaborators.map((collaborator) => (
            <Badge
              key={collaborator.teacherId}
              tone={collaborator.isCounselor ? "green" : "blue"}
            >
              {collaborator.fullName}
            </Badge>
          ))}
        </div>

        {detail.availableTeachers.length > 0 ? (
          <form
            onSubmit={handleAddCollaborator}
            className="flex w-full items-center gap-2 pt-1 sm:w-auto"
          >
            <Select
              compact
              fullWidth={false}
              aria-label={copy.involvedStaffTitle}
              value={selectedTeacherId}
              disabled={isPending}
              onChange={(event) => setSelectedTeacherId(event.target.value)}
              className="min-w-0 flex-1 sm:w-64 sm:flex-none"
            >
              <option value="">{copy.involveTeacherPlaceholder}</option>

              {detail.availableTeachers.map((teacherOption) => (
                <option
                  key={teacherOption.teacherId}
                  value={teacherOption.teacherId}
                >
                  {teacherOption.fullName}
                  {teacherOption.isCounselor ? ` (${copy.counselorBadge})` : ""}
                </option>
              ))}
            </Select>

            <Button
              type="submit"
              size="sm"
              variant="secondary"
              disabled={isPending || !selectedTeacherId}
              className="shrink-0"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>{copy.involveTeacherAction}</span>
            </Button>
          </form>
        ) : null}
      </Card>

      <Card className="space-y-4">
        <SectionTitle>{copy.messagesHeading}</SectionTitle>

        {detail.messages.length > 0 ? (
          <div className="space-y-2.5">
            {detail.messages.map((messageItem) => (
              <InsetPanel key={messageItem.id} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={
                        messageItem.senderRole === "staff" ? "blue" : "orange"
                      }
                    >
                      {messageItem.senderLabel}
                    </Badge>

                    {messageItem.isInternalNote ? (
                      <Badge tone="neutral">{copy.internalNoteBadge}</Badge>
                    ) : null}
                  </div>

                  <Mono>
                    {formatShortDateTime(messageItem.createdAt, locale)}
                  </Mono>
                </div>

                <Body className="whitespace-pre-wrap">
                  {messageItem.message}
                </Body>
              </InsetPanel>
            ))}
          </div>
        ) : null}

        <Divider />

        <form onSubmit={handleSendReply} className="space-y-3">
          <FilterPills
            contained
            options={replyModeOptions}
            value={replyVisibility}
            onChange={setReplyVisibility}
          />

          <Textarea
            rows={3}
            required
            value={replyText}
            onChange={(event) => setReplyText(event.target.value)}
            placeholder={
              replyVisibility === "internal"
                ? copy.internalNotePlaceholder
                : copy.staffReplyPlaceholder
            }
          />

          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              variant="accent"
              disabled={isPending}
            >
              {copy.sendReply}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
