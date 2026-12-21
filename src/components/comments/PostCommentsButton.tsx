"use client";

import { MessageSquare } from "lucide-react";
import { useState } from "react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogTrigger,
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
        <Button size="sm" variant="ghost">
          <MessageSquare className="h-3.5 w-3.5" />
          <span>
            {dictionary.comments.buttonLabel} ({commentCount})
          </span>
        </Button>
      </DialogTrigger>

      <DialogContent
        size="lg"
        title={`${dictionary.comments.heading} · ${postTitle}`}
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
