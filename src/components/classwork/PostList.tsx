"use client";

import { useState, type ReactNode } from "react";
import {
  Caption,
  Copy,
  Input,
  Notice,
  SectionTitle,
} from "@/components/foundations";
import { PostCommentsButton } from "@/components/comments/PostCommentsButton";
import { AttachmentList } from "@/components/media/AttachmentList";
import type { AttachmentItem } from "@/components/media/types";
import { VideoEmbed } from "@/components/media/VideoEmbed";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";

export interface ClassPost {
  id: string;
  type: "announcement" | "material";
  title: string;
  content: string;
  videoUrl: string | null;
  attachments: AttachmentItem[];
  createdAt: Date;
}

interface PostListProps<PostType extends ClassPost> {
  posts: PostType[];
  emptyText: string;
  renderActions?: (post: PostType) => ReactNode;
}

/** Materials and announcements of a class, the same for teacher and student. */
export function PostList<PostType extends ClassPost>({
  posts,
  emptyText,
  renderActions,
}: PostListProps<PostType>) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.student;
  const [searchText, setSearchText] = useState("");

  const searchKey = searchText.trim().toLowerCase();
  const visiblePosts = posts.filter((post) =>
    `${post.title}\n${post.content}`.toLowerCase().includes(searchKey),
  );

  if (posts.length === 0) {
    return <Notice>{emptyText}</Notice>;
  }

  return (
    <div className="space-y-4">
      <Input
        type="search"
        compact
        aria-label={copy.searchMaterialsPlaceholder}
        value={searchText}
        onChange={(event) => setSearchText(event.target.value)}
        placeholder={copy.searchMaterialsPlaceholder}
        className="sm:max-w-64"
      />

      {visiblePosts.length === 0 ? (
        <Notice>{copy.noMatchingMaterials}</Notice>
      ) : (
        <div className="divide-y divide-border-default border-y border-border-default">
          {visiblePosts.map((post) => (
            <article
              key={post.id}
              className="grid grid-cols-1 gap-x-12 gap-y-4 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]"
            >
              <Caption>
                {post.type === "announcement"
                  ? `${copy.announcementLabel}, `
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
                  />

                  {renderActions?.(post)}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
