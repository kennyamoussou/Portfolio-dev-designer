import { describe, expect, it } from "vitest";
import {
  MAX_VIDEO_BYTES,
  fitWithin,
  isAcceptedImage,
  isAcceptedVideo,
} from "@/lib/image-optimizer";
import { classifyMediaLink, toEmbedUrl } from "@/lib/media-links";

describe("toEmbedUrl", () => {
  it("converts every usual YouTube address", () => {
    const embed = "https://www.youtube.com/embed/dQw4w9WgXcQ";
    expect(toEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(embed);
    expect(toEmbedUrl("https://youtu.be/dQw4w9WgXcQ?t=42")).toBe(embed);
    expect(toEmbedUrl("https://m.youtube.com/shorts/dQw4w9WgXcQ")).toBe(embed);
    expect(toEmbedUrl("https://www.youtube.com/live/dQw4w9WgXcQ")).toBe(embed);
    expect(toEmbedUrl("https://www.youtube.com/embed/dQw4w9WgXcQ")).toBe(embed);
  });

  it("converts Vimeo, Dailymotion, Loom, Streamable and Google Drive pages", () => {
    expect(toEmbedUrl("https://vimeo.com/76979871")).toBe(
      "https://player.vimeo.com/video/76979871",
    );
    expect(toEmbedUrl("https://player.vimeo.com/video/76979871")).toBe(
      "https://player.vimeo.com/video/76979871",
    );
    expect(toEmbedUrl("https://www.dailymotion.com/video/x7tgad0")).toBe(
      "https://www.dailymotion.com/embed/video/x7tgad0",
    );
    expect(toEmbedUrl("https://dai.ly/x7tgad0")).toBe(
      "https://www.dailymotion.com/embed/video/x7tgad0",
    );
    expect(toEmbedUrl("https://www.loom.com/share/abc123def456")).toBe(
      "https://www.loom.com/embed/abc123def456",
    );
    expect(toEmbedUrl("https://streamable.com/abcd1")).toBe("https://streamable.com/e/abcd1");
    expect(toEmbedUrl("https://drive.google.com/file/d/1AbCdEfGh/view?usp=sharing")).toBe(
      "https://drive.google.com/file/d/1AbCdEfGh/preview",
    );
    expect(toEmbedUrl("https://drive.google.com/open?id=1AbCdEfGh")).toBe(
      "https://drive.google.com/file/d/1AbCdEfGh/preview",
    );
  });

  it("returns null for other websites and non-URLs", () => {
    expect(toEmbedUrl("https://example.com/video")).toBeNull();
    expect(toEmbedUrl("https://example.com/clip.mp4")).toBeNull();
    expect(toEmbedUrl("pas une adresse")).toBeNull();
    expect(toEmbedUrl("javascript:alert(1)")).toBeNull();
  });
});

describe("classifyMediaLink", () => {
  it("turns player pages into embeds", () => {
    expect(classifyMediaLink("https://youtu.be/dQw4w9WgXcQ")).toEqual({
      type: "embed",
      src: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    });
  });

  it("recognises direct video files", () => {
    expect(classifyMediaLink("https://cdn.example.com/clip.mp4")).toEqual({
      type: "video",
      src: "https://cdn.example.com/clip.mp4",
    });
    expect(classifyMediaLink("https://cdn.example.com/clip.webm?raw=1")).toEqual({
      type: "video",
      src: "https://cdn.example.com/clip.webm?raw=1",
    });
  });

  it("recognises images from the web or from the public folder", () => {
    expect(classifyMediaLink("https://example.com/photo.webp")).toEqual({
      type: "image",
      src: "https://example.com/photo.webp",
    });
    expect(classifyMediaLink("/projets/dmbtp/site-01-accueil.webp")).toEqual({
      type: "image",
      src: "/projets/dmbtp/site-01-accueil.webp",
    });
  });

  it("keeps unknown web pages as raw iframes and rejects empty or unsafe input", () => {
    expect(classifyMediaLink("https://player.example.com/embed/42")).toEqual({
      type: "embed",
      src: "https://player.example.com/embed/42",
    });
    expect(classifyMediaLink("   ")).toBeNull();
    expect(classifyMediaLink("javascript:alert(1)")).toBeNull();
    expect(classifyMediaLink("pas un lien")).toBeNull();
  });
});

describe("image optimizer helpers", () => {
  it("scales wide images down to 1920 px and never enlarges smaller ones", () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1920, height: 1440 });
    expect(fitWithin(1200, 800)).toEqual({ width: 1200, height: 800 });
    expect(fitWithin(0, 0)).toEqual({ width: 0, height: 0 });
  });

  it("accepts JPG, PNG and WebP photos only", () => {
    expect(isAcceptedImage({ type: "image/jpeg" })).toBe(true);
    expect(isAcceptedImage({ type: "image/png" })).toBe(true);
    expect(isAcceptedImage({ type: "image/webp" })).toBe(true);
    expect(isAcceptedImage({ type: "image/gif" })).toBe(false);
  });

  it("accepts MP4 and WebM videos and keeps the 20 MiB video limit", () => {
    expect(isAcceptedVideo({ type: "video/mp4" })).toBe(true);
    expect(isAcceptedVideo({ type: "video/webm" })).toBe(true);
    expect(isAcceptedVideo({ type: "video/quicktime" })).toBe(false);
    expect(MAX_VIDEO_BYTES).toBe(20 * 1024 * 1024);
  });
});
