"use client";

import { Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import {
  BackLink,
  Badge,
  Body,
  Button,
  Card,
  CardTitle,
  DataTable,
  Dialog,
  DialogClose,
  DialogContent,
  FilePicker,
  FilterPills,
  FormField,
  FormMessage,
  Input,
  InsetPanel,
  Mono,
  Muted,
  PageTitle,
  TableBody,
  TableCell,
  TableEmptyRow,
  TableHead,
  TableHeaderCell,
  TablePagination,
  TableRow,
  TableToolbar,
  Textarea,
} from "@/components/foundations";
import { ClassCommentsPanel } from "@/components/comments/ClassCommentsPanel";
import { AttachmentList } from "@/components/media/AttachmentList";
import { VideoEmbed } from "@/components/media/VideoEmbed";
import type { ClassCommentItem } from "@/features/comments/types";
import {
  deleteAssignmentAction,
  gradeSubmissionAction,
  updateAssignmentAction,
} from "@/features/teacher/actions";
import type {
  TeacherAssignmentDetail,
  TeacherSubmissionRow,
} from "@/features/teacher/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { uploadFiles } from "@/lib/upload-client";

interface TeacherAssignmentViewProps {
  detail: TeacherAssignmentDetail;
  initialComments?: ClassCommentItem[];
}

type SubmissionFilter = "all" | "submitted" | "graded" | "missing";

const SUBMISSIONS_PAGE_SIZE = 10;

function formatDateForInput(dateValue: Date | null): string {
  if (!dateValue) {
    return "";
  }

  const parsed = new Date(dateValue);
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  const hours = String(parsed.getHours()).padStart(2, "0");
  const minutes = String(parsed.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function TeacherAssignmentView({
  detail,
  initialComments = [],
}: TeacherAssignmentViewProps) {
  const router = useRouter();
  const { locale, dictionary } = useLocale();
  const teacherCopy = dictionary.teacher;
  const studentCopy = dictionary.student;

  const [statusFilter, setStatusFilter] = useState<SubmissionFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [activeRow, setActiveRow] = useState<TeacherSubmissionRow | null>(null);
  const [scoreDraft, setScoreDraft] = useState("");
  const [feedbackDraft, setFeedbackDraft] = useState("");

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState(detail.title);
  const [editDescription, setEditDescription] = useState(detail.description);
  const [editDueAt, setEditDueAt] = useState(formatDateForInput(detail.dueAt));
  const [editMaxScore, setEditMaxScore] = useState(String(detail.maxScore));
  const [editVideoUrl, setEditVideoUrl] = useState(detail.videoUrl ?? "");
  const [editFiles, setEditFiles] = useState<File[]>([]);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const dueLabel =
    formatShortDateTime(detail.dueAt, locale) ?? studentCopy.noDueDate;

  const needsGradingCount = detail.rows.filter(
    (row) => row.status === "submitted",
  ).length;
  const gradedCount = detail.rows.filter(
    (row) => row.status === "graded",
  ).length;
  const missingCount = detail.rows.filter(
    (row) => row.status === "missing",
  ).length;

  const filteredRows = detail.rows.filter((row) => {
    const matchesStatus =
      statusFilter === "all" || row.status === statusFilter;
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const matchesSearch =
      normalizedQuery.length === 0 ||
      row.studentName.toLowerCase().includes(normalizedQuery) ||
      row.studentUsername.toLowerCase().includes(normalizedQuery);

    return matchesStatus && matchesSearch;
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRows.length / SUBMISSIONS_PAGE_SIZE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const visibleRows = filteredRows.slice(
    (safePage - 1) * SUBMISSIONS_PAGE_SIZE,
    safePage * SUBMISSIONS_PAGE_SIZE,
  );

  function openGradingDialog(row: TeacherSubmissionRow) {
    setActiveRow(row);
    setScoreDraft(row.score !== null ? String(row.score) : "");
    setFeedbackDraft(row.feedback ?? "");
    setErrorMessage(null);
  }

  function openEditAssignmentDialog() {
    setEditTitle(detail.title);
    setEditDescription(detail.description);
    setEditDueAt(formatDateForInput(detail.dueAt));
    setEditMaxScore(String(detail.maxScore));
    setEditVideoUrl(detail.videoUrl ?? "");
    setEditFiles([]);
    setErrorMessage(null);
    setIsEditOpen(true);
  }

  function handleSaveGrade(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeRow) {
      return;
    }

    setErrorMessage(null);

    startTransition(async () => {
      const result = await gradeSubmissionAction({
        assignmentId: detail.assignmentId,
        studentId: activeRow.studentId,
        score: Number(scoreDraft),
        feedback: feedbackDraft,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to save grade.");

        return;
      }

      setActiveRow(null);
      router.refresh();
    });
  }

  function handleUpdateAssignment(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      let uploadedIds: string[] = [];

      if (editFiles.length > 0) {
        const uploadResult = await uploadFiles(editFiles);
        if (uploadResult.error) {
          setErrorMessage(uploadResult.error);

          return;
        }
        uploadedIds = uploadResult.attachmentIds;
      }

      const result = await updateAssignmentAction({
        assignmentId: detail.assignmentId,
        title: editTitle,
        description: editDescription,
        dueAt: editDueAt || undefined,
        maxScore: Number(editMaxScore) || 100,
        videoUrl: editVideoUrl,
        attachmentIds: uploadedIds,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to update assignment.");

        return;
      }

      setIsEditOpen(false);
      router.refresh();
    });
  }

  function handleDeleteAssignment() {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await deleteAssignmentAction(detail.assignmentId);
      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to delete assignment.");

        return;
      }

      router.push(`/teacher/classes/${detail.classSubjectId}`);
      router.refresh();
    });
  }

  const filterOptions: Array<{ value: SubmissionFilter; label: string }> = [
    {
      value: "all",
      label: `${dictionary.common.all} (${detail.rows.length})`,
    },
    {
      value: "submitted",
      label: `${teacherCopy.filterNeedsGrading} (${needsGradingCount})`,
    },
    {
      value: "graded",
      label: `${teacherCopy.filterGraded} (${gradedCount})`,
    },
    {
      value: "missing",
      label: `${teacherCopy.filterMissing} (${missingCount})`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-3 border-b border-border-default pb-5">
        <BackLink href={`/teacher/classes/${detail.classSubjectId}`}>
          {detail.className} — {detail.subjectName}
        </BackLink>

        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Mono>
                {detail.className} · {detail.subjectCode}
              </Mono>

              <Badge tone="orange">
                {needsGradingCount} {teacherCopy.toGrade}
              </Badge>

              <Badge tone="green">
                {gradedCount} {teacherCopy.gradedLabel}
              </Badge>
            </div>

            <PageTitle>{detail.title}</PageTitle>

            <Muted>
              {studentCopy.dueLabel}: {dueLabel} · {studentCopy.maxScoreLabel}:{" "}
              {detail.maxScore}
            </Muted>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={openEditAssignmentDialog}
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>{teacherCopy.editAssignment}</span>
          </Button>
        </header>
      </div>

      <Card className="space-y-3">
        <Body>{detail.description}</Body>

        {detail.videoUrl ? (
          <VideoEmbed url={detail.videoUrl} title={detail.title} />
        ) : null}

        {detail.attachments.length > 0 ? (
          <AttachmentList attachments={detail.attachments} />
        ) : null}
      </Card>

      <Card padded={false} className="overflow-hidden">
        <TableToolbar>
          <FilterPills
            options={filterOptions}
            value={statusFilter}
            onChange={(nextFilter) => {
              setStatusFilter(nextFilter);
              setCurrentPage(1);
            }}
          />

          <Input
            type="search"
            compact
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setCurrentPage(1);
            }}
            placeholder={teacherCopy.searchStudentPlaceholder}
            className="w-full sm:w-64"
          />
        </TableToolbar>

        <DataTable>
          <TableHead>
            <TableHeaderCell>{teacherCopy.studentColumn}</TableHeaderCell>
            <TableHeaderCell>{teacherCopy.statusColumn}</TableHeaderCell>
            <TableHeaderCell>{teacherCopy.scoreColumn}</TableHeaderCell>
            <TableHeaderCell align="right">
              {teacherCopy.actionColumn}
            </TableHeaderCell>
          </TableHead>

          <TableBody>
            {visibleRows.length === 0 ? (
              <TableEmptyRow
                colSpan={4}
                message={teacherCopy.noMatchingStudents}
              />
            ) : (
              visibleRows.map((row) => (
                <TableRow key={row.studentId}>
                  <TableCell>
                    <div className="space-y-0.5">
                      <CardTitle size="sm">
                        {row.studentName}
                      </CardTitle>

                      <div className="flex flex-wrap items-center gap-2">
                        <Mono>{row.studentUsername}</Mono>

                        {row.attachments.length > 0 ? (
                          <Badge tone="blue" mono>
                            {row.attachments.length} file
                            {row.attachments.length > 1 ? "s" : ""}
                          </Badge>
                        ) : null}
                      </div>

                      {row.answerText ? (
                        <Muted size="sm" className="line-clamp-1 max-w-md">
                          {row.answerText}
                        </Muted>
                      ) : null}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="space-y-1">
                      {row.status === "graded" ? (
                        <Badge tone="green">{teacherCopy.gradedLabel}</Badge>
                      ) : row.status === "submitted" ? (
                        <Badge tone="orange">
                          {teacherCopy.filterNeedsGrading}
                        </Badge>
                      ) : (
                        <Badge tone="danger">{teacherCopy.missing}</Badge>
                      )}

                      {row.submittedAt ? (
                        <Mono className="block">
                          {studentCopy.submitted} ·{" "}
                          {formatShortDateTime(row.submittedAt, locale)}
                        </Mono>
                      ) : null}
                    </div>
                  </TableCell>

                  <TableCell>
                    <Mono className="text-ink-primary">
                      {row.score !== null
                        ? `${row.score} / ${detail.maxScore}`
                        : "—"}
                    </Mono>
                  </TableCell>

                  <TableCell align="right">
                    <Button
                      size="sm"
                      variant={
                        row.status === "submitted" ? "accent" : "secondary"
                      }
                      onClick={() => openGradingDialog(row)}
                    >
                      {row.status === "graded"
                        ? teacherCopy.editGradeAction
                        : teacherCopy.reviewGradeAction}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </DataTable>

        <TablePagination
          currentPage={safePage}
          totalItems={filteredRows.length}
          pageSize={SUBMISSIONS_PAGE_SIZE}
          previousLabel={dictionary.common.previous}
          nextLabel={dictionary.common.next}
          onPageChange={setCurrentPage}
        />
      </Card>

      <ClassCommentsPanel
        assignmentId={detail.assignmentId}
        initialComments={initialComments}
      />

      <Dialog
        open={isEditOpen}
        onOpenChange={(open) => {
          setIsEditOpen(open);
          setErrorMessage(null);
        }}
      >
        <DialogContent
          title={teacherCopy.editAssignment}
          closeLabel={dictionary.common.close}
        >
          <form onSubmit={handleUpdateAssignment} className="space-y-4">
            <FormField id="edit-assignment-title" label={teacherCopy.titleLabel}>
              <Input
                id="edit-assignment-title"
                required
                value={editTitle}
                onChange={(event) => setEditTitle(event.target.value)}
              />
            </FormField>

            <FormField
              id="edit-assignment-desc"
              label={teacherCopy.descriptionLabel}
            >
              <Textarea
                id="edit-assignment-desc"
                required
                rows={3}
                value={editDescription}
                onChange={(event) => setEditDescription(event.target.value)}
              />
            </FormField>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField
                id="edit-assignment-due"
                label={teacherCopy.dueDateLabel}
              >
                <Input
                  id="edit-assignment-due"
                  type="datetime-local"
                  value={editDueAt}
                  onChange={(event) => setEditDueAt(event.target.value)}
                />
              </FormField>

              <FormField
                id="edit-assignment-max"
                label={teacherCopy.maxScoreLabel}
              >
                <Input
                  id="edit-assignment-max"
                  type="number"
                  min={1}
                  max={1000}
                  value={editMaxScore}
                  onChange={(event) => setEditMaxScore(event.target.value)}
                />
              </FormField>
            </div>

            <FormField
              id="edit-assignment-video"
              label={teacherCopy.videoUrlLabel}
              hint={teacherCopy.videoUrlHint}
            >
              <Input
                id="edit-assignment-video"
                type="url"
                value={editVideoUrl}
                onChange={(event) => setEditVideoUrl(event.target.value)}
                placeholder={teacherCopy.videoUrlPlaceholder}
              />
            </FormField>

            {editVideoUrl.trim() ? (
              <VideoEmbed url={editVideoUrl} title="Assignment video preview" />
            ) : null}

            {detail.attachments.length > 0 ? (
              <AttachmentList
                attachments={detail.attachments}
                showImagePreviews={false}
              />
            ) : null}

            <FilePicker
              id="edit-assignment-files"
              label={teacherCopy.attachFilesLabel}
              hint={teacherCopy.attachFilesHint}
              accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"
              multiple
              fileNames={editFiles.map((fileItem) => fileItem.name)}
              onFilesSelected={setEditFiles}
            />

            {errorMessage ? (
              <FormMessage tone="error">{errorMessage}</FormMessage>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <Button
                type="button"
                variant="danger"
                size="sm"
                disabled={isPending}
                onClick={handleDeleteAssignment}
              >
                {teacherCopy.deleteAssignment}
              </Button>

              <div className="flex items-center gap-2">
                <DialogClose asChild>
                  <Button variant="secondary" size="sm">
                    {dictionary.common.cancel}
                  </Button>
                </DialogClose>

                <Button
                  type="submit"
                  variant="accent"
                  size="sm"
                  disabled={isPending}
                >
                  {isPending
                    ? dictionary.common.loading
                    : dictionary.common.save}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={activeRow !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setActiveRow(null);
            setErrorMessage(null);
          }
        }}
      >
        <DialogContent
          size="lg"
          title={activeRow ? activeRow.studentName : teacherCopy.gradeAction}
          description={
            activeRow
              ? `NIS ${activeRow.studentUsername} · ${detail.title}`
              : undefined
          }
          closeLabel={dictionary.common.close}
        >
          {activeRow ? (
            <form onSubmit={handleSaveGrade} className="space-y-4">
              <InsetPanel className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Mono>{teacherCopy.studentAnswerLabel}</Mono>

                  {activeRow.submittedAt ? (
                    <Mono>
                      {formatShortDateTime(activeRow.submittedAt, locale)}
                    </Mono>
                  ) : null}
                </div>

                {activeRow.status === "missing" ? (
                  <Muted className="text-accent-danger">
                    {teacherCopy.notSubmittedYet}
                  </Muted>
                ) : (
                  <div className="space-y-3">
                    {activeRow.answerText ? (
                      <Body className="whitespace-pre-wrap">
                        {activeRow.answerText}
                      </Body>
                    ) : null}

                    {activeRow.attachments.length > 0 ? (
                      <AttachmentList
                        attachments={activeRow.attachments}
                        showImagePreviews
                      />
                    ) : null}
                  </div>
                )}
              </InsetPanel>

              <FormField
                id="grade-score-input"
                label={`${teacherCopy.scoreColumn} (0 - ${detail.maxScore})`}
              >
                <Input
                  id="grade-score-input"
                  type="number"
                  required
                  min={0}
                  max={detail.maxScore}
                  value={scoreDraft}
                  onChange={(event) => setScoreDraft(event.target.value)}
                  placeholder={`0 - ${detail.maxScore}`}
                />
              </FormField>

              <FormField
                id="grade-feedback-input"
                label={studentCopy.teacherFeedbackLabel}
              >
                <Textarea
                  id="grade-feedback-input"
                  rows={3}
                  value={feedbackDraft}
                  onChange={(event) => setFeedbackDraft(event.target.value)}
                  placeholder={teacherCopy.feedbackPlaceholder}
                />
              </FormField>

              {errorMessage ? (
                <FormMessage tone="error">{errorMessage}</FormMessage>
              ) : null}

              <div className="flex justify-end gap-2 pt-1">
                <DialogClose asChild>
                  <Button variant="secondary" size="sm">
                    {dictionary.common.cancel}
                  </Button>
                </DialogClose>

                <Button
                  type="submit"
                  variant="accent"
                  size="sm"
                  disabled={isPending}
                >
                  {isPending
                    ? dictionary.common.loading
                    : teacherCopy.gradeAction}
                </Button>
              </div>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
