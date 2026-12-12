import { describe, expect, it } from "vitest";
import { draftToRow, rowToDraft, rowToProject, slugify } from "@/lib/project-utils";

describe("slugify", () => {
  it("removes accents, spaces and punctuation", () => {
    expect(slugify("Kazama Tech & Cie")).toBe("kazama-tech-cie");
    expect(slugify("Étude de cas")).toBe("etude-de-cas");
  });

  it("falls back to a usable slug", () => {
    expect(slugify("!!!")).toBe("projet");
  });
});

describe("project rows", () => {
  const row = {
    id: "6f0e0e0e-0000-4000-8000-000000000000",
    slug: "",
    title: "Studio Nova",
    category: null,
    year: 2024,
    details: [
      { label: "Client", value: "Studio Nova" },
      { label: "", value: "ignoré" },
    ],
    summary: null,
    description: ["Premier paragraphe.", "Deuxième paragraphe."],
    cover: null,
    gallery: [{ src: "https://example.com/a.jpg", alt: "Vue" }],
    published: true,
    sort_order: 10,
  };

  it("maps a database row, generating the slug and using the gallery as fallback cover", () => {
    const project = rowToProject(row);

    expect(project.slug).toBe("studio-nova");
    expect(project.category).toBe("Projet");
    expect(project.cover.src).toBe("https://example.com/a.jpg");
    expect(project.details).toEqual([{ label: "Client", value: "Studio Nova" }]);
  });

  it("round-trips a row through the editor draft", () => {
    const payload = draftToRow(rowToDraft(row));

    expect(payload.slug).toBe("studio-nova");
    expect(payload.description).toEqual(["Premier paragraphe.", "Deuxième paragraphe."]);
    expect(payload.published).toBe(true);
    expect(payload.sort_order).toBe(10);
  });

  it("drops empty details and gallery entries on save", () => {
    const draft = rowToDraft(row);
    const payload = draftToRow({
      ...draft,
      details: [
        { label: "Client", value: "   " },
        { label: "Rôle", value: "Design" },
      ],
      gallery: [
        { src: "  ", alt: "" },
        { src: "https://example.com/b.jpg", alt: "" },
      ],
    });

    expect(payload.details).toEqual([{ label: "Rôle", value: "Design" }]);
    expect(payload.gallery).toHaveLength(1);
  });

  it("keeps optional media metadata", () => {
    const payload = draftToRow({
      ...rowToDraft(row),
      cover: {
        src: "https://example.com/cover.jpg",
        alt: "Couverture",
        width: 2000,
        height: 1333,
      },
    });

    expect(payload.cover).toEqual({
      src: "https://example.com/cover.jpg",
      alt: "Couverture",
      width: 2000,
      height: 1333,
    });
  });
});
