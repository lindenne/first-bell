"use client";

import { ArrowRight, Pencil, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import {
  BackLink,
  Badge,
  Body,
  Button,
  Card,
  CardLink,
  CardTitle,
  DataTable,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  EmptyState,
  FilePicker,
  FilterPills,
  FormField,
  FormMessage,
  Input,
  Label,
  Mono,
  Muted,
  PageTitle,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TablePagination,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from "@/components/foundations";
import { PostCommentsButton } from "@/components/comments/PostCommentsButton";
import { AttachmentList } from "@/components/media/AttachmentList";
import { VideoEmbed } from "@/components/media/VideoEmbed";
import { TeacherAttendanceTab } from "@/components/teacher/TeacherAttendanceTab";
import { TeacherExamsTab } from "@/components/teacher/TeacherExamsTab";
import { TeacherGradebookTab } from "@/components/teacher/TeacherGradebookTab";
import type { TeacherClassAttendancePayload } from "@/features/attendance/types";
import type { ExamSummaryItem } from "@/features/exams/types";
import {
  createAssignmentAction,
  createPostAction,
  deletePostAction,
  updatePostAction,
} from "@/features/teacher/actions";
import type {
  TeacherClassDetail,
  TeacherClassTab,
  TeacherPostItem,
} from "@/features/teacher/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { uploadFiles } from "@/lib/upload-client";

interface TeacherClassViewProps {
  detail: TeacherClassDetail;
  initialAttendance?: TeacherClassAttendancePayload;
  exams?: ExamSummaryItem[];
  initialTab?: TeacherClassTab;
}

const ROSTER_PAGE_SIZE = 12;

export function TeacherClassView({
  detail,
  initialAttendance,
  exams = [],
  initialTab = "assignments",
}: TeacherClassViewProps) {
  const router = useRouter();
  const { locale, dictionary } = useLocale();
  const teacherCopy = dictionary.teacher;
  const studentCopy = dictionary.student;

  const [rosterPage, setRosterPage] = useState(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCreateAssignmentOpen, setIsCreateAssignmentOpen] = useState(false);
  const [assignmentFilter, setAssignmentFilter] = useState<
    "all" | "needs_grading" | "caught_up"
  >("all");
  const [assignmentSearch, setAssignmentSearch] = useState("");
  const [materialSearch, setMaterialSearch] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newVideoUrl, setNewVideoUrl] = useState("");
  const [newFiles, setNewFiles] = useState<File[]>([]);

  const [newAssignmentTitle, setNewAssignmentTitle] = useState("");
  const [newAssignmentDesc, setNewAssignmentDesc] = useState("");
  const [newAssignmentDueAt, setNewAssignmentDueAt] = useState("");
  const [newAssignmentMaxScore, setNewAssignmentMaxScore] = useState("100");
  const [newAssignmentVideoUrl, setNewAssignmentVideoUrl] = useState("");
  const [newAssignmentFiles, setNewAssignmentFiles] = useState<File[]>([]);

  const [editingPost, setEditingPost] = useState<TeacherPostItem | null>(null);
  const [editPostType, setEditPostType] = useState<"material" | "announcement">(
    "material",
  );
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editVideoUrl, setEditVideoUrl] = useState("");
  const [editFiles, setEditFiles] = useState<File[]>([]);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function openEditDialog(post: TeacherPostItem) {
    setEditingPost(post);
    setEditPostType(post.type);
    setEditTitle(post.title);
    setEditContent(post.content);
    setEditVideoUrl(post.videoUrl ?? "");
    setEditFiles([]);
    setErrorMessage(null);
  }

  function handleCreatePost(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      let uploadedIds: string[] = [];

      if (newFiles.length > 0) {
        const uploadResult = await uploadFiles(newFiles);
        if (uploadResult.error) {
          setErrorMessage(uploadResult.error);

          return;
        }
        uploadedIds = uploadResult.attachmentIds;
      }

      const result = await createPostAction({
        classSubjectIds: [detail.classSubjectId],
        type: "material",
        title: newTitle,
        content: newContent,
        videoUrl: newVideoUrl,
        attachmentIds: uploadedIds,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to publish material.");

        return;
      }

      setNewTitle("");
      setNewContent("");
      setNewVideoUrl("");
      setNewFiles([]);
      setIsCreateOpen(false);
      router.refresh();
    });
  }

  function handleCreateAssignment(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      let uploadedIds: string[] = [];

      if (newAssignmentFiles.length > 0) {
        const uploadResult = await uploadFiles(newAssignmentFiles);
        if (uploadResult.error) {
          setErrorMessage(uploadResult.error);

          return;
        }
        uploadedIds = uploadResult.attachmentIds;
      }

      const result = await createAssignmentAction({
        classSubjectIds: [detail.classSubjectId],
        title: newAssignmentTitle,
        description: newAssignmentDesc,
        videoUrl: newAssignmentVideoUrl,
        attachmentIds: uploadedIds,
        dueAt: newAssignmentDueAt || undefined,
        maxScore: Number(newAssignmentMaxScore) || 100,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to create assignment.");

        return;
      }

      setNewAssignmentTitle("");
      setNewAssignmentDesc("");
      setNewAssignmentDueAt("");
      setNewAssignmentMaxScore("100");
      setNewAssignmentVideoUrl("");
      setNewAssignmentFiles([]);
      setIsCreateAssignmentOpen(false);
      router.refresh();
    });
  }

  function handleUpdatePost(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingPost) {
      return;
    }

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

      const result = await updatePostAction({
        postId: editingPost.id,
        type: editPostType,
        title: editTitle,
        content: editContent,
        videoUrl: editVideoUrl,
        attachmentIds: uploadedIds,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to update post.");

        return;
      }

      setEditingPost(null);
      router.refresh();
    });
  }

  function handleDeletePost() {
    if (!editingPost) {
      return;
    }

    setErrorMessage(null);

    startTransition(async () => {
      const result = await deletePostAction(editingPost.id);
      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to delete post.");

        return;
      }

      setEditingPost(null);
      router.refresh();
    });
  }

  const postTypeOptions: Array<{
    value: "material" | "announcement";
    label: string;
  }> = [
    { value: "material", label: studentCopy.materialLabel },
    { value: "announcement", label: studentCopy.announcementLabel },
  ];

  const assignmentFilterOptions: Array<{
    value: "all" | "needs_grading" | "caught_up";
    label: string;
  }> = [
    {
      value: "all",
      label: `${dictionary.common.all} (${detail.assignments.length})`,
    },
    {
      value: "needs_grading",
      label: `${teacherCopy.filterNeedsGrading} (${
        detail.assignments.filter(
          (item) => item.submittedCount > item.gradedCount,
        ).length
      })`,
    },
    {
      value: "caught_up",
      label: `${teacherCopy.caughtUp} (${
        detail.assignments.filter(
          (item) => item.submittedCount <= item.gradedCount,
        ).length
      })`,
    },
  ];

  const normalizedAssignmentQuery = assignmentSearch.trim().toLowerCase();
  const filteredAssignments = detail.assignments.filter((assignment) => {
    const hasUngraded = assignment.submittedCount > assignment.gradedCount;
    const matchesFilter =
      assignmentFilter === "all" ||
      (assignmentFilter === "needs_grading" && hasUngraded) ||
      (assignmentFilter === "caught_up" && !hasUngraded);
    const matchesSearch =
      normalizedAssignmentQuery.length === 0 ||
      assignment.title.toLowerCase().includes(normalizedAssignmentQuery);

    return matchesFilter && matchesSearch;
  });

  const normalizedMaterialQuery = materialSearch.trim().toLowerCase();
  const filteredPosts = detail.posts.filter(
    (post) =>
      normalizedMaterialQuery.length === 0 ||
      post.title.toLowerCase().includes(normalizedMaterialQuery) ||
      post.content.toLowerCase().includes(normalizedMaterialQuery),
  );

  return (
    <div className="space-y-6">
      <div className="space-y-3 border-b border-border-default pb-5">
        <BackLink href="/teacher">{teacherCopy.backToDesk}</BackLink>

        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <Mono>
              {detail.className} · {detail.subjectCode}
            </Mono>
            <PageTitle>
              {detail.className} — {detail.subjectName}
            </PageTitle>
            <Muted>
              {detail.roster.length} {dictionary.common.students}
            </Muted>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Dialog
              open={isCreateOpen}
              onOpenChange={(open) => {
                setIsCreateOpen(open);
                setErrorMessage(null);
              }}
            >
              <DialogTrigger asChild>
                <Button variant="secondary" size="sm">
                  <Plus className="h-3.5 w-3.5" />
                  <span>{teacherCopy.postMaterial}</span>
                </Button>
              </DialogTrigger>

              <DialogContent
                title={`${teacherCopy.postMaterial} — ${detail.className}`}
                closeLabel={dictionary.common.close}
              >
                <form onSubmit={handleCreatePost} className="space-y-4">
                  <FormField
                    id="class-post-title"
                    label={teacherCopy.titleLabel}
                  >
                    <Input
                      id="class-post-title"
                      required
                      value={newTitle}
                      onChange={(event) => setNewTitle(event.target.value)}
                      placeholder="Chapter 4 Notes: Inequalities"
                    />
                  </FormField>

                  <FormField
                    id="class-post-content"
                    label={teacherCopy.descriptionLabel}
                  >
                    <Textarea
                      id="class-post-content"
                      required
                      rows={3}
                      value={newContent}
                      onChange={(event) => setNewContent(event.target.value)}
                      placeholder="Write study material or announcement..."
                    />
                  </FormField>

                  <FormField
                    id="class-post-video"
                    label={teacherCopy.videoUrlLabel}
                    hint={teacherCopy.videoUrlHint}
                  >
                    <Input
                      id="class-post-video"
                      type="url"
                      value={newVideoUrl}
                      onChange={(event) => setNewVideoUrl(event.target.value)}
                      placeholder={teacherCopy.videoUrlPlaceholder}
                    />
                  </FormField>

                  {newVideoUrl.trim() ? (
                    <VideoEmbed url={newVideoUrl} title="Video preview" />
                  ) : null}

                  <FilePicker
                    id="class-post-files"
                    label={teacherCopy.attachFilesLabel}
                    hint={teacherCopy.attachFilesHint}
                    accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"
                    multiple
                    fileNames={newFiles.map((fileItem) => fileItem.name)}
                    onFilesSelected={setNewFiles}
                  />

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
                        : dictionary.common.save}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>

            <Dialog
              open={isCreateAssignmentOpen}
              onOpenChange={(open) => {
                setIsCreateAssignmentOpen(open);
                setErrorMessage(null);
              }}
            >
              <DialogTrigger asChild>
                <Button variant="accent" size="sm">
                  <Plus className="h-3.5 w-3.5" />
                  <span>{teacherCopy.newAssignment}</span>
                </Button>
              </DialogTrigger>

              <DialogContent
                title={`${teacherCopy.newAssignment} — ${detail.className}`}
                closeLabel={dictionary.common.close}
              >
                <form onSubmit={handleCreateAssignment} className="space-y-4">
                  <FormField
                    id="class-assignment-title"
                    label={teacherCopy.titleLabel}
                  >
                    <Input
                      id="class-assignment-title"
                      required
                      value={newAssignmentTitle}
                      onChange={(event) =>
                        setNewAssignmentTitle(event.target.value)
                      }
                      placeholder="Chapter 4 Worksheet"
                    />
                  </FormField>

                  <FormField
                    id="class-assignment-desc"
                    label={teacherCopy.descriptionLabel}
                  >
                    <Textarea
                      id="class-assignment-desc"
                      required
                      rows={3}
                      value={newAssignmentDesc}
                      onChange={(event) =>
                        setNewAssignmentDesc(event.target.value)
                      }
                      placeholder="Instructions for students..."
                    />
                  </FormField>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FormField
                      id="class-assignment-due"
                      label={teacherCopy.dueDateLabel}
                    >
                      <Input
                        id="class-assignment-due"
                        type="datetime-local"
                        value={newAssignmentDueAt}
                        onChange={(event) =>
                          setNewAssignmentDueAt(event.target.value)
                        }
                      />
                    </FormField>

                    <FormField
                      id="class-assignment-max"
                      label={teacherCopy.maxScoreLabel}
                    >
                      <Input
                        id="class-assignment-max"
                        type="number"
                        min={1}
                        max={1000}
                        value={newAssignmentMaxScore}
                        onChange={(event) =>
                          setNewAssignmentMaxScore(event.target.value)
                        }
                      />
                    </FormField>
                  </div>

                  <FormField
                    id="class-assignment-video"
                    label={teacherCopy.videoUrlLabel}
                    hint={teacherCopy.videoUrlHint}
                  >
                    <Input
                      id="class-assignment-video"
                      type="url"
                      value={newAssignmentVideoUrl}
                      onChange={(event) =>
                        setNewAssignmentVideoUrl(event.target.value)
                      }
                      placeholder={teacherCopy.videoUrlPlaceholder}
                    />
                  </FormField>

                  {newAssignmentVideoUrl.trim() ? (
                    <VideoEmbed
                      url={newAssignmentVideoUrl}
                      title="Video preview"
                    />
                  ) : null}

                  <FilePicker
                    id="class-assignment-files"
                    label={teacherCopy.attachFilesLabel}
                    hint={teacherCopy.attachFilesHint}
                    accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"
                    multiple
                    fileNames={newAssignmentFiles.map(
                      (fileItem) => fileItem.name,
                    )}
                    onFilesSelected={setNewAssignmentFiles}
                  />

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
                        : dictionary.common.save}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </header>
      </div>

      <Tabs defaultValue={initialTab}>
        <TabsList>
          <TabsTrigger value="assignments">
            {studentCopy.assignmentsTab} ({detail.assignments.length})
          </TabsTrigger>

          <TabsTrigger value="materials">
            {studentCopy.materialsTab} ({detail.posts.length})
          </TabsTrigger>

          <TabsTrigger value="roster">
            {teacherCopy.rosterTab} ({detail.roster.length})
          </TabsTrigger>

          <TabsTrigger value="grades">{teacherCopy.gradesTab}</TabsTrigger>

          <TabsTrigger value="exams">
            {dictionary.exams.tabLabel} ({exams.length})
          </TabsTrigger>

          {initialAttendance ? (
            <TabsTrigger value="attendance">
              {dictionary.attendance.tabLabel}
            </TabsTrigger>
          ) : null}
        </TabsList>

        <TabsContent value="assignments" className="space-y-4">
          {detail.assignments.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <FilterPills
                contained
                options={assignmentFilterOptions}
                value={assignmentFilter}
                onChange={setAssignmentFilter}
              />

              <Input
                type="search"
                compact
                value={assignmentSearch}
                onChange={(event) => setAssignmentSearch(event.target.value)}
                placeholder={studentCopy.searchAssignmentsPlaceholder}
                className="w-full sm:w-64"
              />
            </div>
          ) : null}

          {filteredAssignments.length === 0 ? (
            <EmptyState
              title={teacherCopy.noSubmissionsTitle}
              description={
                detail.assignments.length > 0
                  ? studentCopy.noMatchingAssignments
                  : teacherCopy.noSubmissionsDescription
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredAssignments.map((assignment) => {
                const dueLabel =
                  formatShortDateTime(assignment.dueAt, locale) ??
                  studentCopy.noDueDate;

                return (
                  <CardLink
                    key={assignment.assignmentId}
                    href={`/teacher/assignments/${assignment.assignmentId}`}
                    className="flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <CardTitle>{assignment.title}</CardTitle>
                      <Muted size="sm">
                        {studentCopy.dueLabel}: {dueLabel} ·{" "}
                        {studentCopy.maxScoreLabel}: {assignment.maxScore}
                      </Muted>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge tone="blue">
                        {assignment.submittedCount}/{assignment.totalStudents}{" "}
                        {teacherCopy.turnedIn}
                      </Badge>

                      <Badge tone="green">
                        {assignment.gradedCount} {teacherCopy.gradedLabel}
                      </Badge>

                      <ArrowRight className="h-4 w-4 text-ink-secondary" />
                    </div>
                  </CardLink>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="materials" className="space-y-4">
          {detail.posts.length > 0 ? (
            <div className="flex justify-end">
              <Input
                type="search"
                compact
                value={materialSearch}
                onChange={(event) => setMaterialSearch(event.target.value)}
                placeholder={studentCopy.searchMaterialsPlaceholder}
                className="w-full sm:w-64"
              />
            </div>
          ) : null}

          {filteredPosts.length === 0 ? (
            <EmptyState
              title={studentCopy.emptyMaterialsTitle}
              description={
                detail.posts.length > 0
                  ? studentCopy.noMatchingMaterials
                  : studentCopy.emptyMaterialsDescription
              }
            />
          ) : (
            <div className="space-y-4">
              {filteredPosts.map((post) => {
                const postedAt = formatShortDateTime(post.createdAt, locale);

                return (
                  <Card key={post.id} className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge
                          tone={post.type === "material" ? "blue" : "neutral"}
                        >
                          {post.type === "material"
                            ? studentCopy.materialLabel
                            : studentCopy.announcementLabel}
                        </Badge>

                        {postedAt ? <Mono>{postedAt}</Mono> : null}
                      </div>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditDialog(post)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>{teacherCopy.editPost}</span>
                      </Button>
                    </div>

                    <div className="space-y-1.5">
                      <CardTitle>{post.title}</CardTitle>
                      <Body>{post.content}</Body>
                    </div>

                    {post.videoUrl ? (
                      <VideoEmbed url={post.videoUrl} title={post.title} />
                    ) : null}

                    {post.attachments.length > 0 ? (
                      <AttachmentList attachments={post.attachments} />
                    ) : null}

                    <div className="flex justify-end border-t border-border-default pt-2.5">
                      <PostCommentsButton
                        postId={post.id}
                        postTitle={post.title}
                        initialCount={post.commentCount}
                      />
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="roster">
          {(() => {
            const totalRosterPages = Math.max(
              1,
              Math.ceil(detail.roster.length / ROSTER_PAGE_SIZE),
            );
            const safeRosterPage = Math.min(rosterPage, totalRosterPages);
            const visibleRoster = detail.roster.slice(
              (safeRosterPage - 1) * ROSTER_PAGE_SIZE,
              safeRosterPage * ROSTER_PAGE_SIZE,
            );

            return (
              <Card padded={false} className="overflow-hidden">
                <DataTable>
                  <TableHead subtle>
                    <TableHeaderCell>NIS</TableHeaderCell>
                    <TableHeaderCell>
                      {teacherCopy.studentColumn}
                    </TableHeaderCell>
                  </TableHead>

                  <TableBody>
                    {visibleRoster.map((student) => (
                      <TableRow key={student.studentId}>
                        <TableCell>
                          <Mono>{student.username}</Mono>
                        </TableCell>

                        <TableCell>
                          <Body>{student.fullName}</Body>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </DataTable>

                <TablePagination
                  currentPage={safeRosterPage}
                  totalItems={detail.roster.length}
                  pageSize={ROSTER_PAGE_SIZE}
                  previousLabel={dictionary.common.previous}
                  nextLabel={dictionary.common.next}
                  onPageChange={setRosterPage}
                />
              </Card>
            );
          })()}
        </TabsContent>

        <TabsContent value="grades">
          <TeacherGradebookTab
            className={detail.className}
            subjectCode={detail.subjectCode}
            assignments={detail.assignments}
            rows={detail.gradebook}
          />
        </TabsContent>

        <TabsContent value="exams">
          <TeacherExamsTab
            classSubjectId={detail.classSubjectId}
            exams={exams}
          />
        </TabsContent>

        {initialAttendance ? (
          <TabsContent value="attendance">
            <TeacherAttendanceTab
              roster={detail.roster}
              initialAttendance={initialAttendance}
            />
          </TabsContent>
        ) : null}
      </Tabs>

      <Dialog
        open={editingPost !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setEditingPost(null);
            setErrorMessage(null);
          }
        }}
      >
        <DialogContent
          title={`${teacherCopy.editPost} — ${
            editPostType === "material"
              ? studentCopy.materialLabel
              : studentCopy.announcementLabel
          }`}
          closeLabel={dictionary.common.close}
        >
          <form onSubmit={handleUpdatePost} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="block">{teacherCopy.postTypeLabel}</Label>

              <FilterPills
                contained
                options={postTypeOptions}
                value={editPostType}
                onChange={setEditPostType}
              />
            </div>

            <FormField id="edit-post-title" label={teacherCopy.titleLabel}>
              <Input
                id="edit-post-title"
                required
                value={editTitle}
                onChange={(event) => setEditTitle(event.target.value)}
              />
            </FormField>

            <FormField
              id="edit-post-content"
              label={teacherCopy.descriptionLabel}
            >
              <Textarea
                id="edit-post-content"
                required
                rows={3}
                value={editContent}
                onChange={(event) => setEditContent(event.target.value)}
              />
            </FormField>

            <FormField
              id="edit-post-video"
              label={teacherCopy.videoUrlLabel}
              hint={teacherCopy.videoUrlHint}
            >
              <Input
                id="edit-post-video"
                type="url"
                value={editVideoUrl}
                onChange={(event) => setEditVideoUrl(event.target.value)}
                placeholder={teacherCopy.videoUrlPlaceholder}
              />
            </FormField>

            {editVideoUrl.trim() ? (
              <VideoEmbed url={editVideoUrl} title="Edited video preview" />
            ) : null}

            {editingPost && editingPost.attachments.length > 0 ? (
              <AttachmentList
                attachments={editingPost.attachments}
                showImagePreviews={false}
              />
            ) : null}

            <FilePicker
              id="edit-post-files"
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
                onClick={handleDeletePost}
              >
                {teacherCopy.deletePost}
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
    </div>
  );
}
