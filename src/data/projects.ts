import projectsData from "./projects.json";

export interface ProjectImage {
  /** Site path (/projets/… .webp) or full URL. */
  src: string;
  alt: string;
  /** Gallery only: a photo (default), an uploaded video, or a YouTube / Vimeo player URL */
  type?: "image" | "video" | "embed";
  /** Pixel size of the file (cover only), so the grid keeps its proportions. */
  width?: number;
  height?: number;
}

export interface Project {
  slug: string;
  title: string;
  category: string;
  /** Optional — shown only when filled in. */
  year: number | null;
  /** Optional — address of the live website, shown as a button on the project page. */
  url?: string;
  /** Extra info (Lieu, Client…) — only the ones filled in, in the configured order. */
  details: { label: string; value: string }[];
  summary: string;
  description: string[];
  cover: ProjectImage;
  gallery: ProjectImage[];
}

/**
 * The built-in projects from `projects.json`. They are shown as-is until
 * Supabase holds published projects, and can be re-imported from the admin
 * panel with "Importer les projets d'exemple".
 */
export const demoProjects = projectsData as Project[];

/**
 * Projects rendered by the site. `loadProjects()` replaces the contents of this
 * array (in place, so components keep the same reference) right before the
 * client-only portfolio mounts.
 */
export const projects: Project[] = [...demoProjects];

export type ProjectsSource = "demo" | "supabase";

let source: ProjectsSource = "demo";
let version = 0;
const listeners = new Set<() => void>();

/** Where the currently rendered projects come from. */
export const getProjectsSource = (): ProjectsSource => source;

/**
 * The project list can change after the portfolio is already on screen (when
 * Supabase answers after the loading timeout). Components read the returned
 * version with `useSyncExternalStore` to re-render with the fresh list.
 */
export function subscribeProjects(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const getProjectsVersion = (): number => version;

function publishProjects() {
  version += 1;
  for (const listener of listeners) listener();
}

/**
 * Loads the projects stored in Supabase. When the project is not configured,
 * when the table is still empty, or when Supabase is unreachable, the built-in
 * `projects.json` content stays in place so the site is never empty.
 */
export async function loadProjects(): Promise<void> {
  const env = import.meta.env;
  if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY) return;
  try {
    const { listPublishedProjects } = await import("@/lib/projects-repository");
    const stored = await listPublishedProjects();
    if (stored.length === 0) return;
    projects.splice(0, projects.length, ...stored);
    source = "supabase";
    publishProjects();
  } catch (error) {
    console.warn("Supabase est injoignable : les projets de projects.json sont affichés.", error);
  }
}

/** Unsplash images accept a width; local files are served as they are. */
export const imageUrl = (src: string, width = 1400) =>
  src.includes("images.unsplash.com") ? src.replace(/([?&])w=\d+/, `$1w=${width}`) : src;

/**
 * Address of a project's live website, ready for an <a href>.
 * Returns null when empty; adds https:// when the protocol is missing.
 */
export const siteUrl = (url?: string | null): string | null => {
  const value = url?.trim();
  if (!value) return null;
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
};
