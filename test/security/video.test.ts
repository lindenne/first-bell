import { describe, expect, it } from "vitest";
import { parseVideoUrl } from "@/lib/video";

describe("video url sanitization and embed parsing", () => {
  it("blocks javascript, data, and invalid URLs", () => {
    expect(parseVideoUrl("javascript:alert(1)")).toBeNull();
    expect(parseVideoUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(parseVideoUrl("ftp://example.com/video.mp4")).toBeNull();
    expect(parseVideoUrl("not a url")).toBeNull();
  });

  it("converts YouTube, Shorts, Vimeo, and Drive URLs to safe embed links", () => {
    const youtube = parseVideoUrl("https://www.youtube.com/watch?v=9DxrF6Ttws4");
    expect(youtube?.kind).toBe("embed");
    expect(youtube?.embedUrl).toBe(
      "https://www.youtube-nocookie.com/embed/9DxrF6Ttws4",
    );

    const shortLink = parseVideoUrl("https://youtu.be/9DxrF6Ttws4");
    expect(shortLink?.embedUrl).toBe(
      "https://www.youtube-nocookie.com/embed/9DxrF6Ttws4",
    );

    const vimeo = parseVideoUrl("https://vimeo.com/123456789");
    expect(vimeo?.embedUrl).toBe("https://player.vimeo.com/video/123456789");

    const drive = parseVideoUrl(
      "https://drive.google.com/file/d/abc123XYZ/view?usp=sharing",
    );
    expect(drive?.embedUrl).toBe(
      "https://drive.google.com/file/d/abc123XYZ/preview",
    );
  });

  it("falls back to safe external link for unknown https domains", () => {
    const external = parseVideoUrl("https://school.example.org/lecture/1");
    expect(external?.kind).toBe("external");
    expect(external?.embedUrl).toBeNull();
  });
});
