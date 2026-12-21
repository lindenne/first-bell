"use client";

import {
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Maximize2,
  Paperclip,
} from "lucide-react";
import { useState } from "react";
import {
  ActionLink,
  Badge,
  Button,
  CardTitle,
  Dialog,
  DialogContent,
  DialogTrigger,
  InsetPanel,
  Mono,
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
  const [lightboxId, setLightboxId] = useState<string | null>(null);

  if (attachments.length === 0) {
    return null;
  }

  const reportCodeParam = reportCode
    ? `reportCode=${encodeURIComponent(reportCode)}`
    : "";

  return (
    <div className="space-y-2.5">
      {attachments.map((attachment) => {
        const isImage = attachment.mimeType.startsWith("image/");
        const isPdf = attachment.mimeType === "application/pdf";
        const IconComponent = isImage
          ? ImageIcon
          : isPdf
            ? FileText
            : Paperclip;
        const previewHref = reportCodeParam
          ? `/api/files/${attachment.id}?inline=1&${reportCodeParam}`
          : `/api/files/${attachment.id}?inline=1`;
        const downloadHref = reportCodeParam
          ? `/api/files/${attachment.id}?${reportCodeParam}`
          : `/api/files/${attachment.id}`;

        return (
          <InsetPanel key={attachment.id} className="space-y-2.5 py-2.5">
            {isImage ? (
              <Dialog
                open={lightboxId === attachment.id}
                onOpenChange={(open) =>
                  setLightboxId(open ? attachment.id : null)
                }
              >
                {showImagePreviews ? (
                  <DialogTrigger className="group relative block w-full cursor-zoom-in overflow-hidden rounded-lg border border-border-default bg-surface text-left">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewHref}
                      alt={attachment.fileName}
                      loading="lazy"
                      className="max-h-80 w-full object-contain transition-transform duration-200 group-hover:scale-[1.01]"
                    />
                  </DialogTrigger>
                ) : null}

                <DialogContent
                  title={attachment.fileName}
                  closeLabel={dictionary.common.close}
                  size="lg"
                >
                  <div className="space-y-4">
                    <div className="overflow-hidden rounded-xl border border-border-default bg-subtle">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={previewHref}
                        alt={attachment.fileName}
                        className="max-h-[70vh] w-full object-contain"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-4">
                      <ActionLink href={previewHref} external>
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>{dictionary.common.openOriginal}</span>
                      </ActionLink>

                      <ActionLink href={downloadHref}>
                        <Download className="h-3.5 w-3.5" />
                        <span>{dictionary.common.download}</span>
                      </ActionLink>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <IconComponent className="h-4 w-4 shrink-0 text-accent-blue" />

                <div className="min-w-0">
                  <CardTitle size="xs" className="truncate">
                    {attachment.fileName}
                  </CardTitle>
                  <Mono>{formatFileSize(attachment.fileSize)}</Mono>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2.5">
                <Badge tone="blue" mono>
                  {getFileTypeLabel(attachment.mimeType)}
                </Badge>

                {isImage ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setLightboxId(attachment.id)}
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span>{dictionary.common.view}</span>
                  </Button>
                ) : isPdf ? (
                  <ActionLink href={previewHref} external>
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>{dictionary.common.view}</span>
                  </ActionLink>
                ) : null}

                <a
                  href={downloadHref}
                  aria-label={`${dictionary.common.download} ${attachment.fileName}`}
                  className="inline-flex items-center gap-1 text-ink-secondary transition-colors hover:text-ink-primary"
                >
                  <Download className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </InsetPanel>
        );
      })}
    </div>
  );
}
