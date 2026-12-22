import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import ProjectEditor from "@/components/admin/project-editor";
import { Button, Spinner } from "@/components/admin/ui";
import {
  mergeEntries,
  newLocalDraft,
  nextSortOrder,
  readLocalDrafts,
  storageKey,
  writeLocalDrafts,
  type WorkspaceEntry,
} from "@/lib/local-drafts";
import {
  cleanDraft,
  displayTitle,
  errorMessage,
  missingFields,
  type ProjectDraft,
} from "@/lib/project-utils";
import {
  createProject,
  deleteProject,
  listProjectsForAdmin,
  saveProjectOrder,
  seedDemoProjects,
  setProjectPublished,
  updateProject,
} from "@/lib/projects-repository";
import { cn } from "@/lib/utils";

type BusyAction = "publish" | "draft" | "unpublish" | "delete" | "order" | "import" | null;

const pad = (value: number) => String(value).padStart(2, "0");

function sortRemote(items: ProjectDraft[]): ProjectDraft[] {
  return [...items].sort((a, b) => a.sortOrder - b.sortOrder);
}

function statusOf(entry: WorkspaceEntry): { label: string; tone: string } {
  if (!entry.remote) return { label: "À publier · brouillon local", tone: "text-accent" };
  if (entry.online && entry.dirty) {
    return { label: "En ligne · modifications à publier", tone: "text-accent" };
  }
  if (entry.online) return { label: "En ligne", tone: "text-accent" };
  if (entry.dirty) return { label: "Brouillon · modifications à publier", tone: "text-stone" };
  return { label: "Brouillon", tone: "text-stone" };
}

/**
 * Two-pane projects administration adapted from the reference
 * "Portfolio / Projets" editor: the project list on the left, the full editor
 * on the right. Edits are auto-saved in this browser; nothing reaches the site
 * until "Publier sur le site" (or "Enregistrer le brouillon") is clicked.
 */
export default function ProjectsWorkspace() {
  const [remote, setRemote] = useState<ProjectDraft[]>([]);
  const [locals, setLocals] = useState<ProjectDraft[]>(() => readLocalDrafts());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [busy, setBusy] = useState<BusyAction>(null);
  const [saveState, setSaveState] = useState<"saved" | "saving">("saved");
  const saveTimer = useRef<number | null>(null);

  const entries = useMemo(() => mergeEntries(remote, locals), [remote, locals]);
  // The first project is opened straight away; a stale selection falls back to it too.
  const active = useMemo(
    () => entries.find((entry) => entry.key === activeKey) ?? entries[0] ?? null,
    [entries, activeKey],
  );
  const activeRef = useRef<WorkspaceEntry | null>(active);
  activeRef.current = active;

  const reload = useCallback(async () => {
    try {
      const stored = await listProjectsForAdmin();
      setRemote(sortRemote(stored));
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

  useEffect(
    () => () => {
      if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    },
    [],
  );

  const markSaving = useCallback(() => {
    setSaveState("saving");
    if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => setSaveState("saved"), 350);
  }, []);

  const storeLocals = useCallback(
    (updater: (current: ProjectDraft[]) => ProjectDraft[]) => {
      setLocals((current) => {
        const next = updater(current);
        writeLocalDrafts(next);
        return next;
      });
    },
    [],
  );

  const removeLocal = useCallback(
    (key: string) => {
      storeLocals((current) => current.filter((draft) => storageKey(draft) !== key));
    },
    [storeLocals],
  );

  const updateActive = useCallback(
    (update: (current: ProjectDraft) => ProjectDraft) => {
      const entry = activeRef.current;
      if (!entry) return;
      const next = update(entry.draft);
      const nextKey = storageKey(next);
      storeLocals((current) => {
        const exists = current.some((draft) => storageKey(draft) === nextKey);
        return exists
          ? current.map((draft) => (storageKey(draft) === nextKey ? next : draft))
          : [...current, next];
      });
      markSaving();
    },
    [markSaving, storeLocals],
  );

  function createDraft() {
    const draft = newLocalDraft();
    storeLocals((current) => [draft, ...current]);
    setActiveKey(storageKey(draft));
    setSaveState("saved");
  }

  async function persist(entry: WorkspaceEntry, publish: boolean) {
    const missing = missingFields(entry.draft);
    if (missing.length > 0) {
      toast.error(`Il manque : ${missing.join(", ")}.`);
      return;
    }
    setBusy(publish ? "publish" : "draft");
    const cleaned = cleanDraft({ ...entry.draft, published: publish });
    try {
      const existingId =
        entry.remote && entry.draft.id && remote.some((row) => row.id === entry.draft.id)
          ? entry.draft.id
          : undefined;
      let savedId: string;
      if (existingId) {
        await updateProject(existingId, cleaned);
        savedId = existingId;
      } else {
        savedId = await createProject({
          ...cleaned,
          id: undefined,
          localKey: undefined,
          sortOrder: nextSortOrder(remote),
        });
      }
      removeLocal(entry.key);
      await reload();
      setActiveKey(savedId);
      setSaveState("saved");
      toast.success(publish ? "Projet publié sur le site." : "Brouillon enregistré.");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(null);
    }
  }

  async function unpublish(entry: WorkspaceEntry) {
    const remoteId = entry.remote?.id;
    if (!remoteId) return;
    let cleaned: ProjectDraft | null = null;
    if (entry.dirty) {
      const missing = missingFields(entry.draft);
      if (missing.length > 0) {
        toast.error(`Il manque : ${missing.join(", ")}.`);
        return;
      }
      cleaned = cleanDraft({ ...entry.draft, published: false });
    }
    setBusy("unpublish");
    try {
      if (cleaned) {
        await updateProject(remoteId, cleaned);
        removeLocal(entry.key);
      } else {
        await setProjectPublished(remoteId, false);
      }
      await reload();
      toast.success("Projet retiré du site — il reste disponible en brouillon.");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(null);
    }
  }

  async function remove(entry: WorkspaceEntry) {
    const title = entry.draft.title.trim();
    const question = entry.remote
      ? `Supprimer définitivement « ${title || "ce projet"} » ? Il sera retiré du site et de la base. Pour le retirer temporairement, utilisez plutôt « Retirer du site » : le projet reste en brouillon.`
      : "Supprimer ce brouillon ?";
    if (!window.confirm(question)) return;
    setBusy("delete");
    try {
      if (entry.remote?.id) await deleteProject(entry.remote.id);
      removeLocal(entry.key);
      await reload();
      toast.success(entry.remote ? "Projet supprimé." : "Brouillon supprimé.");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(null);
    }
  }

  async function move(entry: WorkspaceEntry, direction: -1 | 1) {
    const ordered = sortRemote(remote);
    const index = ordered.findIndex((row) => row.id === entry.remote?.id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= ordered.length) return;
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
    setBusy("order");
    try {
      await saveProjectOrder(
        ordered.map((row, position) => ({ id: row.id as string, sortOrder: (position + 1) * 10 })),
      );
      await reload();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(null);
    }
  }

  async function importDemo() {
    setBusy("import");
    try {
      const count = await seedDemoProjects();
      await reload();
      toast.success(
        count > 0
          ? `${count} projet${count > 1 ? "s" : ""} d'exemple importé${count > 1 ? "s" : ""}.`
          : "Les projets d'exemple sont déjà tous présents.",
      );
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(null);
    }
  }

  const toPublishCount = entries.filter((entry) => entry.toPublish).length;
  const onlineCount = entries.filter((entry) => entry.online).length;
  const rows = remote.filter((row) => row.id);

  return (
    <div className="grid gap-6 lg:grid-cols-[330px_minmax(0,1fr)] lg:items-start">
      <aside className="border border-line lg:sticky lg:top-6">
        <div className="flex items-center justify-between gap-3 px-5 py-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.25em] text-label">Portfolio</p>
            <h2 className="mt-1 font-pixel text-lg uppercase leading-none">Projets</h2>
          </div>
          <Button
            type="button"
            variant="primary"
            onClick={createDraft}
            disabled={busy !== null || loading}
          >
            + Nouveau projet
          </Button>
        </div>

        <div className="border-y border-line px-5 py-4 text-[11px] uppercase tracking-[0.18em]">
          {toPublishCount > 0 ? (
            <p className="text-accent">{toPublishCount} à publier</p>
          ) : (
            <p className="text-accent">Tout est en ligne</p>
          )}
          <p className="mt-1 tabular-nums text-stone">
            {pad(entries.length)} projet{entries.length === 1 ? "" : "s"} · {pad(onlineCount)} en
            ligne
          </p>
          {!loading && rows.length > 0 && onlineCount === 0 ? (
            <p className="mt-2 normal-case leading-relaxed tracking-normal text-stone">
              Aucun projet publié : le site public affiche les projets d'exemple.
            </p>
          ) : null}
        </div>

        {loading ? (
          <div className="flex justify-center px-5 py-10">
            <Spinner label="Chargement des projets…" />
          </div>
        ) : loadError ? (
          <div className="px-5 py-6">
            <p role="alert" className="text-xs leading-relaxed text-red-700">
              {loadError}
            </p>
            <Button type="button" className="mt-4" onClick={() => void reload()}>
              Réessayer
            </Button>
          </div>
        ) : entries.length === 0 ? (
          <p className="px-5 py-6 text-[12px] leading-relaxed text-stone">
            Aucun projet pour le moment. Créez-en un ou importez les projets d'exemple.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {entries.map((entry) => {
              const status = statusOf(entry);
              const selected = entry.key === active?.key;
              return (
                <li
                  key={entry.key}
                  className={cn("flex items-stretch", selected && "bg-paper/[0.05]")}
                >
                  <button
                    type="button"
                    onClick={() => setActiveKey(entry.key)}
                    aria-current={selected ? "true" : undefined}
                    className={cn(
                      "flex min-w-0 flex-1 cursor-pointer items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-paper/[0.04]",
                      selected && "border-l-2 border-accent",
                    )}
                  >
                    <span className="h-10 w-14 shrink-0 overflow-hidden border border-line bg-line">
                      {entry.draft.cover.src ? (
                        <img
                          src={entry.draft.cover.src}
                          alt=""
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          "block truncate text-sm",
                          entry.draft.title.trim() ? "text-paper" : "text-stone",
                        )}
                      >
                        {displayTitle(entry.draft.title)}
                      </span>
                      <span
                        className={cn(
                          "mt-0.5 block text-[10px] uppercase tracking-[0.14em]",
                          status.tone,
                        )}
                      >
                        {status.label}
                      </span>
                    </span>
                  </button>
                  {entry.remote ? (
                    <span className="flex shrink-0 flex-col justify-center gap-1 pr-3">
                      <button
                        type="button"
                        disabled={busy !== null || rows[0]?.id === entry.remote.id}
                        onClick={() => void move(entry, -1)}
                        aria-label="Monter le projet"
                        title="Monter"
                        className="cursor-pointer border border-line px-1 text-[10px] leading-4 text-stone transition-colors hover:border-paper hover:text-paper disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        disabled={busy !== null || rows[rows.length - 1]?.id === entry.remote.id}
                        onClick={() => void move(entry, 1)}
                        aria-label="Descendre le projet"
                        title="Descendre"
                        className="cursor-pointer border border-line px-1 text-[10px] leading-4 text-stone transition-colors hover:border-paper hover:text-paper disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        ↓
                      </button>
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}

        <div className="border-t border-line px-5 py-4">
          <Button
            type="button"
            className="w-full"
            onClick={() => void importDemo()}
            disabled={busy !== null || loading}
          >
            {busy === "import" ? "Import…" : "Importer les projets d'exemple"}
          </Button>
          <p className="mt-3 text-[11px] leading-relaxed text-stone">
            Ajoute les exemples du modèle absents de la base (DMBTP, Zéphyr, Freelancia) sans
            toucher aux projets qui ont déjà la même adresse.
          </p>
        </div>

        <p className="border-t border-line px-5 py-4 text-[11px] leading-relaxed text-stone">
          Vos modifications sont enregistrées automatiquement dans cette page. Pour les mettre en
          ligne, cliquez sur « Publier sur le site ».
        </p>
      </aside>

      <div className="flex min-h-[60vh] flex-col border border-line">
        {loading ? (
          <div className="flex flex-1 items-center justify-center py-24">
            <Spinner label="Chargement des projets…" />
          </div>
        ) : loadError ? (
          <div className="px-6 py-16 text-center">
            <p role="alert" className="text-sm text-red-700">
              {loadError}
            </p>
            <Button type="button" className="mt-4" onClick={() => void reload()}>
              Réessayer
            </Button>
          </div>
        ) : entries.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
            <p className="text-sm text-paper">Votre base est encore vide.</p>
            <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-stone">
              Créez votre premier projet, ou importez les exemples fournis avec le modèle pour
              partir d'une base existante. Tant que la base est vide, le site continue d'afficher
              les exemples.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button
                type="button"
                variant="primary"
                onClick={createDraft}
                disabled={busy !== null}
              >
                Créer un projet
              </Button>
              <Button type="button" onClick={() => void importDemo()} disabled={busy !== null}>
                {busy === "import" ? "Import…" : "Importer les projets d'exemple"}
              </Button>
            </div>
          </div>
        ) : active ? (
          <ProjectEditor
            key={active.key}
            entry={active}
            saveState={saveState}
            busy={busy !== null}
            onChange={updateActive}
            onPublish={() => void persist(active, true)}
            onSaveDraft={() => void persist(active, false)}
            onUnpublish={() => void unpublish(active)}
            onDelete={() => void remove(active)}
          />
        ) : (
          <div className="flex flex-1 items-center justify-center px-6 py-16 text-center">
            <p className="text-sm text-stone">
              Sélectionnez un projet dans la liste pour le modifier, ou créez-en un nouveau.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
