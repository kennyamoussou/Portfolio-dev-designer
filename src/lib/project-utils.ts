import type { Project, ProjectImage } from "@/data/projects";

/** A project as edited in the admin panel. */
export interface ProjectDraft {
  /** Database id, absent while the project only exists in this browser. */
  id?: string;
  /** Browser-only key used to find local drafts that have no database id yet. */
  localKey?: string;
  slug: string;
  title: string;
  category: string;
  year: number | null;
  /** Address of the live website (optional). */
  url?: string;
  details: { label: string; value: string }[];
  summary: string;
  description: string[];
  cover: ProjectImage;
  gallery: ProjectImage[];
  published: boolean;
  sortOrder: number;
}

/** A row of the public.projects table. */
export interface ProjectRow {
  id: string;
  slug: string;
  title: string;
  category: string | null;
  year: number | null;
  url?: string | null;
  details: unknown;
  summary: string | null;
  description: unknown;
  cover: unknown;
  gallery: unknown;
  published: boolean | null;
  sort_order: number | null;
  created_at?: string | null;
}

export const FALLBACK_COVER: ProjectImage = {
  src: "/placeholder-projet.svg",
  alt: "",
  width: 1600,
  height: 1200,
};

/** Title shown in the admin list and editor while a project has no name yet. */
export const UNTITLED_PROJECT = "Sans titre — À compléter";

/** Required fields that are still empty, in the wording used by the admin. */
export function missingFields(
  draft: Pick<ProjectDraft, "title" | "category" | "cover">,
): string[] {
  const missing: string[] = [];
  if (!draft.title.trim()) missing.push("titre");
  if (!draft.category.trim()) missing.push("catégorie");
  if (!draft.cover.src.trim()) missing.push("image mise en avant");
  return missing;
}

/** Project title, or the "Sans titre — À compléter" placeholder when empty. */
export function displayTitle(title: string): string {
  return title.trim() || UNTITLED_PROJECT;
}

/**
 * Trims and completes a draft before it is saved: generated slug, fallback alt
 * texts, paragraphs without empty entries and filled-in details only. Required
 * fields are checked separately with `missingFields`.
 */
export function cleanDraft(draft: ProjectDraft): ProjectDraft {
  const title = draft.title.trim();
  return {
    ...draft,
    slug: slugify(draft.slug || title),
    title,
    category: draft.category.trim() || "Projet",
    url: draft.url?.trim() ?? "",
    summary: draft.summary.trim(),
    description: draft.description.map((entry) => entry.trim()).filter(Boolean),
    cover: {
      ...draft.cover,
      src: draft.cover.src.trim(),
      alt: draft.cover.alt.trim() || title,
    },
    gallery: draft.gallery
      .filter((image) => image.src.trim())
      .map((image) => ({
        ...image,
        src: image.src.trim(),
        alt: image.alt.trim() || title,
      })),
    details: draft.details
      .map((detail) => ({ label: detail.label.trim(), value: detail.value.trim() }))
      .filter((detail) => detail.label && detail.value),
  };
}

/** Stable representation of what a draft would store, used to detect local changes. */
export function draftSignature(draft: ProjectDraft): string {
  return JSON.stringify(draftToRow(draft));
}

/** Number of photos and videos (uploaded videos and embedded players) in a gallery. */
export function galleryCounts(gallery: ProjectImage[]): { photos: number; videos: number } {
  let photos = 0;
  let videos = 0;
  for (const media of gallery) {
    if (media.type === "video" || media.type === "embed") videos += 1;
    else photos += 1;
  }
  return { photos, videos };
}

/** "Studio Nova & Cie" -> "studio-nova-cie". */
export function slugify(value: string): string {
  const slug = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "projet";
}

function toParagraphs(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .filter((entry): entry is string => typeof entry === "string")
      .map((entry) => entry.trim())
      .filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(/\n\s*\n/)
      .map((entry) => entry.trim())
      .filter(Boolean);
  }
  return [];
}

function toDetails(value: unknown): { label: string; value: string }[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (entry): entry is { label: unknown; value: unknown } =>
        typeof entry === "object" && entry !== null,
    )
    .map((entry) => ({
      label: typeof entry.label === "string" ? entry.label.trim() : "",
      value: typeof entry.value === "string" ? entry.value.trim() : "",
    }))
    .filter((entry) => entry.label && entry.value);
}

function toImage(value: unknown): ProjectImage | null {
  if (typeof value !== "object" || value === null) return null;
  const image = value as Partial<ProjectImage>;
  if (typeof image.src !== "string" || !image.src.trim()) return null;
  const type = image.type === "video" || image.type === "embed" ? image.type : undefined;
  return {
    src: image.src.trim(),
    alt: typeof image.alt === "string" ? image.alt : "",
    ...(type ? { type } : {}),
    ...(typeof image.width === "number" && image.width > 0 ? { width: image.width } : {}),
    ...(typeof image.height === "number" && image.height > 0 ? { height: image.height } : {}),
  };
}

function toYear(value: unknown): number | null {
  const year = typeof value === "string" ? Number(value) : value;
  return typeof year === "number" && Number.isFinite(year) ? year : null;
}

/** Database row -> the shape used by the portfolio components. */
export function rowToProject(row: ProjectRow): Project {
  const gallery = Array.isArray(row.gallery)
    ? row.gallery.map(toImage).filter((image): image is ProjectImage => image !== null)
    : [];
  const cover = toImage(row.cover) ?? gallery[0] ?? { ...FALLBACK_COVER, alt: row.title };
  return {
    slug: row.slug || slugify(row.title),
    title: row.title,
    category: row.category?.trim() || "Projet",
    year: toYear(row.year),
    url: row.url?.trim() || undefined,
    details: toDetails(row.details),
    summary: row.summary ?? "",
    description: toParagraphs(row.description),
    cover,
    gallery,
  };
}

/** Database row -> the editable shape used by the admin panel. */
export function rowToDraft(row: ProjectRow): ProjectDraft {
  const gallery = Array.isArray(row.gallery)
    ? row.gallery.map(toImage).filter((image): image is ProjectImage => image !== null)
    : [];
  return {
    id: row.id,
    slug: row.slug || "",
    title: row.title,
    category: row.category ?? "",
    year: toYear(row.year),
    url: row.url ?? "",
    details: toDetails(row.details),
    summary: row.summary ?? "",
    description: toParagraphs(row.description),
    cover: toImage(row.cover) ?? { src: "", alt: "", width: 1600, height: 1200 },
    gallery,
    published: row.published ?? true,
    sortOrder: row.sort_order ?? 0,
  };
}

/** Editable draft -> the columns stored in the database. */
export function draftToRow(draft: ProjectDraft) {
  return {
    slug: slugify(draft.slug || draft.title),
    title: draft.title.trim(),
    category: draft.category.trim() || "Projet",
    year: toYear(draft.year),
    url: draft.url?.trim() || null,
    details: draft.details
      .map((detail) => ({ label: detail.label.trim(), value: detail.value.trim() }))
      .filter((detail) => detail.label && detail.value),
    summary: draft.summary.trim(),
    description: draft.description.map((entry) => entry.trim()).filter(Boolean),
    cover: toImage(draft.cover),
    gallery: draft.gallery.map(toImage).filter((image): image is ProjectImage => image !== null),
    published: draft.published,
    sort_order: draft.sortOrder,
  };
}

/** Natural size of an image, used so the grid keeps the right proportions. */
export function readImageSize(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => resolve({ width: 0, height: 0 });
    image.src = src;
  });
}

/** Turns any thrown value into a sentence that can be shown to the site owner. */
export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "Une erreur inattendue est survenue.";
}
