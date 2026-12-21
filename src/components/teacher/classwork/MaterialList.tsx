"use client";

import { useState } from "react";
import {
  Caption,
  Copy,
  Input,
  Notice,
  SectionTitle,
  TextButton,
} from "@/components/foundations";
import { PostCommentsButton } from "@/components/comments/PostCommentsButton";
import { AttachmentList } from "@/components/media/AttachmentList";
import { VideoEmbed } from "@/components/media/VideoEmbed";
import type { TeacherPostItem } from "@/features/teacher/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { EditPostDialog } from "./EditPostDialog";

interface MaterialListProps {
  posts: TeacherPostItem[];
}

export function MaterialList({ posts }: MaterialListProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.teacher.classwork;
  const studentCopy = dictionary.student;
  const [searchText, setSearchText] = useState("");
  const [editingPost, setEditingPost] = useState<TeacherPostItem | null>(null);

  const searchKey = searchText.trim().toLowerCase();
  const visiblePosts = posts.filter((post) =>
    `${post.title}\n${post.content}`.toLowerCase().includes(searchKey),
  );

  if (posts.length === 0) {
    return <Notice>{copy.emptyMaterials}</Notice>;
  }

  return (
    <div className="space-y-4">
      <Input
        type="search"
        compact
        aria-label={studentCopy.searchMaterialsPlaceholder}
        value={searchText}
        onChange={(event) => setSearchText(event.target.value)}
        placeholder={studentCopy.searchMaterialsPlaceholder}
        className="sm:max-w-64"
      />

      {visiblePosts.length === 0 ? (
        <Notice>{copy.noMaterialMatch}</Notice>
      ) : (
        <div className="divide-y divide-border-default border-y border-border-default">
          {visiblePosts.map((post) => (
            <article
              key={post.id}
              className="grid grid-cols-1 gap-x-12 gap-y-4 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]"
            >
              <Caption>
                {post.type === "announcement"
                  ? `${studentCopy.announcementLabel}, `
                  : ""}
                {formatShortDateTime(post.createdAt, locale)}
              </Caption>

              <div className="max-w-2xl space-y-5">
                <div className="space-y-2">
                  <SectionTitle className="wrap-break-word">
                    {post.title}
                  </SectionTitle>

                  <Copy className="whitespace-pre-wrap wrap-break-word">
                    {post.content}
                  </Copy>
                </div>

                <VideoEmbed url={post.videoUrl} title={post.title} />

                <AttachmentList attachments={post.attachments} />

                <div className="flex items-center gap-6">
                  <PostCommentsButton
                    postId={post.id}
                    postTitle={post.title}
                    initialCount={post.commentCount}
                  />

                  <TextButton onClick={() => setEditingPost(post)}>
                    {dictionary.teacher.editPost}
                  </TextButton>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {editingPost ? (
        <EditPostDialog
          key={editingPost.id}
          post={editingPost}
          onClose={() => setEditingPost(null)}
        />
      ) : null}
    </div>
  );
}
