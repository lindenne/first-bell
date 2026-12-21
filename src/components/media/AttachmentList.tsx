"use client";

import { useState } from "react";
import {
  Caption,
  Dialog,
  DialogContent,
  FileLink,
  ImageButton,
  TextButton,
} from "@/components/foundations";
import { useLocale } from "@/lib/i18n/context";
import type { AttachmentItem } from "./types";

interface AttachmentListProps {
  attachments: AttachmentItem[];
  showImagePreviews?: boolean;
  reportCode?: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  const kilobytes = bytes / 1024;
  if (kilobytes < 1024) {
    return `${Math.round(kilobytes)} KB`;
  }

  const megabytes = kilobytes / 1024;

  return `${megabytes.toFixed(1)} MB`;
}

function getFileTypeLabel(mimeType: string): string {
  if (mimeType === "application/pdf") {
    return "PDF";
  }

  if (mimeType.startsWith("image/")) {
    return "IMG";
  }

  if (mimeType.includes("presentation") || mimeType.includes("powerpoint")) {
    return "PPT";
  }

  if (mimeType.includes("word") || mimeType.includes("document")) {
    return "DOC";
  }

  return "FILE";
}

export function AttachmentList({
  attachments,
  showImagePreviews = true,
  reportCode,
}: AttachmentListProps) {
  const { dictionary } = useLocale();
  const [openImage, setOpenImage] = useState<{
    attachment: AttachmentItem;
    previewHref: string;
  } | null>(null);

  if (attachments.length === 0) {
    return null;
  }

  const reportCodeParam = reportCode
    ? `reportCode=${encodeURIComponent(reportCode)}`
    : "";

  return (
    <ul className="divide-y divide-border-default border-y border-border-default">
      {attachments.map((attachment) => {
        const isImage = attachment.mimeType.startsWith("image/");
        const isPdf = attachment.mimeType === "application/pdf";
        const fileHref = `/api/files/${attachment.id}`;
        const previewHref = `${fileHref}?inline=1${
          reportCodeParam ? `&${reportCodeParam}` : ""
        }`;
        const downloadHref = reportCodeParam
          ? `${fileHref}?${reportCodeParam}`
          : fileHref;

        return (
          <li key={attachment.id} className="space-y-3 py-3">
            {isImage && showImagePreviews ? (
              <ImageButton
                aria-label={`${dictionary.common.view} ${attachment.fileName}`}
                onClick={() => setOpenImage({ attachment, previewHref })}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewHref}
                  alt=""
                  loading="lazy"
                  className="max-h-80 w-full object-contain"
                />
              </ImageButton>
            ) : null}

            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <Caption tone="primary" emphasis className="block truncate">
                  {attachment.fileName}
                </Caption>

                <Caption className="block">
                  {getFileTypeLabel(attachment.mimeType)},{" "}
                  {formatFileSize(attachment.fileSize)}
                </Caption>
              </div>

              <div className="flex shrink-0 items-center gap-5">
                {isImage ? (
                  <TextButton
                    onClick={() => setOpenImage({ attachment, previewHref })}
                  >
                    {dictionary.common.view}
                  </TextButton>
                ) : null}

                {isPdf ? (
                  <FileLink href={previewHref} opensTab>
                    {dictionary.common.view}
                  </FileLink>
                ) : null}

                <FileLink
                  href={downloadHref}
                  label={`${dictionary.common.download} ${attachment.fileName}`}
                >
                  {dictionary.common.download}
                </FileLink>
              </div>
            </div>
          </li>
        );
      })}

      {openImage ? (
        <Dialog open onOpenChange={() => setOpenImage(null)}>
          <DialogContent
            title={openImage.attachment.fileName}
            closeLabel={dictionary.common.close}
            size="lg"
          >
            <div className="space-y-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={openImage.previewHref}
                alt={openImage.attachment.fileName}
                className="max-h-[70vh] w-full rounded-control bg-subtle object-contain"
              />

              <div className="flex justify-end">
                <FileLink href={openImage.previewHref} opensTab>
                  {dictionary.common.openOriginal}
                </FileLink>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </ul>
  );
}
