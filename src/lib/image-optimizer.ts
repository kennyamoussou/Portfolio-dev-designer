/** Longest edge an uploaded project photo may have after compression. */
export const MAX_IMAGE_WIDTH = 1920;

/** WebP quality used when photos are reduced in the browser before upload. */
export const IMAGE_QUALITY = 0.86;

/** Videos are sent as-is and kept under 20 MiB; longer ones use a player link. */
export const MAX_VIDEO_BYTES = 20 * 1024 * 1024;

/** Formats accepted for the cover and gallery photos. */
export const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/** Formats accepted for uploaded gallery videos. */
export const VIDEO_MIME_TYPES = ["video/mp4", "video/webm"] as const;

export function isAcceptedImage(file: { type: string }): boolean {
  return (IMAGE_MIME_TYPES as readonly string[]).includes(file.type);
}

export function isAcceptedVideo(file: { type: string }): boolean {
  return (VIDEO_MIME_TYPES as readonly string[]).includes(file.type);
}

/** Scales (width, height) down so width does not exceed maxWidth; never enlarges. */
export function fitWithin(
  width: number,
  height: number,
  maxWidth: number = MAX_IMAGE_WIDTH,
): { width: number; height: number } {
  if (width <= 0 || height <= 0) return { width: 0, height: 0 };
  if (width <= maxWidth) return { width: Math.round(width), height: Math.round(height) };
  return { width: maxWidth, height: Math.max(1, Math.round((height * maxWidth) / width)) };
}

interface LoadedBitmap {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

async function loadBitmap(file: File): Promise<LoadedBitmap> {
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      release: () => bitmap.close(),
    };
  }
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Image illisible"));
      element.src = url;
    });
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

/**
 * Reduces a JPG / PNG / WebP photo in the browser and converts it to WebP
 * before it is uploaded. Any other file, or any browser failure (canvas
 * unavailable, WebP not encodable…), returns the original file untouched so
 * the upload is never blocked by compression.
 */
export async function optimizeImage(
  file: File,
  options: { maxWidth?: number; quality?: number } = {},
): Promise<File> {
  if (!isAcceptedImage(file) || typeof document === "undefined") return file;
  const maxWidth = options.maxWidth ?? MAX_IMAGE_WIDTH;
  const quality = options.quality ?? IMAGE_QUALITY;

  try {
    const loaded = await loadBitmap(file);
    try {
      const size = fitWithin(loaded.width, loaded.height, maxWidth);
      if (size.width <= 0 || size.height <= 0) return file;

      const canvas = document.createElement("canvas");
      canvas.width = size.width;
      canvas.height = size.height;
      const context = canvas.getContext("2d");
      if (!context) return file;
      context.drawImage(loaded.source, 0, 0, size.width, size.height);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/webp", quality),
      );
      // Browsers that cannot encode WebP hand back a PNG: keep the original.
      if (!blob || blob.type !== "image/webp") return file;

      const name = `${file.name.replace(/\.[^.]+$/, "")}.webp`;
      return new File([blob], name, { type: "image/webp", lastModified: Date.now() });
    } finally {
      loaded.release();
    }
  } catch {
    return file;
  }
}
