"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import {
  ActionCue,
  Badge,
  Button,
  CardLink,
  CardTitle,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  Divider,
  EmptyState,
  FilePicker,
  FormField,
  FormMessage,
  getRotatedAccent,
  Input,
  Kicker,
  Label,
  Muted,
  PageTitle,
  SelectChip,
  Textarea,
} from "@/components/foundations";
import { SchoolAnnouncementsBanner } from "@/components/announcements/SchoolAnnouncementsBanner";
import { VideoEmbed } from "@/components/media/VideoEmbed";
import { WeeklyScheduleCard } from "@/components/schedule/WeeklyScheduleCard";
import type { SchoolAnnouncementItem } from "@/features/announcements/types";
import type { ScheduleSlotItem } from "@/features/schedule/types";
import {
  createAssignmentAction,
  createPostAction,
} from "@/features/teacher/actions";
import type { TeacherDeskOverview } from "@/features/teacher/types";
import { useLocale } from "@/lib/i18n/context";
import { uploadFiles } from "@/lib/upload-client";

interface TeacherDeskViewProps {
  overview: TeacherDeskOverview;
  announcements?: SchoolAnnouncementItem[];
  scheduleSlots?: ScheduleSlotItem[];
}

export function TeacherDeskView({
  overview,
  announcements = [],
  scheduleSlots = [],
}: TeacherDeskViewProps) {
  const router = useRouter();
  const { dictionary } = useLocale();
  const copy = dictionary.teacher;

  const [isMaterialOpen, setIsMaterialOpen] = useState(false);
  const [isAssignmentOpen, setIsAssignmentOpen] = useState(false);
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>(
    overview.assignedClasses.map((item) => item.classSubjectId),
  );
  const [materialTitle, setMaterialTitle] = useState("");
  const [materialBody, setMaterialBody] = useState("");
  const [materialVideoUrl, setMaterialVideoUrl] = useState("");
  const [materialFiles, setMaterialFiles] = useState<File[]>([]);

  const [assignmentTitle, setAssignmentTitle] = useState("");
  const [assignmentDesc, setAssignmentDesc] = useState("");
  const [assignmentVideoUrl, setAssignmentVideoUrl] = useState("");
  const [assignmentFiles, setAssignmentFiles] = useState<File[]>([]);
  const [assignmentDueAt, setAssignmentDueAt] = useState("");
  const [assignmentMaxScore, setAssignmentMaxScore] = useState("100");

  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function toggleClassSelection(classSubjectId: string) {
    setSelectedClassIds((currentIds) =>
      currentIds.includes(classSubjectId)
        ? currentIds.filter((existingId) => existingId !== classSubjectId)
        : [...currentIds, classSubjectId],
    );
  }

  function handleCreateMaterial(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    startTransition(async () => {
      let uploadedIds: string[] = [];

      if (materialFiles.length > 0) {
        const uploadResult = await uploadFiles(materialFiles);
        if (uploadResult.error) {
          setFormError(uploadResult.error);

          return;
        }
        uploadedIds = uploadResult.attachmentIds;
      }

      const result = await createPostAction({
        classSubjectIds: selectedClassIds,
        type: "material",
        title: materialTitle,
        content: materialBody,
        videoUrl: materialVideoUrl,
        attachmentIds: uploadedIds,
      });

      if (!result.ok) {
        setFormError(result.error ?? "Failed to publish material.");

        return;
      }

      setMaterialTitle("");
      setMaterialBody("");
      setMaterialVideoUrl("");
      setMaterialFiles([]);
      setIsMaterialOpen(false);
      router.refresh();
    });
  }

  function handleCreateAssignment(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    startTransition(async () => {
      let uploadedIds: string[] = [];

      if (assignmentFiles.length > 0) {
        const uploadResult = await uploadFiles(assignmentFiles);
        if (uploadResult.error) {
          setFormError(uploadResult.error);

          return;
        }
        uploadedIds = uploadResult.attachmentIds;
      }

      const result = await createAssignmentAction({
        classSubjectIds: selectedClassIds,
        title: assignmentTitle,
        description: assignmentDesc,
        videoUrl: assignmentVideoUrl,
        attachmentIds: uploadedIds,
        dueAt: assignmentDueAt || undefined,
        maxScore: Number(assignmentMaxScore) || 100,
      });

      if (!result.ok) {
        setFormError(result.error ?? "Failed to create assignment.");

        return;
      }

      setAssignmentTitle("");
      setAssignmentDesc("");
      setAssignmentVideoUrl("");
      setAssignmentFiles([]);
      setAssignmentDueAt("");
      setAssignmentMaxScore("100");
      setIsAssignmentOpen(false);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-default pb-5">
        <div className="space-y-1">
          <Kicker>{copy.deskKicker}</Kicker>
          <PageTitle>
            {copy.greetingPrefix} {overview.teacherName}
          </PageTitle>
          <Muted>
            {overview.academicYearName} · {copy.teachingCountPrefix}{" "}
            {overview.assignedClasses.length} {copy.classesUnit}
          </Muted>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Dialog
            open={isMaterialOpen}
            onOpenChange={(open) => {
              setIsMaterialOpen(open);
              setFormError(null);
            }}
          >
            <DialogTrigger asChild>
              <Button variant="secondary" size="sm">
                <Plus className="h-3.5 w-3.5" />
                <span>{copy.postMaterial}</span>
              </Button>
            </DialogTrigger>

            <DialogContent
              title={copy.postMaterial}
              description={copy.publishClassesHint}
              closeLabel={dictionary.common.close}
            >
              <form onSubmit={handleCreateMaterial} className="space-y-4">
                <div className="space-y-2">
                  <Label className="block">{copy.publishClassesLabel}</Label>

                  <div className="flex flex-wrap gap-2">
                    {overview.assignedClasses.map((assignedClass) => (
                      <SelectChip
                        key={assignedClass.classSubjectId}
                        selected={selectedClassIds.includes(
                          assignedClass.classSubjectId,
                        )}
                        onClick={() =>
                          toggleClassSelection(assignedClass.classSubjectId)
                        }
                      >
                        {assignedClass.className} {assignedClass.subjectCode}
                      </SelectChip>
                    ))}
                  </div>
                </div>

                <FormField id="material-title" label={copy.titleLabel}>
                  <Input
                    id="material-title"
                    required
                    value={materialTitle}
                    onChange={(event) => setMaterialTitle(event.target.value)}
                    placeholder="Chapter 4 Notes: Inequalities"
                  />
                </FormField>

                <FormField id="material-body" label={copy.descriptionLabel}>
                  <Textarea
                    id="material-body"
                    required
                    rows={3}
                    value={materialBody}
                    onChange={(event) => setMaterialBody(event.target.value)}
                    placeholder="Write study notes or announcement details..."
                  />
                </FormField>

                <FormField
                  id="material-video-url"
                  label={copy.videoUrlLabel}
                  hint={copy.videoUrlHint}
                >
                  <Input
                    id="material-video-url"
                    type="url"
                    value={materialVideoUrl}
                    onChange={(event) =>
                      setMaterialVideoUrl(event.target.value)
                    }
                    placeholder={copy.videoUrlPlaceholder}
                  />
                </FormField>

                {materialVideoUrl.trim() ? (
                  <VideoEmbed url={materialVideoUrl} title="Video preview" />
                ) : null}

                <FilePicker
                  id="material-files"
                  label={copy.attachFilesLabel}
                  hint={copy.attachFilesHint}
                  accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"
                  multiple
                  fileNames={materialFiles.map((fileItem) => fileItem.name)}
                  onFilesSelected={setMaterialFiles}
                />

                {formError ? (
                  <FormMessage tone="error">{formError}</FormMessage>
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
            open={isAssignmentOpen}
            onOpenChange={(open) => {
              setIsAssignmentOpen(open);
              setFormError(null);
            }}
          >
            <DialogTrigger asChild>
              <Button variant="accent" size="sm">
                <Plus className="h-3.5 w-3.5" />
                <span>{copy.newAssignment}</span>
              </Button>
            </DialogTrigger>

            <DialogContent
              title={copy.newAssignment}
              description={copy.publishClassesHint}
              closeLabel={dictionary.common.close}
            >
              <form onSubmit={handleCreateAssignment} className="space-y-4">
                <div className="space-y-2">
                  <Label className="block">{copy.publishClassesLabel}</Label>

                  <div className="flex flex-wrap gap-2">
                    {overview.assignedClasses.map((assignedClass) => (
                      <SelectChip
                        key={assignedClass.classSubjectId}
                        selected={selectedClassIds.includes(
                          assignedClass.classSubjectId,
                        )}
                        onClick={() =>
                          toggleClassSelection(assignedClass.classSubjectId)
                        }
                      >
                        {assignedClass.className} {assignedClass.subjectCode}
                      </SelectChip>
                    ))}
                  </div>
                </div>

                <FormField id="assignment-title" label={copy.titleLabel}>
                  <Input
                    id="assignment-title"
                    required
                    value={assignmentTitle}
                    onChange={(event) => setAssignmentTitle(event.target.value)}
                    placeholder="Linear Equations Practice"
                  />
                </FormField>

                <FormField id="assignment-desc" label={copy.descriptionLabel}>
                  <Textarea
                    id="assignment-desc"
                    required
                    rows={3}
                    value={assignmentDesc}
                    onChange={(event) => setAssignmentDesc(event.target.value)}
                    placeholder="Instructions for students..."
                  />
                </FormField>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField id="assignment-due" label={copy.dueDateLabel}>
                    <Input
                      id="assignment-due"
                      type="datetime-local"
                      value={assignmentDueAt}
                      onChange={(event) =>
                        setAssignmentDueAt(event.target.value)
                      }
                    />
                  </FormField>

                  <FormField id="assignment-max" label={copy.maxScoreLabel}>
                    <Input
                      id="assignment-max"
                      type="number"
                      min={1}
                      max={1000}
                      value={assignmentMaxScore}
                      onChange={(event) =>
                        setAssignmentMaxScore(event.target.value)
                      }
                    />
                  </FormField>
                </div>

                <FormField
                  id="assignment-video-url"
                  label={copy.videoUrlLabel}
                  hint={copy.videoUrlHint}
                >
                  <Input
                    id="assignment-video-url"
                    type="url"
                    value={assignmentVideoUrl}
                    onChange={(event) =>
                      setAssignmentVideoUrl(event.target.value)
                    }
                    placeholder={copy.videoUrlPlaceholder}
                  />
                </FormField>

                {assignmentVideoUrl.trim() ? (
                  <VideoEmbed url={assignmentVideoUrl} title="Video preview" />
                ) : null}

                <FilePicker
                  id="assignment-files"
                  label={copy.attachFilesLabel}
                  hint={copy.attachFilesHint}
                  accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"
                  multiple
                  fileNames={assignmentFiles.map((fileItem) => fileItem.name)}
                  onFilesSelected={setAssignmentFiles}
                />

                {formError ? (
                  <FormMessage tone="error">{formError}</FormMessage>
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

      <SchoolAnnouncementsBanner announcements={announcements} />

      <WeeklyScheduleCard role="teacher" slots={scheduleSlots} />

      {overview.assignedClasses.length === 0 ? (
        <EmptyState
          title={copy.yourClasses}
          description={dictionary.common.noData}
        />
      ) : (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {overview.assignedClasses.map((assignedClass, index) => (
            <CardLink
              key={assignedClass.classSubjectId}
              href={`/teacher/classes/${assignedClass.classSubjectId}`}
              accentTone={getRotatedAccent(index)}
              accentEdge="top"
              className="flex h-full flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <Badge tone="neutral" mono>
                    {assignedClass.className} · {assignedClass.subjectCode}
                  </Badge>

                  <CardTitle className="pt-1">
                    {assignedClass.className} — {assignedClass.subjectName}
                  </CardTitle>

                  <Muted size="sm">
                    {assignedClass.studentCount} {dictionary.common.students}
                  </Muted>
                </div>

                {assignedClass.ungradedCount > 0 ? (
                  <Badge tone="orange" className="shrink-0">
                    {assignedClass.ungradedCount} {copy.toGrade}
                  </Badge>
                ) : (
                  <Badge tone="green" className="shrink-0">
                    {copy.caughtUp}
                  </Badge>
                )}
              </div>

              <div className="space-y-3">
                <Divider />

                <div className="flex items-center justify-between gap-2">
                  <Muted size="sm" className="truncate">
                    {assignedClass.latestAssignmentTitle
                      ? `${copy.latestLabel}: ${assignedClass.latestAssignmentTitle}`
                      : dictionary.common.noData}
                  </Muted>

                  <ActionCue>{dictionary.common.open}</ActionCue>
                </div>
              </div>
            </CardLink>
          ))}
        </section>
      )}
    </div>
  );
}
