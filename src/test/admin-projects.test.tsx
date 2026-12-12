import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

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

import ProjectsPanel from "@/components/admin/projects-panel";

const draft = {
  id: "project-1",
  slug: "studio-nova",
  title: "Studio Nova",
  category: "Design UI / UX",
  year: 2024,
  details: [{ label: "Client", value: "Studio Nova" }],
  summary: "Refonte d'une interface.",
  description: ["Un paragraphe."],
  cover: { src: "https://example.com/cover.jpg", alt: "Couverture" },
  gallery: [],
  published: true,
  sortOrder: 10,
};

describe("ProjectsPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.list.mockResolvedValue([draft]);
    mocks.create.mockResolvedValue(undefined);
    mocks.update.mockResolvedValue(undefined);
    mocks.seed.mockResolvedValue(5);
  });

  it("lists the projects stored in Supabase", async () => {
    render(<ProjectsPanel />);

    expect(await screen.findByText("Studio Nova")).toBeInTheDocument();
    expect(screen.getByText(/1 projet dans la base/)).toBeInTheDocument();
    expect(screen.getByText(/En ligne/)).toBeInTheDocument();
  });

  it("creates a project from the form", async () => {
    render(<ProjectsPanel />);
    await screen.findByText("Studio Nova");

    fireEvent.click(screen.getByRole("button", { name: /\+ Nouveau projet/i }));

    fireEvent.change(screen.getByPlaceholderText("Ex. Site vitrine DMBTP"), {
      target: { value: "Nouveau site" },
    });
    fireEvent.change(screen.getByPlaceholderText("https://… ou /photo.jpg"), {
      target: { value: "https://example.com/new.jpg" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Créer le projet/i }));

    await waitFor(() => expect(mocks.create).toHaveBeenCalledTimes(1));
    const saved = mocks.create.mock.calls[0][0];
    expect(saved.title).toBe("Nouveau site");
    expect(saved.slug).toBe("nouveau-site");
    expect(saved.cover.src).toBe("https://example.com/new.jpg");
    expect(saved.published).toBe(true);
  });

  it("offers to import the demo projects when the table is empty", async () => {
    mocks.list.mockResolvedValue([]);

    render(<ProjectsPanel />);

    const importButton = await screen.findByRole("button", {
      name: /Importer les projets d'exemple/i,
    });
    fireEvent.click(importButton);

    await waitFor(() => expect(mocks.seed).toHaveBeenCalledTimes(1));
  });
});
