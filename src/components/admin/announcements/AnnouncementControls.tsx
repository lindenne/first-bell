"use client";

import {
  Button,
  ConfirmButton,
  FormMessage,
  TextButton,
} from "@/components/foundations";
import {
  deleteSchoolAnnouncementAction,
  togglePinSchoolAnnouncementAction,
} from "@/features/announcements/actions";
import type { SchoolAnnouncementItem } from "@/features/announcements/types";
import { useLocale } from "@/lib/i18n/context";
import { useAdminAction } from "../use-admin-action";

interface AnnouncementControlsProps {
  announcement: SchoolAnnouncementItem;
  onEdit: () => void;
  onDeleted: () => void;
}

export function AnnouncementControls({
  announcement,
  onEdit,
  onDeleted,
}: AnnouncementControlsProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.announcements;
  const { errorMessage, isPending, runAction } = useAdminAction();

  return (
    <div className="space-y-4 border-t border-border-default pt-5">
      {errorMessage ? (
        <FormMessage tone="error">{errorMessage}</FormMessage>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button variant="secondary" onClick={onEdit}>
          {copy.edit}
        </Button>

        <TextButton
          disabled={isPending}
          onClick={() =>
            runAction(() => togglePinSchoolAnnouncementAction(announcement.id))
          }
        >
          {announcement.isPinned ? copy.unpinAction : copy.pinAction}
        </TextButton>

        <ConfirmButton
          label={copy.delete}
          question={copy.deleteQuestion}
          confirmLabel={copy.delete}
          cancelLabel={dictionary.common.cancel}
          disabled={isPending}
          onConfirm={() =>
            runAction(
              () => deleteSchoolAnnouncementAction(announcement.id),
              onDeleted,
            )
          }
        />
      </div>
    </div>
  );
}
