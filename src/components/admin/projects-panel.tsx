import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import ProjectForm from "@/components/admin/project-form";
import { Button, Spinner } from "@/components/admin/ui";
import { errorMessage, type ProjectDraft } from "@/lib/project-utils";
import {
  createProject,
  deleteProject,
  listProjectsForAdmin,
  saveProjectOrder,
  seedDemoProjects,
  setProjectPublished,
  updateProject,
} from "@/lib/projects-repository";

function newDraft(): ProjectDraft {
  return {
    title: "",
    slug: "",
    category: "",
    year: new Date().getFullYear(),
    url: "",
    details: [
      { label: "Client", value: "" },
      { label: "Rôle", value: "" },
      { label: "Livrables", value: "" },
      { label: "Outils", value: "" },
    ],
    summary: "",
    description: [],
    cover: { src: "", alt: "", width: 1600, height: 1200 },
    gallery: [],
    published: true,
    sortOrder: 0,
  };
}

function sortByOrder(items: ProjectDraft[]): ProjectDraft[] {
  return [...items].sort((a, b) => a.sortOrder - b.sortOrder);
}

export default function ProjectsPanel() {
  const [items, setItems] = useState<ProjectDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editor, setEditor] = useState<ProjectDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    try {
      const stored = await listProjectsForAdmin();
      setItems(sortByOrder(stored));
      setLoadError(null);
    } catch (error) {
      setLoadError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (!editor) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [editor]);

  useEffect(() => {
    if (!editor) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) setEditor(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editor, saving]);

  const save = async (draft: ProjectDraft) => {
    setSaving(true);
    try {
      if (draft.id) {
        await updateProject(draft.id, draft);
        toast.success("Projet mis à jour.");
      } else {
        await createProject(draft);
        toast.success("Projet ajouté au site.");
      }
      setEditor(null);
      await reload();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: ProjectDraft) => {
    if (!item.id) return;
    const confirmed = window.confirm(
      `Supprimer « ${item.title} » ? Le projet sera retiré du site (les photos restent dans Supabase Storage).`,
    );
    if (!confirmed) return;
    setBusy(true);
    try {
      await deleteProject(item.id);
      toast.success("Projet supprimé.");
      await reload();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const togglePublished = async (item: ProjectDraft) => {
    if (!item.id) return;
    setBusy(true);
    try {
      await setProjectPublished(item.id, !item.published);
      toast.success(item.published ? "Projet repassé en brouillon." : "Projet publié.");
      await reload();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const move = async (item: ProjectDraft, direction: -1 | 1) => {
    if (!item.id) return;
    const ordered = sortByOrder(items);
    const index = ordered.findIndex((entry) => entry.id === item.id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= ordered.length) return;
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
    setBusy(true);
    try {
      await saveProjectOrder(
        ordered.map((entry, position) => ({ id: entry.id!, sortOrder: (position + 1) * 10 })),
      );
      await reload();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const seed = async () => {
    setBusy(true);
    try {
      const count = await seedDemoProjects();
      toast.success(`${count} projets d'exemple importés.`);
      await reload();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const ordered = sortByOrder(items);
  const publishedCount = items.filter((item) => item.published).length;

  return (
    <div>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-paper">
            {items.length} projet{items.length === 1 ? "" : "s"} dans la base
            {items.length > 0
              ? ` · ${publishedCount} publié${publishedCount === 1 ? "" : "s"}`
              : ""}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-stone">
            Les projets publiés apparaissent dans la section « Travaux » du site.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/"
            className="inline-flex items-center justify-center border border-line px-4 py-2 text-[11px] uppercase tracking-[0.18em] text-stone transition-colors hover:border-paper hover:text-paper"
          >
            Voir le site
          </a>
          <Button variant="primary" onClick={() => setEditor(newDraft())}>
            + Nouveau projet
          </Button>
        </div>
      </div>

      {!loading && !loadError && items.length > 0 && publishedCount === 0 ? (
        <p className="mb-5 border border-line bg-black/5 px-4 py-3 text-[12px] leading-relaxed text-stone">
          Aucun projet n'est publié pour le moment : le site public affiche les projets d'exemple du
          modèle. Publiez un projet pour le remplacer.
        </p>
      ) : null}

      {loading ? (
        <div className="flex justify-center border border-line py-20">
          <Spinner label="Chargement des projets…" />
        </div>
      ) : loadError ? (
        <div className="border border-red-500/40 bg-red-500/5 px-5 py-8">
          <p className="text-sm text-red-700">{loadError}</p>
          <Button className="mt-5" onClick={() => void reload()}>
            Réessayer
          </Button>
        </div>
      ) : ordered.length === 0 ? (
        <div className="border border-line px-6 py-14 text-center">
          <p className="text-sm text-paper">Votre base est encore vide.</p>
          <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-stone">
            Créez votre premier projet, ou importez les exemples fournis avec le modèle pour partir
            d'une base existante.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button variant="primary" onClick={() => setEditor(newDraft())}>
              Créer un projet
            </Button>
            <Button disabled={busy} onClick={() => void seed()}>
              {busy ? "Import…" : "Importer les projets d'exemple"}
            </Button>
          </div>
          <p className="mx-auto mt-6 max-w-md text-[11px] leading-relaxed text-stone">
            Tant que la base est vide, le site continue d'afficher les exemples du modèle.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {ordered.map((item, index) => (
            <li key={item.id} className="border border-line">
              <div className="flex flex-col gap-4 p-4 md:flex-row md:items-center">
                <div className="h-16 w-24 shrink-0 overflow-hidden bg-line">
                  {item.cover.src ? (
                    <img
                      src={item.cover.src}
                      alt=""
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : null}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-paper">{item.title || "(sans titre)"}</p>
                  <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-stone">
                    {[
                      item.category,
                      item.year,
                      `${item.gallery.length} image${item.gallery.length === 1 ? "" : "s"}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="mt-1 text-[11px]">
                    <span className={item.published ? "text-accent" : "text-stone"}>
                      {item.published ? "● En ligne" : "○ Brouillon"}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="ghost"
                    disabled={busy || index === 0}
                    onClick={() => void move(item, -1)}
                    aria-label="Monter"
                    title="Monter"
                  >
                    ↑
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={busy || index === ordered.length - 1}
                    onClick={() => void move(item, 1)}
                    aria-label="Descendre"
                    title="Descendre"
                  >
                    ↓
                  </Button>
                  <Button disabled={busy} onClick={() => setEditor({ ...item })}>
                    Modifier
                  </Button>
                  <Button disabled={busy} onClick={() => void togglePublished(item)}>
                    {item.published ? "Dépublier" : "Publier"}
                  </Button>
                  <Button variant="danger" disabled={busy} onClick={() => void remove(item)}>
                    Supprimer
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editor ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-3 md:p-8">
          <div className="mx-auto w-full max-w-3xl border border-line bg-ink shadow-2xl">
            <ProjectForm
              initial={editor}
              saving={saving}
              onCancel={() => setEditor(null)}
              onSave={save}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
