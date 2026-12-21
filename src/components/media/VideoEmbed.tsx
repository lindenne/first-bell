"use client";

import { Caption, FileLink } from "@/components/foundations";
import { useLocale } from "@/lib/i18n/context";
import { parseVideoUrl } from "@/lib/video";

interface VideoEmbedProps {
  url: string | null;
  title: string;
}

export function VideoEmbed({ url, title }: VideoEmbedProps) {
  const { dictionary } = useLocale();
  const parsedVideo = url ? parseVideoUrl(url) : null;

  if (!parsedVideo) {
    return null;
  }

  return (
    <div>
      {parsedVideo.embedUrl ? (
        <iframe
          src={parsedVideo.embedUrl}
          title={title}
          allow="encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
          className="aspect-video w-full rounded-control border-0 bg-subtle"
        />
      ) : null}

      <div className="flex items-center justify-between gap-4 border-b border-border-default py-3">
        <Caption className="min-w-0 truncate">
          {parsedVideo.embedUrl
            ? parsedVideo.providerLabel
            : parsedVideo.originalUrl}
        </Caption>

        <FileLink href={parsedVideo.originalUrl} opensTab>
          {dictionary.common.openVideo}
        </FileLink>
      </div>
    </div>
  );
}
