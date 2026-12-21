"use client";

import { ExternalLink, PlayCircle } from "lucide-react";
import {
  ActionLink,
  CardTitle,
  InsetPanel,
  Mono,
  Muted,
} from "@/components/foundations";
import { parseVideoUrl } from "@/lib/video";

interface VideoEmbedProps {
  url: string | null | undefined;
  title?: string;
}

export function VideoEmbed({ url, title = "Attached video" }: VideoEmbedProps) {
  if (!url) {
    return null;
  }

  const parsedVideo = parseVideoUrl(url);
  if (!parsedVideo) {
    return null;
  }

  if (parsedVideo.kind === "embed" && parsedVideo.embedUrl) {
    return (
      <div className="space-y-2">
        <div className="overflow-hidden rounded-xl border border-border-default bg-subtle">
          <div className="relative aspect-video w-full">
            <iframe
              src={parsedVideo.embedUrl}
              title={title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              loading="lazy"
              className="absolute inset-0 h-full w-full border-0"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <Mono>{parsedVideo.providerLabel}</Mono>

          <ActionLink href={parsedVideo.originalUrl} external showArrow>
            Open link
          </ActionLink>
        </div>
      </div>
    );
  }

  return (
    <a
      href={parsedVideo.originalUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="block"
    >
      <InsetPanel className="flex items-center justify-between gap-3 transition-colors hover:border-border-strong">
        <div className="flex min-w-0 items-center gap-2.5">
          <PlayCircle className="h-5 w-5 shrink-0 text-accent-orange" />

          <div className="min-w-0">
            <CardTitle size="sm" className="truncate">
              {parsedVideo.providerLabel}
            </CardTitle>
            <Muted size="sm" className="truncate">{parsedVideo.originalUrl}</Muted>
          </div>
        </div>

        <ExternalLink className="h-4 w-4 shrink-0 text-ink-secondary" />
      </InsetPanel>
    </a>
  );
}
