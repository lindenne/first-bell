"use client";

import { useState } from "react";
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
  initialCount: number;
}

export function PostCommentsButton({
  postId,
  postTitle,
  initialCount,
}: PostCommentsButtonProps) {
  const { dictionary } = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const [commentCount, setCommentCount] = useState(initialCount);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <TextButton>
          {dictionary.comments.buttonLabel} {commentCount}
        </TextButton>
      </DialogTrigger>

      <DialogContent
        size="lg"
        title={postTitle}
        description={dictionary.comments.heading}
        closeLabel={dictionary.common.close}
      >
        <ClassCommentsPanel
          postId={postId}
          framed={false}
          onCountChange={setCommentCount}
        />
      </DialogContent>
    </Dialog>
  );
}
