import { useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { Button, Field, Select, TextArea, TextInput } from "@/components/admin/ui";
import type { ProjectImage } from "@/data/projects";
import { errorMessage, readImageSize, slugify, type ProjectDraft } from "@/lib/project-utils";
import { uploadProjectImage } from "@/lib/projects-repository";

interface ProjectFormProps {
  initial: ProjectDraft;
  saving: boolean;
  onCancel: () => void;
  onSave: (draft: ProjectDraft) => Promise<void> | void;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line pt-6">
      <h3 className="text-[11px] uppercase tracking-[0.22em] text-label">{title}</h3>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function ImagePreview({ image }: { image: ProjectImage }) {
  if (!image.src) {
    return (
      <div className="flex h-28 w-full items-center justify-center border border-dashed border-line text-[11px] uppercase tracking-[0.15em] text-stone">
        Aucune image
      </div>
    );
  }
  if (image.type === "video" || image.type === "embed") {
    return (
      <div className="flex h-28 w-full items-center justify-center border border-line bg-black/5 text-[11px] uppercase tracking-[0.15em] text-stone">
        Vidéo / lecteur
      </div>
    );
  }
  return (
    <img
      src={image.src}
      alt=""
      className="h-28 w-full border border-line object-cover"
      loading="lazy"
    />
  );
}

export default function ProjectForm({ initial, saving, onCancel, onSave }: ProjectFormProps) {
  const [draft, setDraft] = useState<ProjectDraft>(() => ({
    ...initial,
    cover: { ...initial.cover },
    details: initial.details.map((detail) => ({ ...detail })),
    gallery: initial.gallery.map((image) => ({ ...image })),
  }));
  const [description, setDescription] = useState(initial.description.join("\n\n"));
  const [galleryUrl, setGalleryUrl] = useState("");
  const [uploading, setUploading] = useState<"cover" | "gallery" | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);

  const patch = (values: Partial<ProjectDraft>) =>
    setDraft((current) => ({ ...current, ...values }));

  async function uploadCover(file: File) {
    setUploading("cover");
    setFormError(null);
    try {
      const image = await uploadProjectImage(file, draft.slug || draft.title || "projet");
      const size = await readImageSize(image.src);
      setDraft((current) => ({
        ...current,
        cover: { ...image, ...(size.width > 0 ? size : {}) },
      }));
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setUploading(null);
    }
  }

  async function uploadGallery(files: FileList | File[]) {
    const list = Array.from(files);
    if (list.length === 0) return;
    setUploading("gallery");
    setFormError(null);
    try {
      const uploaded: ProjectImage[] = [];
      for (const file of list) {
        const image = await uploadProjectImage(file, draft.slug || draft.title || "projet");
        uploaded.push(file.type.startsWith("video/") ? { ...image, type: "video" } : image);
      }
      setDraft((current) => ({ ...current, gallery: [...current.gallery, ...uploaded] }));
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setUploading(null);
    }
  }

  async function detectCoverSize() {
    const src = draft.cover.src.trim();
    if (!src) return;
    const size = await readImageSize(src);
    if (size.width > 0) {
      setDraft((current) => ({ ...current, cover: { ...current.cover, ...size } }));
    }
  }

  function addGalleryUrl() {
    const src = galleryUrl.trim();
    if (!src) return;
    setDraft((current) => ({
      ...current,
      gallery: [...current.gallery, { src, alt: "" }],
    }));
    setGalleryUrl("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || uploading) return;
    const title = draft.title.trim();
    const coverSrc = draft.cover.src.trim();
    if (!title) {
      setFormError("Donnez un titre au projet.");
      return;
    }
    if (!coverSrc) {
      setFormError("Ajoutez une image de couverture (fichier ou URL).");
      return;
    }
    setFormError(null);
    void onSave({
      ...draft,
      title,
      slug: slugify(draft.slug || title),
      category: draft.category.trim() || "Projet",
      summary: draft.summary.trim(),
      cover: { ...draft.cover, src: coverSrc, alt: draft.cover.alt.trim() || title },
      gallery: draft.gallery
        .filter((image) => image.src.trim())
        .map((image) => ({
          ...image,
          src: image.src.trim(),
          alt: image.alt.trim() || title,
        })),
      description: description
        .split(/\n\s*\n/)
        .map((entry) => entry.trim())
        .filter(Boolean),
      details: draft.details
        .map((detail) => ({ label: detail.label.trim(), value: detail.value.trim() }))
        .filter((detail) => detail.label && detail.value),
    });
  }

  return (
    <div className="flex max-h-[92vh] flex-col">
      <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.25em] text-stone">
            {draft.id ? "Modifier le projet" : "Nouveau projet"}
          </p>
          <h2 className="mt-1 truncate font-pixel text-lg uppercase">
            {draft.title || "Sans titre"}
          </h2>
        </div>
        <Button
          type="button"
          variant="ghost"
          onClick={onCancel}
          disabled={saving}
          aria-label="Fermer"
        >
          ✕
        </Button>
      </div>

      <form onSubmit={submit} className="flex-1 overflow-y-auto px-5 py-6">
        <div className="space-y-6">
          <Section title="Informations">
            <Field label="Titre">
              <TextInput
                value={draft.title}
                onChange={(event) => patch({ title: event.target.value })}
                placeholder="Ex. Site vitrine DMBTP"
                required
              />
            </Field>
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Catégorie">
                <TextInput
                  value={draft.category}
                  onChange={(event) => patch({ category: event.target.value })}
                  placeholder="Site vitrine, E-commerce…"
                />
              </Field>
              <Field label="Année">
                <TextInput
                  type="number"
                  value={draft.year ?? ""}
                  onChange={(event) =>
                    patch({ year: event.target.value ? Number(event.target.value) : null })
                  }
                  placeholder="2026"
                />
              </Field>
              <Field label="Slug (URL)" hint="Laissez vide pour le générer depuis le titre.">
                <TextInput
                  value={draft.slug}
                  onChange={(event) => patch({ slug: event.target.value })}
                  placeholder={slugify(draft.title || "mon-projet")}
                />
              </Field>
            </div>
            <Field
              label="Lien vers le site"
              hint="Optionnel — affiché comme bouton « Voir le site » sur la fiche du projet."
            >
              <TextInput
                type="url"
                value={draft.url ?? ""}
                onChange={(event) => patch({ url: event.target.value })}
                placeholder="https://exemple.com"
              />
            </Field>
          </Section>

          <Section title="Contenu">
            <Field label="Résumé" hint="Une phrase affichée sous le titre du projet.">
              <TextArea
                value={draft.summary}
                onChange={(event) => patch({ summary: event.target.value })}
                placeholder="Un site vitrine clair pour une entreprise de BTP."
                className="min-h-20"
              />
            </Field>
            <Field label="Description" hint="Laissez une ligne vide entre deux paragraphes.">
              <TextArea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Racontez le projet, le brief, ce qui a été livré…"
                className="min-h-40"
              />
            </Field>
          </Section>

          <Section title="Détails">
            <div className="space-y-2">
              {draft.details.map((detail, index) => (
                <div key={index} className="grid gap-2 md:grid-cols-[1fr_1.4fr_auto]">
                  <TextInput
                    value={detail.label}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        details: current.details.map((entry, position) =>
                          position === index ? { ...entry, label: event.target.value } : entry,
                        ),
                      }))
                    }
                    placeholder="Client"
                  />
                  <TextInput
                    value={detail.value}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        details: current.details.map((entry, position) =>
                          position === index ? { ...entry, value: event.target.value } : entry,
                        ),
                      }))
                    }
                    placeholder="Nom du client"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() =>
                      patch({
                        details: draft.details.filter((_, position) => position !== index),
                      })
                    }
                    aria-label="Supprimer ce détail"
                  >
                    ✕
                  </Button>
                </div>
              ))}
            </div>
            <Button
              type="button"
              onClick={() => patch({ details: [...draft.details, { label: "", value: "" }] })}
            >
              + Ajouter un détail
            </Button>
          </Section>

          <Section title="Image de couverture">
            <div className="grid gap-5 md:grid-cols-[220px_1fr]">
              <ImagePreview image={draft.cover} />
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    disabled={uploading !== null}
                    onClick={() => coverInput.current?.click()}
                  >
                    {uploading === "cover" ? "Envoi…" : "Choisir un fichier"}
                  </Button>
                  <input
                    ref={coverInput}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(event: ChangeEvent<HTMLInputElement>) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file) void uploadCover(file);
                    }}
                  />
                </div>
                <Field label="Ou collez une URL">
                  <TextInput
                    value={draft.cover.src}
                    onChange={(event) =>
                      patch({ cover: { ...draft.cover, src: event.target.value } })
                    }
                    onBlur={() => void detectCoverSize()}
                    placeholder="https://… ou /photo.jpg"
                  />
                </Field>
                <Field
                  label="Texte alternatif"
                  hint="Décrit l'image pour l'accessibilité et Google."
                >
                  <TextInput
                    value={draft.cover.alt}
                    onChange={(event) =>
                      patch({ cover: { ...draft.cover, alt: event.target.value } })
                    }
                    placeholder={draft.title || "Aperçu du projet"}
                  />
                </Field>
              </div>
            </div>
          </Section>

          <Section title="Galerie">
            <p className="text-[11px] leading-relaxed text-stone">
              Ajoutez des photos, des vidéos ou un lien YouTube / Vimeo (type « lecteur »).
            </p>

            {draft.gallery.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {draft.gallery.map((image, index) => (
                  <div key={index} className="space-y-2 border border-line p-3">
                    <ImagePreview image={image} />
                    <TextInput
                      value={image.src}
                      onChange={(event) =>
                        patch({
                          gallery: draft.gallery.map((entry, position) =>
                            position === index ? { ...entry, src: event.target.value } : entry,
                          ),
                        })
                      }
                      placeholder="URL de l'image ou de la vidéo"
                    />
                    <TextInput
                      value={image.alt}
                      onChange={(event) =>
                        patch({
                          gallery: draft.gallery.map((entry, position) =>
                            position === index ? { ...entry, alt: event.target.value } : entry,
                          ),
                        })
                      }
                      placeholder="Texte alternatif"
                    />
                    <div className="flex gap-2">
                      <Select
                        value={image.type ?? "image"}
                        onChange={(event) =>
                          patch({
                            gallery: draft.gallery.map((entry, position) =>
                              position === index
                                ? {
                                    ...entry,
                                    type: event.target.value as ProjectImage["type"],
                                  }
                                : entry,
                            ),
                          })
                        }
                      >
                        <option value="image">Image</option>
                        <option value="video">Vidéo</option>
                        <option value="embed">Lecteur (YouTube / Vimeo)</option>
                      </Select>
                      <Button
                        type="button"
                        variant="danger"
                        onClick={() =>
                          patch({
                            gallery: draft.gallery.filter((_, position) => position !== index),
                          })
                        }
                      >
                        Retirer
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                disabled={uploading !== null}
                onClick={() => galleryInput.current?.click()}
              >
                {uploading === "gallery" ? "Envoi…" : "Ajouter des fichiers"}
              </Button>
              <input
                ref={galleryInput}
                type="file"
                accept="image/*,video/*"
                multiple
                className="hidden"
                onChange={(event: ChangeEvent<HTMLInputElement>) => {
                  const files = event.target.files;
                  event.target.value = "";
                  if (files) void uploadGallery(files);
                }}
              />
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <TextInput
                value={galleryUrl}
                onChange={(event) => setGalleryUrl(event.target.value)}
                placeholder="https://… (image, vidéo ou lecteur)"
              />
              <Button type="button" onClick={addGalleryUrl} disabled={!galleryUrl.trim()}>
                Ajouter l'URL
              </Button>
            </div>
          </Section>

          <Section title="Publication">
            <label className="flex cursor-pointer items-start gap-3 text-sm text-paper/85">
              <input
                type="checkbox"
                checked={draft.published}
                onChange={(event) => patch({ published: event.target.checked })}
                className="mt-1 size-4 accent-[#0e0e0e]"
              />
              <span>
                Afficher ce projet sur le site
                <span className="mt-1 block text-[11px] leading-relaxed text-stone">
                  Décochez pour le garder en brouillon : il restera visible ici seulement.
                </span>
              </span>
            </label>
          </Section>
        </div>

        {formError ? (
          <p
            role="alert"
            className="mt-6 border border-red-500/50 bg-red-500/10 px-3 py-2 text-xs leading-relaxed text-red-700"
          >
            {formError}
          </p>
        ) : null}

        <div className="sticky bottom-0 -mx-5 mt-8 flex flex-wrap items-center justify-end gap-3 border-t border-line bg-ink px-5 py-4">
          <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>
            Annuler
          </Button>
          <Button type="submit" variant="primary" disabled={saving || uploading !== null}>
            {saving
              ? "Enregistrement…"
              : draft.id
                ? "Enregistrer les modifications"
                : "Créer le projet"}
          </Button>
        </div>
      </form>
    </div>
  );
}
