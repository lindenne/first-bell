"use client";

import { useState } from "react";
import { PostList } from "@/components/classwork/PostList";
import { TextButton } from "@/components/foundations";
import type { TeacherPostItem } from "@/features/teacher/types";
import { useLocale } from "@/lib/i18n/context";
import { EditPostDialog } from "./EditPostDialog";

interface MaterialListProps {
  posts: TeacherPostItem[];
}

export function MaterialList({ posts }: MaterialListProps) {
  const { teacher: copy } = useLocale().dictionary;
  const [editingPost, setEditingPost] = useState<TeacherPostItem | null>(null);

  return (
    <>
      <PostList
        posts={posts}
        emptyText={copy.classwork.emptyMaterials}
        renderActions={(post) => (
          <TextButton onClick={() => setEditingPost(post)}>
            {copy.editPost}
          </TextButton>
        )}
      />

      {editingPost ? (
        <EditPostDialog
          key={editingPost.id}
          post={editingPost}
          onClose={() => setEditingPost(null)}
        />
      ) : null}
    </>
  );
}
