"use client";

import { Dialog, DialogContent } from "@/components/foundations";
import type { AdminSchedulePageData } from "@/features/schedule/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { LessonForm } from "./LessonForm";
import type { LessonDraft } from "./types";

interface LessonDialogProps {
  data: AdminSchedulePageData;
  draft: LessonDraft | null;
  onClose: () => void;
}

export function LessonDialog({ data, draft, onClose }: LessonDialogProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.schedule;
  const schoolClass = data.classes.find(
    (candidate) => candidate.id === draft?.classId,
  );

  return (
    <Dialog
      open={draft !== null}
      onOpenChange={(shouldOpen) => {
        if (!shouldOpen) {
          onClose();
        }
      }}
    >
      {draft && schoolClass ? (
        <DialogContent
          title={fillCopy(
            draft.slotId ? copy.editLessonTitle : copy.addLessonTitle,
            { class: schoolClass.name },
          )}
          closeLabel={dictionary.common.close}
        >
          <LessonForm
            key={draft.slotId ?? "new"}
            draft={draft}
            schoolClass={schoolClass}
            slots={data.slots}
            onDone={onClose}
          />
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
