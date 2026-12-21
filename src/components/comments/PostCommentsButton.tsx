"use client";

import {
  Dialog,
  DialogContent,
  DialogTrigger,
  TextButton,
} from "@/components/foundations";
import { useLocale } from "@/lib/i18n/context";
import { ClassCommentsPanel } from "./ClassCommentsPanel";

interface PostCommentsButtonProps {
  postId: string;
  postTitle: string;
}

export function PostCommentsButton({
  postId,
  postTitle,
}: PostCommentsButtonProps) {
  const { dictionary } = useLocale();

  return (
    <Dialog>
      <DialogTrigger asChild>
        <TextButton>{dictionary.comments.buttonLabel}</TextButton>
      </DialogTrigger>

      <DialogContent
        size="lg"
        title={postTitle}
        description={dictionary.comments.heading}
        closeLabel={dictionary.common.close}
      >
        <ClassCommentsPanel postId={postId} framed={false} />
      </DialogContent>
    </Dialog>
  );
}
