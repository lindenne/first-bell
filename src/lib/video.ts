export interface ParsedVideoLink {
  kind: "embed" | "external";
  embedUrl: string | null;
  originalUrl: string;
  providerLabel: string;
}

export function parseVideoUrl(rawUrl: string): ParsedVideoLink | null {
  const trimmedUrl = rawUrl.trim();
  if (!trimmedUrl) {
    return null;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(trimmedUrl);
  } catch {
    return null;
  }

  // Only allow http or https URLs so javascript or data URIs can never be rendered.
  if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
    return null;
  }

  const hostname = parsedUrl.hostname.replace(/^www\./, "").toLowerCase();

  if (hostname === "youtube.com" || hostname === "m.youtube.com") {
    const watchId = parsedUrl.searchParams.get("v");
    if (watchId) {
      return {
        kind: "embed",
        embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(watchId)}`,
        originalUrl: parsedUrl.toString(),
        providerLabel: "YouTube",
      };
    }

    const pathSegments = parsedUrl.pathname.split("/").filter(Boolean);
    if (
      (pathSegments[0] === "embed" || pathSegments[0] === "shorts") &&
      pathSegments[1]
    ) {
      return {
        kind: "embed",
        embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(pathSegments[1])}`,
        originalUrl: parsedUrl.toString(),
        providerLabel: "YouTube",
      };
    }
  }

  if (hostname === "youtu.be") {
    const shortId = parsedUrl.pathname.split("/").filter(Boolean)[0];
    if (shortId) {
      return {
        kind: "embed",
        embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(shortId)}`,
        originalUrl: parsedUrl.toString(),
        providerLabel: "YouTube",
      };
    }
  }

  if (hostname === "vimeo.com") {
    const videoId = parsedUrl.pathname.split("/").filter(Boolean)[0];
    if (videoId && /^\d+$/.test(videoId)) {
      return {
        kind: "embed",
        embedUrl: `https://player.vimeo.com/video/${videoId}`,
        originalUrl: parsedUrl.toString(),
        providerLabel: "Vimeo",
      };
    }
  }

  if (hostname === "drive.google.com") {
    const driveMatch = parsedUrl.pathname.match(/^\/file\/d\/([^/]+)/);
    if (driveMatch?.[1]) {
      return {
        kind: "embed",
        embedUrl: `https://drive.google.com/file/d/${encodeURIComponent(driveMatch[1])}/preview`,
        originalUrl: parsedUrl.toString(),
        providerLabel: "Google Drive",
      };
    }
  }

  return {
    kind: "external",
    embedUrl: null,
    originalUrl: parsedUrl.toString(),
    providerLabel: hostname,
  };
}
