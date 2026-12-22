import { useRef, useState, type ReactNode } from "react";
import DropZone from "@/components/admin/dropzone";
import { Button, Field, TextArea, TextInput } from "@/components/admin/ui";
import type { ProjectImage } from "@/data/projects";
import {
  MAX_VIDEO_BYTES,
  isAcceptedImage,
  isAcceptedVideo,
} from "@/lib/image-optimizer";
import type { WorkspaceEntry } from "@/lib/local-drafts";
import { classifyMediaLink } from "@/lib/media-links";
import {
  errorMessage,
  galleryCounts,
  missingFields,
  readImageSize,
  type ProjectDraft,
} from "@/lib/project-utils";
import { uploadProjectImage } from "@/lib/projects-repository";
import { cn } from "@/lib/utils";

interface ProjectEditorProps {
  entry: WorkspaceEntry;
  /** "saved" once the page auto-save has stored the latest changes in the browser. */
  saveState: "saved" | "saving";
  /** True while a database action (publish, draft, unpublish, delete) is running. */
  busy: boolean;
  onChange: (update: (current: ProjectDraft) => ProjectDraft) => void;
  onPublish: () => void;
  onSaveDraft: () => void;
  onUnpublish: () => void;
  onDelete: () => void;
}

const pad = (value: number) => String(value).padStart(2, "0");

function Section({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="border-t border-line pt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-pixel text-sm uppercase tracking-[0.1em] text-paper">{title}</h3>
        {aside ? <span className="text-[11px] text-stone">{aside}</span> : null}
      </div>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function mediaLabel(media: ProjectImage): string {
  if (media.type === "embed") return "Lecteur intégré";
  if (media.type === "video") return "Vidéo";
  return "Photo";
}

function MediaPreview({ media, title }: { media: ProjectImage; title: string }) {
  if (media.type === "embed") {
    let host = media.src;
    try {
      host = new URL(media.src).hostname.replace(/^www\./, "");
    } catch {
      // keep the raw address when it is not a full URL
    }
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-1 border border-line bg-black/20 px-3 text-center">
        <span aria-hidden="true" className="text-lg text-accent">
          ▶
        </span>
        <span className="max-w-full truncate text-[11px] uppercase tracking-[0.16em] text-stone">
          {host}
        </span>
      </div>
    );
  }
  if (media.type === "video") {
    return (
      <video
        src={media.src}
        muted
        playsInline
        preload="metadata"
        aria-label={media.alt || title}
        className="aspect-video w-full bg-black object-cover"
      />
    );
  }
  return (
    <img
      src={media.src}
      alt={media.alt || title}
      loading="lazy"
      className="aspect-video w-full border border-line bg-black/10 object-cover"
    />
  );
}

/**
 * Full editor for one project, laid out like the reference "Portfolio / Projets"
 * screen: title and missing-fields checklist, cover, infos, text and gallery,
 * with auto-save in this page and explicit publish / draft actions.
 */
export default function ProjectEditor({
  entry,
  saveState,
  busy,
  onChange,
  onPublish,
  onSaveDraft,
  onUnpublish,
  onDelete,
}: ProjectEditorProps) {
  const { draft } = entry;
  const [galleryLink, setGalleryLink] = useState("");
  const [uploading, setUploading] = useState<"cover" | "gallery" | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const uploadingLock = useRef(false);

  const patch = (values: Partial<ProjectDraft>) =>
    onChange((current) => ({ ...current, ...values }));

  const patchMedia = (index: number, values: Partial<ProjectImage>) =>
    onChange((current) => ({
      ...current,
      gallery: current.gallery.map((media, position) =>
        position === index ? { ...media, ...values } : media,
      ),
    }));

  const missing = missingFields(draft);
  const counts = galleryCounts(draft.gallery);
  const working = busy || uploading !== null;

  async function uploadCover(file: File) {
    setFormError(null);
    if (!isAcceptedImage(file)) {
      setFormError("Formats acceptés pour la photo principale : JPG, PNG ou WebP.");
      return;
    }
    setUploading("cover");
    try {
      const image = await uploadProjectImage(file, draft.slug || draft.title || "projet");
      const size = await readImageSize(image.src);
      onChange((current) => ({
        ...current,
        cover: {
          ...image,
          alt: current.cover.alt,
          ...(size.width > 0 ? { width: size.width, height: size.height } : {}),
        },
      }));
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setUploading(null);
    }
  }

  async function uploadGallery(files: File[]) {
    if (uploadingLock.current) return;
    uploadingLock.current = true;
    setUploading("gallery");
    setFormError(null);
    const uploaded: ProjectImage[] = [];
    const messages: string[] = [];
    try {
      for (const file of files) {
        if (isAcceptedImage(file)) {
          try {
            const image = await uploadProjectImage(file, draft.slug || draft.title || "projet");
            uploaded.push({ ...image, alt: "" });
          } catch (error) {
            messages.push(errorMessage(error));
          }
        } else if (isAcceptedVideo(file)) {
          if (file.size > MAX_VIDEO_BYTES) {
            messages.push(
              `« ${file.name} » dépasse 20 Mo : ajoutez plutôt un lien vidéo (YouTube, Vimeo…).`,
            );
            continue;
          }
          try {
            const video = await uploadProjectImage(file, draft.slug || draft.title || "projet");
            uploaded.push({ ...video, type: "video", alt: "" });
          } catch (error) {
            messages.push(errorMessage(error));
          }
        } else {
          messages.push(
            `« ${file.name} » n'est pas un format accepté (photos : JPG, PNG ou WebP · vidéos : MP4 ou WebM).`,
          );
        }
      }
      if (uploaded.length > 0) {
        onChange((current) => ({ ...current, gallery: [...current.gallery, ...uploaded] }));
      }
      if (messages.length > 0) setFormError(messages.join(" "));
    } finally {
      uploadingLock.current = false;
      setUploading(null);
    }
  }

  async function detectCoverSize() {
    const src = draft.cover.src.trim();
    if (!/^(https?:)?\/\//i.test(src) && !src.startsWith("/")) return;
    const size = await readImageSize(src);
    if (size.width > 0 && size.height > 0) {
      onChange((current) => ({
        ...current,
        cover: { ...current.cover, width: size.width, height: size.height },
      }));
    }
  }

  function addGalleryLink() {
    const value = galleryLink.trim();
    if (!value) return;
    const detected = classifyMediaLink(value);
    if (!detected) {
      setFormError(
        "Lien non reconnu. Collez une adresse YouTube, Vimeo, Dailymotion, Loom, Streamable, Google Drive ou un fichier .mp4.",
      );
      return;
    }
    setFormError(null);
    setGalleryLink("");
    onChange((current) => ({
      ...current,
      gallery: [...current.gallery, { src: detected.src, alt: "", type: detected.type }],
    }));
  }

  function moveMedia(index: number, direction: -1 | 1) {
    const target = index + direction;
    onChange((current) => {
      if (target < 0 || target >= current.gallery.length) return current;
      const gallery = [...current.gallery];
      [gallery[index], gallery[target]] = [gallery[target], gallery[index]];
      return { ...current, gallery };
    });
  }

  function removeMedia(index: number) {
    onChange((current) => ({
      ...current,
      gallery: current.gallery.filter((_, position) => position !== index),
    }));
  }

  const publishDisabled = working || (entry.online && !entry.dirty);
  const draftDisabled = working || (Boolean(entry.remote) && !entry.dirty);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-ink px-5 py-3 md:px-8">
        <div className="flex items-center gap-2.5 text-[11px] uppercase tracking-[0.2em]">
          <span
            aria-hidden="true"
            className={cn(
              "size-2",
              saveState === "saved" ? "bg-accent" : "animate-blink bg-stone",
            )}
          />
          <span role="status" aria-live="polite" className="text-stone">
            {saveState === "saved" ? "Enregistré" : "Enregistrement…"}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!entry.online ? (
            <Button type="button" onClick={onSaveDraft} disabled={draftDisabled}>
              Enregistrer le brouillon
            </Button>
          ) : null}
          <Button type="button" variant="primary" onClick={onPublish} disabled={publishDisabled}>
            Publier sur le site
          </Button>
        </div>
      </header>

      <div className="space-y-8 px-5 py-7 md:px-8">
        <div className="space-y-3">
          <Field label="Titre du projet *" htmlFor="project-title">
            <TextInput
              id="project-title"
              value={draft.title}
              onChange={(event) => patch({ title: event.target.value })}
              placeholder="Ex. Site vitrine DMBTP"
              required
              aria-invalid={!draft.title.trim()}
            />
          </Field>
          <p
            aria-live="polite"
            className={cn(
              "text-[12px] leading-relaxed",
              missing.length > 0 ? "text-red-700" : "text-stone",
            )}
          >
            {missing.length > 0
              ? `Il manque : ${missing.join(", ")}`
              : entry.online && !entry.dirty
                ? "Ce projet est en ligne sur le site."
                : "Tous les champs obligatoires sont remplis."}
          </p>
        </div>

        <Section title="Image mise en avant *">
          <DropZone
            title="Ajoutez la photo principale"
            hint="Glissez votre photo ici, ou JPG, PNG ou WebP · réduite automatiquement"
            inputLabel="Choisir la photo principale"
            accept="image/jpeg,image/png,image/webp"
            actionLabel={
              draft.cover.src
                ? "Remplacer la photo"
                : uploading === "cover"
                  ? "Envoi…"
                  : "Choisir une photo"
            }
            busy={uploading === "cover"}
            busyLabel="Compression et envoi…"
            onFiles={(files) => void uploadCover(files[0])}
            preview={
              draft.cover.src ? (
                <img
                  src={draft.cover.src}
                  alt={draft.cover.alt || draft.title}
                  className="max-h-72 w-auto max-w-full border border-line object-contain"
                />
              ) : undefined
            }
          />
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Ou URL de l'image" htmlFor="project-cover-url">
              <TextInput
                id="project-cover-url"
                value={draft.cover.src}
                onChange={(event) =>
                  patch({ cover: { ...draft.cover, src: event.target.value } })
                }
                onBlur={() => void detectCoverSize()}
                placeholder="https://… ou /projets/…"
              />
            </Field>
            <Field
              label="Texte alternatif"
              htmlFor="project-cover-alt"
              hint="Décrit l'image pour l'accessibilité et Google."
            >
              <TextInput
                id="project-cover-alt"
                value={draft.cover.alt}
                onChange={(event) => patch({ cover: { ...draft.cover, alt: event.target.value } })}
                placeholder={draft.title || "Aperçu du projet"}
              />
            </Field>
          </div>
        </Section>

        <Section title="Infos" aside="Fiche du projet">
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Catégorie *" htmlFor="project-category">
              <TextInput
                id="project-category"
                value={draft.category}
                onChange={(event) => patch({ category: event.target.value })}
                placeholder="Site vitrine, E-commerce…"
                required
                aria-invalid={!draft.category.trim()}
              />
            </Field>
            <Field label="Année" htmlFor="project-year">
              <TextInput
                id="project-year"
                type="number"
                value={draft.year ?? ""}
                onChange={(event) =>
                  patch({ year: event.target.value ? Number(event.target.value) : null })
                }
                placeholder="2026"
              />
            </Field>
            <Field label="Lien vers le site" htmlFor="project-url">
              <TextInput
                id="project-url"
                type="url"
                value={draft.url ?? ""}
                onChange={(event) => patch({ url: event.target.value })}
                placeholder="https://exemple.com"
              />
            </Field>
          </div>

          <div className="space-y-3">
            <p className="text-[11px] leading-relaxed text-stone">
              Infos complémentaires · affichées seulement si remplies
            </p>
            {draft.details.length > 0 ? (
              <div className="space-y-2">
                {draft.details.map((detail, index) => (
                  <div
                    key={index}
                    className="grid gap-2 md:grid-cols-[1fr_1.4fr_auto]"
                  >
                    <TextInput
                      value={detail.label}
                      onChange={(event) =>
                        onChange((current) => ({
                          ...current,
                          details: current.details.map((entry, position) =>
                            position === index
                              ? { ...entry, label: event.target.value }
                              : entry,
                          ),
                        }))
                      }
                      placeholder="Client"
                      aria-label={`Libellé de l'info ${index + 1}`}
                    />
                    <TextInput
                      value={detail.value}
                      onChange={(event) =>
                        onChange((current) => ({
                          ...current,
                          details: current.details.map((entry, position) =>
                            position === index
                              ? { ...entry, value: event.target.value }
                              : entry,
                          ),
                        }))
                      }
                      placeholder="Nom du client"
                      aria-label={`Valeur de l'info ${index + 1}`}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() =>
                        onChange((current) => ({
                          ...current,
                          details: current.details.filter(
                            (_, position) => position !== index,
                          ),
                        }))
                      }
                      aria-label={`Supprimer l'info ${index + 1}`}
                    >
                      ✕
                    </Button>
                  </div>
                ))}
              </div>
            ) : null}
            <Button
              type="button"
              onClick={() =>
                onChange((current) => ({
                  ...current,
                  details: [...current.details, { label: "", value: "" }],
                }))
              }
            >
              + Ajouter une info
            </Button>
          </div>
        </Section>

        <Section title="Texte" aside="Optionnel">
          <Field label="Accroche" htmlFor="project-summary">
            <TextArea
              id="project-summary"
              value={draft.summary}
              onChange={(event) => patch({ summary: event.target.value })}
              placeholder="Un site vitrine clair pour une entreprise de BTP."
              className="min-h-20"
            />
          </Field>
          <Field
            label="Description"
            htmlFor="project-description"
            hint="Laissez une ligne vide entre deux paragraphes."
          >
            <TextArea
              id="project-description"
              value={draft.description.join("\n\n")}
              onChange={(event) => patch({ description: event.target.value.split(/\n\s*\n/) })}
              placeholder="Racontez le projet, le brief, ce qui a été livré…"
              className="min-h-40"
            />
          </Field>
        </Section>

        <Section
          title="Galerie"
          aside={
            <span className="tabular-nums">
              {pad(counts.photos)} photo{counts.photos > 1 ? "s" : ""} ·{" "}
              {pad(counts.videos)} vidéo{counts.videos > 1 ? "s" : ""}
            </span>
          }
        >
          {draft.gallery.length > 0 ? (
            <ol className="grid gap-3 sm:grid-cols-2">
              {draft.gallery.map((media, index) => (
                <li key={`${index}-${media.src}`} className="border border-line p-3">
                  <MediaPreview media={media} title={draft.title} />
                  <TextInput
                    id={`project-gallery-${index}-alt`}
                    value={media.alt}
                    onChange={(event) => patchMedia(index, { alt: event.target.value })}
                    placeholder="Texte alternatif (optionnel)"
                    aria-label={`Texte alternatif du média ${index + 1}`}
                    className="mt-3"
                  />
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-[10px] uppercase tracking-[0.18em] text-stone">
                      {pad(index + 1)} · {mediaLabel(media)}
                    </span>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        className="px-2"
                        onClick={() => moveMedia(index, -1)}
                        disabled={index === 0}
                        aria-label={`Déplacer le média ${index + 1} vers la gauche`}
                        title="Déplacer vers la gauche"
                      >
                        ←
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        className="px-2"
                        onClick={() => moveMedia(index, 1)}
                        disabled={index === draft.gallery.length - 1}
                        aria-label={`Déplacer le média ${index + 1} vers la droite`}
                        title="Déplacer vers la droite"
                      >
                        →
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        className="px-2"
                        onClick={() => removeMedia(index)}
                        aria-label={`Retirer le média ${index + 1}`}
                        title="Retirer"
                      >
                        ✕
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          ) : null}

          <DropZone
            title="Ajoutez les photos et vidéos du projet"
            hint="Glissez vos photos ou vidéos ici, ou Photos JPG, PNG ou WebP · vidéos MP4 ou WebM, 20 Mo maximum"
            inputLabel="Choisir des photos ou vidéos"
            accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
            multiple
            actionLabel={uploading === "gallery" ? "Envoi…" : "Choisir des fichiers"}
            busy={uploading === "gallery"}
            busyLabel="Compression et envoi…"
            onFiles={(files) => void uploadGallery(files)}
          />

          <div className="space-y-2">
            <div className="flex flex-col gap-2 sm:flex-row">
              <TextInput
                id="project-gallery-link"
                aria-label="Lien vidéo ou lecteur"
                value={galleryLink}
                onChange={(event) => setGalleryLink(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addGalleryLink();
                  }
                }}
                placeholder="Lien YouTube, Vimeo, Dailymotion, Loom, Streamable, Google Drive ou .mp4"
              />
              <Button
                type="button"
                onClick={addGalleryLink}
                disabled={!galleryLink.trim() || uploading !== null}
              >
                Ajouter le lien
              </Button>
            </div>
            <p className="text-[11px] leading-relaxed text-stone">
              YouTube, Vimeo, Dailymotion, Loom, Streamable, Google Drive ou fichier .mp4 · pour
              les vidéos de plus de 20 Mo.
            </p>
          </div>
        </Section>

        {formError ? (
          <p
            role="alert"
            className="border border-red-500/50 bg-red-500/10 px-3 py-2 text-xs leading-relaxed text-red-700"
          >
            {formError}
          </p>
        ) : null}

        <section className="border-t border-line pt-6">
          <p className="text-[12px] leading-relaxed text-stone">
            Pour retirer temporairement un projet, masquez-le plutôt que de le supprimer.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {entry.online ? (
              <Button type="button" onClick={onUnpublish} disabled={working}>
                Retirer du site
              </Button>
            ) : null}
            <Button type="button" variant="danger" onClick={onDelete} disabled={working}>
              {entry.remote ? "Supprimer le projet" : "Supprimer le brouillon"}
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
