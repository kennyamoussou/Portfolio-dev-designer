import demoProjectsData from "@/data/projects.json";
import type { Project, ProjectImage } from "@/data/projects";
import {
  draftToRow,
  rowToDraft,
  rowToProject,
  slugify,
  type ProjectDraft,
  type ProjectRow,
} from "@/lib/project-utils";
import { optimizeImage } from "@/lib/image-optimizer";
import { getSupabase } from "@/lib/supabase";

export const PROJECT_IMAGES_BUCKET = "projects";

function client() {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase n'est pas configuré sur ce site.");
  return supabase;
}

function isNetworkError(error: { message?: string; name?: string }): boolean {
  return (
    error.name === "AuthRetryableFetchError" ||
    /failed to fetch|fetch failed|networkerror|network request failed|load failed/i.test(
      error.message ?? "",
    )
  );
}

/**
 * Turns Supabase errors into actionable French messages.
 * - "permission denied" (42501) means the SQL grants are missing (setup.sql
 *   was not run since the grants were added): tell the admin to re-run it.
 * - a row-level security refusal means the connected account is not in
 *   public.admins.
 */
export function toUserError(error: { code?: string; message: string; name?: string }): Error {
  if (isNetworkError(error)) {
    return new Error(
      "Impossible de joindre Supabase. Vérifiez votre connexion Internet puis réessayez.",
    );
  }
  if (error.code === "23505") {
    return new Error(
      "Un autre projet utilise déjà cette adresse (slug). Modifiez légèrement le titre de l'un des deux projets.",
    );
  }
  const message = error.message ?? "";
  if (error.code === "42501" || /row-level security/i.test(message)) {
    if (/permission denied/i.test(message)) {
      return new Error(
        "La base Supabase refuse l'accès aux tables (droits SQL manquants). Exécutez à nouveau supabase/setup.sql dans Supabase → SQL Editor → Run, puis rechargez cette page.",
      );
    }
    return new Error(
      "Action refusée : ce compte n'a pas les droits d'administration. Vérifiez votre email dans la table public.admins (voir supabase/setup.sql).",
    );
  }
  return new Error(message);
}

/** Projects displayed on the public site (published only). */
export async function listPublishedProjects(): Promise<Project[]> {
  const { data, error } = await client()
    .from("projects")
    .select("*")
    .eq("published", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw toUserError(error);
  return ((data ?? []) as ProjectRow[]).map(rowToProject);
}

/** Every project, drafts included, for the admin panel. */
export async function listProjectsForAdmin(): Promise<ProjectDraft[]> {
  const { data, error } = await client()
    .from("projects")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw toUserError(error);
  return ((data ?? []) as ProjectRow[]).map(rowToDraft);
}

async function nextSortOrder(): Promise<number> {
  const { data } = await client()
    .from("projects")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1);
  const last = (data as { sort_order: number | null }[] | null)?.[0]?.sort_order ?? 0;
  return last + 10;
}

/** Creates a project and returns its new database id. */
export async function createProject(draft: ProjectDraft): Promise<string> {
  const supabase = client();
  const payload = draftToRow({
    ...draft,
    sortOrder: draft.sortOrder || (await nextSortOrder()),
  });
  const { data, error } = await supabase.from("projects").insert(payload).select("id").single();
  if (error) throw toUserError(error);
  return (data as { id: string }).id;
}

export async function updateProject(id: string, draft: ProjectDraft): Promise<void> {
  const { error } = await client().from("projects").update(draftToRow(draft)).eq("id", id);
  if (error) throw toUserError(error);
}

export async function deleteProject(id: string): Promise<void> {
  const { error } = await client().from("projects").delete().eq("id", id);
  if (error) throw toUserError(error);
}

export async function setProjectPublished(id: string, published: boolean): Promise<void> {
  const { error } = await client().from("projects").update({ published }).eq("id", id);
  if (error) throw toUserError(error);
}

export async function saveProjectOrder(items: { id: string; sortOrder: number }[]): Promise<void> {
  const supabase = client();
  const results = await Promise.all(
    items.map((item) =>
      supabase.from("projects").update({ sort_order: item.sortOrder }).eq("id", item.id),
    ),
  );
  const failed = results.find((result) => result.error)?.error;
  if (failed) throw toUserError(failed);
}

/**
 * Uploads a project photo or video to the public "projects" storage bucket.
 * Photos (JPG, PNG, WebP) are resized and converted to WebP in the browser
 * first; videos are sent untouched.
 */
export async function uploadProjectImage(file: File, slug: string): Promise<ProjectImage> {
  const supabase = client();
  const prepared = file.type.startsWith("image/") ? await optimizeImage(file) : file;
  const extension = prepared.name.split(".").pop()?.toLowerCase() || "bin";
  const path = `${slugify(slug)}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const { error } = await supabase.storage
    .from(PROJECT_IMAGES_BUCKET)
    .upload(path, prepared, { cacheControl: "31536000", contentType: prepared.type || undefined });
  if (error) throw toUserError(error);
  const { data } = supabase.storage.from(PROJECT_IMAGES_BUCKET).getPublicUrl(path);
  return { src: data.publicUrl, alt: prepared.name.replace(/\.[^.]+$/, "") };
}

/**
 * Adds the built-in example projects that are not in the database yet, as
 * published projects. Existing projects (same slug) are left untouched, so
 * this never overwrites a project edited in the admin. Returns how many
 * examples were added.
 */
export async function seedDemoProjects(): Promise<number> {
  const rows = (demoProjectsData as Project[]).map((project, index) =>
    draftToRow({
      ...project,
      published: true,
      sortOrder: (index + 1) * 10,
    }),
  );
  const { data, error } = await client()
    .from("projects")
    .upsert(rows, { onConflict: "slug", ignoreDuplicates: true })
    .select("id");
  if (error) throw toUserError(error);
  return (data ?? []).length;
}

/* ---------------------------------------------------------------- auth --- */

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await client().auth.signInWithPassword({ email: email.trim(), password });
  if (!error) return;
  if (isNetworkError(error)) {
    throw new Error(
      "Impossible de joindre Supabase. Vérifiez votre connexion Internet puis réessayez.",
    );
  }
  if (/invalid login credentials/i.test(error.message)) {
    throw new Error("Email ou mot de passe incorrect.");
  }
  if (/email not confirmed/i.test(error.message)) {
    throw new Error(
      "Cet email n'est pas confirmé. Dans Supabase, créez l'utilisateur avec « Auto Confirm User » coché.",
    );
  }
  throw new Error(error.message);
}

export async function signOut(): Promise<void> {
  await client().auth.signOut();
}

export async function currentEmail(): Promise<string | null> {
  const { data } = await client().auth.getUser();
  return data.user?.email ?? null;
}

/**
 * Checks the admins table. `is_admin()` runs with elevated rights, so a `true`
 * result proves this account is allowed to edit even if the table's own RLS
 * policy hides the row. Falls back to reading the row directly.
 */
export async function currentUserIsAdmin(): Promise<boolean> {
  const supabase = client();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user?.email) return false;

  const rpc = await supabase.rpc("is_admin");
  if (!rpc.error) return rpc.data === true;

  const { data, error } = await supabase.from("admins").select("email").maybeSingle();
  if (error) return false;
  return Boolean(data);
}
