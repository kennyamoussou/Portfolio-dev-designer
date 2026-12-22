export type MediaKind = "image" | "video" | "embed";

const IMAGE_PATH = /\.(?:avif|gif|jpe?g|png|svg|webp)$/i;
const VIDEO_PATH = /\.(?:mp4|m4v|mov|ogv|webm)$/i;

function parseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

function hostOf(url: URL): string {
  return url.hostname.replace(/^(?:www\.|m\.|music\.)/i, "").toLowerCase();
}

function pathOf(url: URL): string {
  return url.pathname.replace(/\/+$/, "");
}

/**
 * Turns a video page address (YouTube, Vimeo, Dailymotion, Loom, Streamable or
 * Google Drive) into the address to put in an <iframe>. Returns null when the
 * link is not from one of those services, so the caller can keep it as-is.
 */
export function toEmbedUrl(input: string): string | null {
  const url = parseUrl(input.trim());
  if (!url || !/^https?:$/.test(url.protocol)) return null;
  const host = hostOf(url);
  const path = pathOf(url);

  // YouTube — youtu.be/ID, youtube.com/watch?v=ID, /shorts/ID, /live/ID, /embed/ID
  if (host === "youtu.be") {
    const id = path.slice(1).split("/")[0];
    if (/^[\w-]{6,}$/.test(id)) return `https://www.youtube.com/embed/${id}`;
  }
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (path === "/watch") {
      const id = url.searchParams.get("v") ?? "";
      if (/^[\w-]{6,}$/.test(id)) return `https://www.youtube.com/embed/${id}`;
    }
    const match = path.match(/^\/(?:embed|shorts|live)\/([\w-]{6,})/);
    if (match) return `https://www.youtube.com/embed/${match[1]}`;
  }

  // Vimeo — vimeo.com/ID, player.vimeo.com/video/ID
  if (host === "vimeo.com") {
    const match = path.match(/^\/(?:channels\/[^/]+\/|groups\/[^/]+\/videos\/|video\/)?(\d+)/);
    if (match) return `https://player.vimeo.com/video/${match[1]}`;
  }
  if (host === "player.vimeo.com") {
    const match = path.match(/^\/video\/(\d+)/);
    if (match) return `https://player.vimeo.com/video/${match[1]}`;
  }

  // Dailymotion — dai.ly/ID, dailymotion.com/video/ID
  if (host === "dai.ly") {
    const id = path.slice(1);
    if (/^[a-z0-9]+$/i.test(id)) return `https://www.dailymotion.com/embed/video/${id}`;
  }
  if (host === "dailymotion.com") {
    const match = path.match(/^\/(?:embed\/)?video\/([a-z0-9]+)/i);
    if (match) return `https://www.dailymotion.com/embed/video/${match[1]}`;
  }

  // Loom — loom.com/share/ID
  if (host === "loom.com") {
    const match = path.match(/^\/(?:share|embed)\/([a-z0-9]+)/i);
    if (match) return `https://www.loom.com/embed/${match[1]}`;
  }

  // Streamable — streamable.com/ID
  if (host === "streamable.com") {
    const match = path.match(/^\/(?:e\/)?([a-z0-9]+)/i);
    if (match) return `https://streamable.com/e/${match[1]}`;
  }

  // Google Drive — drive.google.com/file/d/ID/view, /open?id=ID
  if (host === "drive.google.com") {
    const match = path.match(/^\/file\/d\/([\w-]+)/);
    if (match) return `https://drive.google.com/file/d/${match[1]}/preview`;
    const id = url.searchParams.get("id");
    if (path === "/open" && id) return `https://drive.google.com/file/d/${id}/preview`;
  }

  return null;
}

/**
 * Finds what a gallery link points to: a direct image file, a video file
 * (.mp4, .webm…) or a player to embed. Player pages are converted to their
 * embed address; other web pages are kept as raw iframe sources.
 */
export function classifyMediaLink(input: string): { type: MediaKind; src: string } | null {
  const value = input.trim();
  if (!value) return null;

  const embed = toEmbedUrl(value);
  if (embed) return { type: "embed", src: embed };

  const url = parseUrl(value);
  if (!url) {
    if (value.startsWith("/") || value.startsWith("data:image/")) {
      return { type: "image", src: value };
    }
    return null;
  }
  if (!/^https?:$/.test(url.protocol)) return null;

  if (VIDEO_PATH.test(url.pathname)) return { type: "video", src: value };
  if (IMAGE_PATH.test(url.pathname)) return { type: "image", src: value };
  return { type: "embed", src: value };
}
