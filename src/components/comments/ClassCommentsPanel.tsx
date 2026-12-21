"use client";

import {
  useCallback,
  useEffect,
  useState,
  useTransition,
  type KeyboardEvent,
  type SubmitEvent,
} from "react";
import {
  Button,
  Caption,
  ConfirmButton,
  Copy,
  Notice,
  SectionTitle,
  TextButton,
  Textarea,
} from "@/components/foundations";
import {
  createClassCommentAction,
  deleteClassCommentAction,
  updateClassCommentAction,
} from "@/features/comments/actions";
import type { ClassCommentItem } from "@/features/comments/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";

const COMMENT_POLL_INTERVAL_MS = 10_000;

interface ClassCommentsPanelProps {
  postId?: string;
  assignmentId?: string;
  initialComments?: ClassCommentItem[];
  framed?: boolean;
  onCountChange?: (nextCount: number) => void;
}

export function ClassCommentsPanel({
  postId,
  assignmentId,
  initialComments = [],
  framed = true,
  onCountChange,
}: ClassCommentsPanelProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.comments;

  const [comments, setComments] = useState<ClassCommentItem[]>(initialComments);
  const [draftText, setDraftText] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const queryParam = postId
    ? `postId=${encodeURIComponent(postId)}`
    : assignmentId
      ? `assignmentId=${encodeURIComponent(assignmentId)}`
      : "";

  const fetchLatestComments = useCallback(async () => {
    if (!queryParam) {
      return;
    }

    try {
      const response = await fetch(`/api/comments?${queryParam}`, {
        cache: "no-store",
      });
      if (!response.ok) {
        return;
      }

      const payload = (await response.json()) as {
        comments: ClassCommentItem[];
      };
      setComments(payload.comments);
      onCountChange?.(payload.comments.length);
    } catch {
      return;
    }
  }, [queryParam, onCountChange]);

  useEffect(() => {
    const initialTimer = window.setTimeout(() => {
      void fetchLatestComments();
    }, 0);

    // Poll periodically while open so concurrent student messages appear without clearing drafts.
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchLatestComments();
      }
    }, COMMENT_POLL_INTERVAL_MS);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
    };
  }, [fetchLatestComments]);

  function submitNewComment() {
    if (isPending || !draftText.trim()) {
      return;
    }

    setErrorMessage(null);

    startTransition(async () => {
      const result = await createClassCommentAction({
        postId,
        assignmentId,
        content: draftText,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? copy.actionFailed);

        return;
      }

      setDraftText("");
      await fetchLatestComments();
    });
  }

  function handleSendComment(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    submitNewComment();
  }

  function submitEditedComment() {
    if (isPending || !editingId || !editDraft.trim()) {
      return;
    }

    setErrorMessage(null);

    startTransition(async () => {
      const result = await updateClassCommentAction({
        commentId: editingId,
        content: editDraft,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? copy.actionFailed);

        return;
      }

      setEditingId(null);
      setEditDraft("");
      await fetchLatestComments();
    });
  }

  function handleSaveEdit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    submitEditedComment();
  }

  function handleTextareaKeyDown(
    event: KeyboardEvent<HTMLTextAreaElement>,
    currentValue: string,
    setValue: (nextValue: string) => void,
    onEnterSubmit: () => void,
  ) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) {
      return;
    }

    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      const target = event.currentTarget;
      const startPos = target.selectionStart ?? currentValue.length;
      const endPos = target.selectionEnd ?? currentValue.length;
      const updatedValue = `${currentValue.slice(0, startPos)}\n${currentValue.slice(endPos)}`;

      setValue(updatedValue);
      window.requestAnimationFrame(() => {
        target.setSelectionRange(startPos + 1, startPos + 1);
      });

      return;
    }

    if (event.shiftKey) {
      return;
    }

    event.preventDefault();
    onEnterSubmit();
  }

  function handleDelete(commentId: string) {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await deleteClassCommentAction(commentId);
      if (!result.ok) {
        setErrorMessage(result.error ?? copy.actionFailed);

        return;
      }

      if (editingId === commentId) {
        setEditingId(null);
        setEditDraft("");
      }

      await fetchLatestComments();
    });
  }

  return (
    <section className="space-y-5">
      {framed ? (
        <SectionTitle>
          {copy.heading} {comments.length > 0 ? comments.length : ""}
        </SectionTitle>
      ) : null}

      {comments.length === 0 ? (
        <Notice>{copy.emptyText}</Notice>
      ) : (
        <ul className="divide-y divide-border-default border-y border-border-default">
          {comments.map((comment) => (
            <li key={comment.id} className="space-y-1.5 py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <Caption tone="primary" emphasis>
                  {comment.authorName}
                  {comment.authorRole === "teacher"
                    ? `, ${dictionary.roles.teacher}`
                    : ""}
                </Caption>

                <Caption>
                  {formatShortDateTime(comment.createdAt, locale)}
                  {comment.isEdited ? `, ${copy.editedLabel}` : ""}
                </Caption>
              </div>

              {editingId === comment.id ? (
                <form onSubmit={handleSaveEdit} className="space-y-3 pt-1">
                  <Textarea
                    rows={2}
                    required
                    maxLength={1000}
                    aria-label={dictionary.teacher.editPost}
                    value={editDraft}
                    onChange={(event) => setEditDraft(event.target.value)}
                    onKeyDown={(event) =>
                      handleTextareaKeyDown(
                        event,
                        editDraft,
                        setEditDraft,
                        submitEditedComment,
                      )
                    }
                  />

                  <div className="flex items-center justify-end gap-5">
                    <TextButton
                      onClick={() => {
                        setEditingId(null);
                        setEditDraft("");
                      }}
                    >
                      {dictionary.common.cancel}
                    </TextButton>

                    <Button type="submit" size="sm" disabled={isPending}>
                      {dictionary.common.save}
                    </Button>
                  </div>
                </form>
              ) : (
                <Copy
                  tone="primary"
                  className="whitespace-pre-wrap wrap-break-word"
                >
                  {comment.content}
                </Copy>
              )}

              {editingId !== comment.id &&
              (comment.canEdit || comment.canDelete) ? (
                <div className="flex flex-wrap items-center gap-5 pt-1 text-ink-secondary">
                  {comment.canEdit ? (
                    <TextButton
                      disabled={isPending}
                      onClick={() => {
                        setEditingId(comment.id);
                        setEditDraft(comment.content);
                        setErrorMessage(null);
                      }}
                    >
                      {dictionary.teacher.editPost}
                    </TextButton>
                  ) : null}

                  {comment.canDelete ? (
                    <ConfirmButton
                      label={dictionary.teacher.deletePost}
                      question={copy.deleteQuestion}
                      confirmLabel={dictionary.teacher.deletePost}
                      cancelLabel={dictionary.common.cancel}
                      disabled={isPending}
                      onConfirm={() => handleDelete(comment.id)}
                    />
                  ) : null}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {errorMessage ? <Notice tone="danger">{errorMessage}</Notice> : null}

      <form onSubmit={handleSendComment} className="space-y-3">
        <Textarea
          rows={2}
          required
          maxLength={1000}
          aria-label={copy.placeholder}
          value={draftText}
          onChange={(event) => setDraftText(event.target.value)}
          onKeyDown={(event) =>
            handleTextareaKeyDown(
              event,
              draftText,
              setDraftText,
              submitNewComment,
            )
          }
          placeholder={copy.placeholder}
        />

        <div className="flex items-center justify-between gap-4">
          <Caption className="hidden sm:inline">{copy.shortcutHint}</Caption>

          <Button
            type="submit"
            variant="secondary"
            disabled={isPending || draftText.trim().length === 0}
            className="ml-auto"
          >
            {isPending ? dictionary.common.loading : copy.sendAction}
          </Button>
        </div>
      </form>
    </section>
  );
}
