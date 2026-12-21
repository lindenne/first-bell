"use client";

import { MessageSquare, Pencil, Trash2 } from "lucide-react";
import {
  useCallback,
  useEffect,
  useState,
  useTransition,
  type KeyboardEvent,
  type SubmitEvent,
} from "react";
import {
  Badge,
  Body,
  Button,
  Card,
  Divider,
  FormMessage,
  InsetPanel,
  Mono,
  Muted,
  SectionTitle,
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
        setErrorMessage(result.error ?? "Failed to send comment.");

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
        setErrorMessage(result.error ?? "Failed to update comment.");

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
        setErrorMessage(result.error ?? "Failed to delete comment.");

        return;
      }

      if (editingId === commentId) {
        setEditingId(null);
        setEditDraft("");
      }

      await fetchLatestComments();
    });
  }

  const innerContent = (
    <div className="space-y-4">
      {framed ? (
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-accent-blue" />

          <SectionTitle size="sm">
            {copy.heading} ({comments.length})
          </SectionTitle>
        </div>
      ) : null}

      {comments.length === 0 ? (
        <Muted size="sm">{copy.emptyText}</Muted>
      ) : (
        <div
          className={`space-y-2.5 ${framed ? "" : "max-h-[45vh] overflow-y-auto pr-1"}`}
        >
          {comments.map((commentItem) => {
            const isCurrentlyEditing = editingId === commentItem.id;

            return (
              <InsetPanel key={commentItem.id} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Body size="sm" className="font-medium">
                      {commentItem.authorName}
                    </Body>

                    {commentItem.authorRole === "teacher" ? (
                      <Badge tone="blue">{dictionary.roles.teacher}</Badge>
                    ) : null}

                    <Mono>
                      {formatShortDateTime(commentItem.createdAt, locale)}
                    </Mono>

                    {commentItem.isEdited ? (
                      <Muted size="sm">({copy.editedLabel})</Muted>
                    ) : null}
                  </div>

                  {!isCurrentlyEditing &&
                  (commentItem.canEdit || commentItem.canDelete) ? (
                    <div className="flex items-center gap-1">
                      {commentItem.canEdit ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={isPending}
                          aria-label={dictionary.teacher.editPost}
                          onClick={() => {
                            setEditingId(commentItem.id);
                            setEditDraft(commentItem.content);
                            setErrorMessage(null);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      ) : null}

                      {commentItem.canDelete ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={isPending}
                          aria-label={dictionary.teacher.deletePost}
                          onClick={() => handleDelete(commentItem.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                {isCurrentlyEditing ? (
                  <form onSubmit={handleSaveEdit} className="space-y-2 pt-1">
                    <Textarea
                      rows={2}
                      required
                      maxLength={1000}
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

                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setEditingId(null);
                          setEditDraft("");
                        }}
                      >
                        {dictionary.common.cancel}
                      </Button>

                      <Button
                        type="submit"
                        size="sm"
                        variant="accent"
                        disabled={isPending}
                      >
                        {dictionary.common.save}
                      </Button>
                    </div>
                  </form>
                ) : (
                  <Body size="sm" className="whitespace-pre-wrap">
                    {commentItem.content}
                  </Body>
                )}
              </InsetPanel>
            );
          })}
        </div>
      )}

      {errorMessage ? (
        <FormMessage tone="error">{errorMessage}</FormMessage>
      ) : null}

      <Divider />

      <form onSubmit={handleSendComment} className="space-y-2.5">
        <Textarea
          rows={2}
          required
          maxLength={1000}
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

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Muted size="sm" className="hidden sm:inline">
            {copy.shortcutHint}
          </Muted>

          <Button
            type="submit"
            size="sm"
            variant="accent"
            disabled={isPending || draftText.trim().length === 0}
            className="ml-auto"
          >
            {isPending ? dictionary.common.loading : copy.sendAction}
          </Button>
        </div>
      </form>
    </div>
  );

  if (!framed) {
    return innerContent;
  }

  return <Card>{innerContent}</Card>;
}
