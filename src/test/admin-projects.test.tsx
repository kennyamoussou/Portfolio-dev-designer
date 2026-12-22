import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LOCAL_DRAFTS_KEY, newLocalDraft } from "@/lib/local-drafts";

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  publish: vi.fn(),
  order: vi.fn(),
  seed: vi.fn(),
  upload: vi.fn(),
}));

vi.mock("@/lib/projects-repository", () => ({
  listProjectsForAdmin: mocks.list,
  createProject: mocks.create,
  updateProject: mocks.update,
  deleteProject: mocks.remove,
  setProjectPublished: mocks.publish,
  saveProjectOrder: mocks.order,
  seedDemoProjects: mocks.seed,
  uploadProjectImage: mocks.upload,
  PROJECT_IMAGES_BUCKET: "projects",
}));

import ProjectsWorkspace from "@/components/admin/projects-workspace";

const draft = {
  id: "project-1",
  slug: "studio-nova",
  title: "Studio Nova",
  category: "Design UI / UX",
  year: 2024,
  url: "https://studio-nova.example",
  details: [{ label: "Client", value: "Studio Nova" }],
  summary: "Refonte d'une interface.",
  description: ["Un paragraphe."],
  cover: { src: "https://example.com/cover.jpg", alt: "Couverture", width: 1600, height: 900 },
  gallery: [],
  published: true,
  sortOrder: 10,
};

const confirmMock = vi.fn((_message?: string) => true);

function storedDrafts() {
  const raw = window.localStorage.getItem(LOCAL_DRAFTS_KEY);
  return raw ? (JSON.parse(raw) as { title: string }[]) : [];
}

describe("ProjectsWorkspace", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    window.confirm = confirmMock;
    confirmMock.mockReturnValue(true);
    mocks.list.mockResolvedValue([draft]);
    mocks.create.mockResolvedValue("new-project-id");
    mocks.update.mockResolvedValue(undefined);
    mocks.remove.mockResolvedValue(undefined);
    mocks.publish.mockResolvedValue(undefined);
    mocks.order.mockResolvedValue(undefined);
    mocks.seed.mockResolvedValue(3);
  });

  it("lists the projects, opens the first one and shows the counters", async () => {
    render(<ProjectsWorkspace />);

    expect(await screen.findByText("Studio Nova")).toBeInTheDocument();
    expect(screen.getByText(/01 projet · 01 en ligne/)).toBeInTheDocument();
    expect(screen.getByText("En ligne")).toBeInTheDocument();
    expect(screen.getByLabelText("Titre du projet *")).toHaveValue("Studio Nova");
    expect(screen.getByRole("button", { name: "Publier sur le site" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Retirer du site" })).toBeInTheDocument();
  });

  it("switches to the project selected in the list", async () => {
    mocks.list.mockResolvedValue([
      draft,
      { ...draft, id: "project-2", slug: "zephyr", title: "Zéphyr", sortOrder: 20 },
    ]);
    render(<ProjectsWorkspace />);

    await screen.findByText("Studio Nova");
    fireEvent.click(screen.getByRole("button", { name: /Zéphyr/ }));

    expect(screen.getByLabelText("Titre du projet *")).toHaveValue("Zéphyr");
  });

  it("creates a project from a new draft, checks missing fields live and publishes it", async () => {
    render(<ProjectsWorkspace />);
    await screen.findByText("Studio Nova");

    fireEvent.click(screen.getByRole("button", { name: /\+ Nouveau projet/i }));

    expect(screen.getByText("Sans titre — À compléter")).toBeInTheDocument();
    expect(
      screen.getByText("Il manque : titre, catégorie, image mise en avant"),
    ).toBeInTheDocument();
    expect(screen.getByText(/02 projets · 01 en ligne/)).toBeInTheDocument();
    expect(screen.getByText("1 à publier")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Titre du projet *"), {
      target: { value: "Nouveau site" },
    });
    expect(screen.getByText("Il manque : catégorie, image mise en avant")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Catégorie *"), {
      target: { value: "  Site vitrine  " },
    });
    fireEvent.change(screen.getByLabelText("Ou URL de l'image"), {
      target: { value: "https://example.com/new.jpg" },
    });
    expect(screen.queryByText(/Il manque/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Publier sur le site" }));

    await waitFor(() => expect(mocks.create).toHaveBeenCalledTimes(1));
    const saved = mocks.create.mock.calls[0][0];
    expect(saved.title).toBe("Nouveau site");
    expect(saved.slug).toBe("nouveau-site");
    expect(saved.category).toBe("Site vitrine");
    expect(saved.cover.src).toBe("https://example.com/new.jpg");
    expect(saved.cover.alt).toBe("Nouveau site");
    expect(saved.published).toBe(true);
    expect(saved.sortOrder).toBe(20);
    expect(saved.id).toBeUndefined();
    expect(storedDrafts()).toEqual([]);
  });

  it("does not publish a project while required fields are missing", async () => {
    render(<ProjectsWorkspace />);
    await screen.findByText("Studio Nova");

    fireEvent.click(screen.getByRole("button", { name: /\+ Nouveau projet/i }));
    fireEvent.click(screen.getByRole("button", { name: "Publier sur le site" }));
    await Promise.resolve();

    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("auto-saves edits in the browser, then publishes the updated project", async () => {
    render(<ProjectsWorkspace />);
    await screen.findByText("Studio Nova");

    fireEvent.change(screen.getByLabelText("Titre du projet *"), {
      target: { value: "Studio Nova 2" },
    });

    expect(storedDrafts()[0].title).toBe("Studio Nova 2");
    expect(screen.getByText("En ligne · modifications à publier")).toBeInTheDocument();
    expect(screen.getByText("1 à publier")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Enregistré"));

    const publish = screen.getByRole("button", { name: "Publier sur le site" });
    expect(publish).toBeEnabled();
    fireEvent.click(publish);

    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(1));
    const [id, saved] = mocks.update.mock.calls[0];
    expect(id).toBe("project-1");
    expect(saved.title).toBe("Studio Nova 2");
    expect(saved.slug).toBe("studio-nova");
    expect(saved.published).toBe(true);
    expect(storedDrafts()).toEqual([]);
  });

  it("adds a video link as an embed and saves it with the project", async () => {
    render(<ProjectsWorkspace />);
    await screen.findByText("Studio Nova");

    fireEvent.change(screen.getByLabelText("Lien vidéo ou lecteur"), {
      target: { value: "https://youtu.be/dQw4w9WgXcQ" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Ajouter le lien" }));

    expect(screen.getByText("00 photo · 01 vidéo")).toBeInTheDocument();
    expect(screen.getByText(/Lecteur intégré/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Publier sur le site" }));
    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(1));
    expect(mocks.update.mock.calls[0][1].gallery).toEqual([
      { src: "https://www.youtube.com/embed/dQw4w9WgXcQ", alt: "Studio Nova", type: "embed" },
    ]);
  });

  it("saves a new project as an unpublished draft", async () => {
    render(<ProjectsWorkspace />);
    await screen.findByText("Studio Nova");

    fireEvent.click(screen.getByRole("button", { name: /\+ Nouveau projet/i }));
    fireEvent.change(screen.getByLabelText("Titre du projet *"), {
      target: { value: "Brouillon A" },
    });
    fireEvent.change(screen.getByLabelText("Catégorie *"), { target: { value: "Web" } });
    fireEvent.change(screen.getByLabelText("Ou URL de l'image"), {
      target: { value: "https://example.com/a.webp" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Enregistrer le brouillon" }));

    await waitFor(() => expect(mocks.create).toHaveBeenCalledTimes(1));
    const saved = mocks.create.mock.calls[0][0];
    expect(saved.title).toBe("Brouillon A");
    expect(saved.published).toBe(false);
    expect(storedDrafts()).toEqual([]);
  });

  it("publishes a stored draft that was waiting to go online", async () => {
    mocks.list.mockResolvedValue([{ ...draft, published: false }]);
    render(<ProjectsWorkspace />);

    await screen.findByText("Studio Nova");
    expect(screen.getByText("1 à publier")).toBeInTheDocument();
    expect(screen.getByText("Brouillon")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retirer du site" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Publier sur le site" }));

    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(1));
    expect(mocks.update.mock.calls[0][0]).toBe("project-1");
    expect(mocks.update.mock.calls[0][1].published).toBe(true);
  });

  it("takes an online project offline without deleting it", async () => {
    render(<ProjectsWorkspace />);
    await screen.findByText("Studio Nova");

    fireEvent.click(screen.getByRole("button", { name: "Retirer du site" }));

    await waitFor(() => expect(mocks.publish).toHaveBeenCalledWith("project-1", false));
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it("asks for confirmation before deleting and mentions the softer option", async () => {
    window.localStorage.setItem(
      LOCAL_DRAFTS_KEY,
      JSON.stringify([{ ...draft, title: "Studio Nova modifié" }]),
    );
    render(<ProjectsWorkspace />);
    await screen.findByText("Studio Nova modifié");

    fireEvent.click(screen.getByRole("button", { name: "Supprimer le projet" }));

    await waitFor(() => expect(mocks.remove).toHaveBeenCalledWith("project-1"));
    expect(confirmMock).toHaveBeenCalledTimes(1);
    expect(String(confirmMock.mock.calls[0][0])).toContain("Retirer du site");
    expect(storedDrafts()).toEqual([]);
  });

  it("offers to import the demo projects when the database is empty", async () => {
    mocks.list.mockResolvedValue([]);
    render(<ProjectsWorkspace />);

    expect(await screen.findByText("Votre base est encore vide.")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Importer les projets d'exemple" })[0]);

    await waitFor(() => expect(mocks.seed).toHaveBeenCalledTimes(1));
  });

  it("keeps the example import available once projects exist, without overwriting them", async () => {
    render(<ProjectsWorkspace />);
    await screen.findByText("Studio Nova");

    const buttons = screen.getAllByRole("button", { name: "Importer les projets d'exemple" });
    expect(buttons).toHaveLength(1);
    fireEvent.click(buttons[0]);

    await waitFor(() => expect(mocks.seed).toHaveBeenCalledTimes(1));
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("restores the drafts kept in the browser after a reload", async () => {
    const local = { ...newLocalDraft(), title: "Brouillon local" };
    window.localStorage.setItem(LOCAL_DRAFTS_KEY, JSON.stringify([local]));

    render(<ProjectsWorkspace />);

    expect(await screen.findByText("Brouillon local")).toBeInTheDocument();
    expect(screen.getByLabelText("Titre du projet *")).toHaveValue("Brouillon local");
    expect(screen.getByText(/02 projets · 01 en ligne/)).toBeInTheDocument();
    expect(screen.getByText("1 à publier")).toBeInTheDocument();
    expect(screen.getByText("À publier · brouillon local")).toBeInTheDocument();
  });
});
