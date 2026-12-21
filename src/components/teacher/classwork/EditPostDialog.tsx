"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import {
  Button,
  ChoiceGroup,
  ConfirmButton,
  Dialog,
  DialogClose,
  DialogContent,
  FilePicker,
  FormField,
  Input,
  Notice,
  Textarea,
} from "@/components/foundations";
import { AttachmentList } from "@/components/media/AttachmentList";
import { deletePostAction, updatePostAction } from "@/features/teacher/actions";
import type { TeacherPostItem } from "@/features/teacher/types";
import type { ActionResult } from "@/features/types";
import { useLocale } from "@/lib/i18n/context";
import { uploadFiles } from "@/lib/upload-client";

interface EditPostDialogProps {
  post: TeacherPostItem;
  onClose: () => void;
}

export function EditPostDialog({ post, onClose }: EditPostDialogProps) {
  const router = useRouter();
  const { dictionary } = useLocale();
  const teacherCopy = dictionary.teacher;
  const copy = teacherCopy.classwork;

  const [postType, setPostType] = useState(post.type);
  const [title, setTitle] = useState(post.title);
  const [content, setContent] = useState(post.content);
  const [videoUrl, setVideoUrl] = useState(post.videoUrl ?? "");
  const [files, setFiles] = useState<File[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function runAction(action: () => Promise<ActionResult>) {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await action();

      if (!result.ok) {
        setErrorMessage(result.error ?? dictionary.common.actionFailed);

        return;
      }

      onClose();
      router.refresh();
    });
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    runAction(async () => {
      const upload = await uploadFiles(files);

      if (upload.error) {
        return { ok: false, error: upload.error };
      }

      return updatePostAction({
        postId: post.id,
        type: postType,
        title,
        content,
        videoUrl,
        attachmentIds: upload.attachmentIds,
      });
    });
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent
        title={copy.editTitle}
        closeLabel={dictionary.common.close}
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <ChoiceGroup
            name="edit-post-type"
            label={teacherCopy.postTypeLabel}
            options={[
              { value: "material", label: dictionary.student.materialLabel },
              {
                value: "announcement",
                label: dictionary.student.announcementLabel,
              },
            ]}
            value={postType}
            onChange={setPostType}
          />

          <FormField id="edit-post-title" label={teacherCopy.titleLabel}>
            <Input
              id="edit-post-title"
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </FormField>

          <FormField id="edit-post-content" label={teacherCopy.descriptionLabel}>
            <Textarea
              id="edit-post-content"
              required
              rows={5}
              value={content}
              onChange={(event) => setContent(event.target.value)}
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
              value={videoUrl}
              onChange={(event) => setVideoUrl(event.target.value)}
            />
          </FormField>

          <AttachmentList
            attachments={post.attachments}
            showImagePreviews={false}
          />

          <FilePicker
            id="edit-post-files"
            label={teacherCopy.attachFilesLabel}
            hint={teacherCopy.attachFilesHint}
            accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"
            multiple
            fileNames={files.map((file) => file.name)}
            onFilesSelected={setFiles}
          />

          {errorMessage ? <Notice tone="danger">{errorMessage}</Notice> : null}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <ConfirmButton
              label={teacherCopy.deletePost}
              question={copy.deleteQuestion}
              confirmLabel={teacherCopy.deletePost}
              cancelLabel={dictionary.common.cancel}
              disabled={isPending}
              onConfirm={() => runAction(() => deletePostAction(post.id))}
            />

            <div className="ml-auto flex items-center gap-3">
              <DialogClose asChild>
                <Button variant="secondary">{dictionary.common.cancel}</Button>
              </DialogClose>

              <Button type="submit" disabled={isPending}>
                {isPending ? dictionary.common.loading : dictionary.common.save}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
