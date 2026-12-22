import type { ProjectImage } from "@/data/projects";
import {
  draftSignature,
  type ProjectDraft,
} from "@/lib/project-utils";

/**
 * Browser storage for projects that are being edited. Everything typed in the
 * admin editor is kept here automatically; Supabase only receives a project
 * when "Publier sur le site" or "Enregistrer le brouillon" is clicked.
 */
export const LOCAL_DRAFTS_KEY = "portfolio.admin.localDrafts.v1";

/** A project line shown in the admin list: a database row overlaid with its local edits. */
export interface WorkspaceEntry {
  /** Stable key: database id, or the local key for a project that was never saved. */
  key: string;
  /** The version currently shown in the editor. */
  draft: ProjectDraft;
  /** The row stored in Supabase, when the project exists there. */
  remote?: ProjectDraft;
  /** True when the draft differs from the database (or was never saved). */
  dirty: boolean;
  /** True when a published row is online on the site (older content if dirty). */
  online: boolean;
  /** True when there is something to publish: unpublished draft or unpublished changes. */
  toPublish: boolean;
}

let localCounter = 0;

/** Key identifying a draft in local storage and in the list. */
export function storageKey(draft: Pick<ProjectDraft, "id" | "localKey">): string {
  return draft.localKey ?? draft.id ?? "";
}

/** A blank project that only lives in the browser until it is saved. */
export function newLocalDraft(): ProjectDraft {
  localCounter += 1;
  return {
    localKey: `local-${Date.now().toString(36)}-${localCounter}-${Math.random().toString(36).slice(2, 7)}`,
    slug: "",
    title: "",
    category: "",
    year: new Date().getFullYear(),
    url: "",
    details: [],
    summary: "",
    description: [],
    cover: { src: "", alt: "", width: 1600, height: 1200 },
    gallery: [],
    published: false,
    sortOrder: 0,
  };
}

/** Next ordering value, so a new project is appended after the existing ones. */
export function nextSortOrder(remote: ProjectDraft[]): number {
  return Math.max(0, ...remote.map((item) => item.sortOrder)) + 10;
}

function coerceImage(value: unknown): ProjectImage | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<ProjectImage>;
  if (typeof raw.src !== "string") return null;
  const type = raw.type === "video" || raw.type === "embed" ? raw.type : undefined;
  return {
    src: raw.src,
    alt: typeof raw.alt === "string" ? raw.alt : "",
    ...(type ? { type } : {}),
    ...(typeof raw.width === "number" && raw.width > 0 ? { width: raw.width } : {}),
    ...(typeof raw.height === "number" && raw.height > 0 ? { height: raw.height } : {}),
  };
}

/** Validates and completes a draft read from local storage; null when unusable. */
export function coerceLocalDraft(value: unknown): ProjectDraft | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<ProjectDraft>;
  const id = typeof raw.id === "string" && raw.id ? raw.id : undefined;
  const localKey = typeof raw.localKey === "string" && raw.localKey ? raw.localKey : undefined;
  if (!id && !localKey) return null;

  return {
    ...(id ? { id } : {}),
    ...(localKey ? { localKey } : {}),
    slug: typeof raw.slug === "string" ? raw.slug : "",
    title: typeof raw.title === "string" ? raw.title : "",
    category: typeof raw.category === "string" ? raw.category : "",
    year: typeof raw.year === "number" && Number.isFinite(raw.year) ? raw.year : null,
    url: typeof raw.url === "string" ? raw.url : "",
    details: Array.isArray(raw.details)
      ? (raw.details as unknown[])
          .filter(
            (entry): entry is Record<string, unknown> =>
              Boolean(entry) && typeof entry === "object",
          )
          .map((entry) => ({
            label: typeof entry.label === "string" ? entry.label : "",
            value: typeof entry.value === "string" ? entry.value : "",
          }))
      : [],
    summary: typeof raw.summary === "string" ? raw.summary : "",
    description: Array.isArray(raw.description)
      ? raw.description.filter((entry): entry is string => typeof entry === "string")
      : [],
    cover: coerceImage(raw.cover) ?? { src: "", alt: "", width: 1600, height: 1200 },
    gallery: Array.isArray(raw.gallery)
      ? raw.gallery
          .map(coerceImage)
          .filter((image): image is ProjectImage => image !== null)
      : [],
    published: Boolean(raw.published),
    sortOrder: typeof raw.sortOrder === "number" && Number.isFinite(raw.sortOrder) ? raw.sortOrder : 0,
  };
}

export function readLocalDrafts(): ProjectDraft[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_DRAFTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(coerceLocalDraft)
      .filter((draft): draft is ProjectDraft => draft !== null);
  } catch {
    return [];
  }
}

export function writeLocalDrafts(drafts: ProjectDraft[]): void {
  if (typeof window === "undefined") return;
  try {
    if (drafts.length === 0) window.localStorage.removeItem(LOCAL_DRAFTS_KEY);
    else window.localStorage.setItem(LOCAL_DRAFTS_KEY, JSON.stringify(drafts));
  } catch {
    // Storage unavailable (private mode, quota…): drafts stay in memory for this visit.
  }
}

function bySortOrder(a: { sortOrder: number }, b: { sortOrder: number }): number {
  return a.sortOrder - b.sortOrder;
}

/**
 * Combines database rows with local drafts:
 * - a local draft with the same id as a row overlays it and marks it dirty;
 * - a local draft without a matching row becomes a browser-only project
 *   (its stale id is dropped so publishing inserts a fresh row);
 * - database rows keep their ordering, browser-only drafts come first.
 */
export function mergeEntries(remote: ProjectDraft[], locals: ProjectDraft[]): WorkspaceEntry[] {
  const remoteById = new Map(remote.filter((row) => row.id).map((row) => [row.id as string, row]));
  const localById = new Map<string, ProjectDraft>();
  const localOnly: ProjectDraft[] = [];

  for (const local of locals) {
    const key = storageKey(local);
    if (!key) continue;
    if (local.id && remoteById.has(local.id)) {
      localById.set(local.id, local);
    } else if (local.id) {
      const { id: _staleId, ...rest } = local;
      localOnly.push({ ...rest, localKey: local.localKey ?? local.id });
    } else {
      localOnly.push(local);
    }
  }

  const entries: WorkspaceEntry[] = localOnly.map((draft) => ({
    key: storageKey(draft),
    draft,
    remote: undefined,
    dirty: true,
    online: false,
    toPublish: true,
  }));

  for (const row of [...remote].filter((item) => item.id).sort(bySortOrder)) {
    const local = row.id ? localById.get(row.id) : undefined;
    const draft = local ?? row;
    const dirty = Boolean(local) && draftSignature(local as ProjectDraft) !== draftSignature(row);
    const online = Boolean(row.published);
    entries.push({
      key: row.id as string,
      draft,
      remote: row,
      dirty,
      online,
      toPublish: !online || dirty,
    });
  }

  return entries;
}
