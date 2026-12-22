import { describe, expect, it } from "vitest";
import {
  cleanDraft,
  displayTitle,
  draftSignature,
  draftToRow,
  galleryCounts,
  missingFields,
  rowToDraft,
  rowToProject,
  slugify,
} from "@/lib/project-utils";

describe("slugify", () => {
  it("removes accents, spaces and punctuation", () => {
    expect(slugify("Studio Nova & Cie")).toBe("studio-nova-cie");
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

  it("keeps the optional website url, trimmed and turned into null when empty", () => {
    const project = rowToProject({ ...row, url: "  https://btp.gamer.free/  " });
    expect(project.url).toBe("https://btp.gamer.free/");

    expect(rowToProject({ ...row, url: "   " }).url).toBeUndefined();
    expect(draftToRow(rowToDraft({ ...row, url: " https://zephyr.free.je/ " })).url).toBe(
      "https://zephyr.free.je/",
    );
    expect(draftToRow({ ...rowToDraft(row), url: "  " }).url).toBeNull();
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

describe("editor helpers", () => {
  const blank = {
    slug: "",
    title: "  ",
    category: "",
    year: null,
    url: "",
    details: [],
    summary: "",
    description: [],
    cover: { src: "", alt: "" },
    gallery: [],
    published: false,
    sortOrder: 0,
  };

  it("lists the required fields still missing, in order", () => {
    expect(missingFields(blank)).toEqual(["titre", "catégorie", "image mise en avant"]);
    expect(missingFields({ ...blank, title: "Site" })).toEqual([
      "catégorie",
      "image mise en avant",
    ]);
    expect(
      missingFields({
        ...blank,
        title: "Site",
        category: "Web",
        cover: { src: "/a.webp", alt: "" },
      }),
    ).toEqual([]);
  });

  it("shows a placeholder title until the project has a name", () => {
    expect(displayTitle("   ")).toBe("Sans titre — À compléter");
    expect(displayTitle("  Studio Nova  ")).toBe("Studio Nova");
  });

  it("cleans a draft before saving: slug, alt fallbacks, paragraphs and details", () => {
    const cleaned = cleanDraft({
      ...blank,
      title: " Studio Nova & Cie ",
      category: " Design UI / UX ",
      summary: "  Refonte complète.  ",
      description: [" Premier paragraphe. ", "", "   ", "Deuxième paragraphe."],
      cover: { src: "  /cover.webp  ", alt: "  " },
      gallery: [
        { src: " /a.webp ", alt: "" },
        { src: "   ", alt: "ignoré" },
        { src: "https://youtu.be/abc", alt: " Démo ", type: "embed" },
      ],
      details: [
        { label: " Client ", value: " Studio Nova " },
        { label: "Outils", value: "   " },
      ],
    });

    expect(cleaned).toMatchObject({
      title: "Studio Nova & Cie",
      slug: "studio-nova-cie",
      category: "Design UI / UX",
      summary: "Refonte complète.",
      description: ["Premier paragraphe.", "Deuxième paragraphe."],
      cover: { src: "/cover.webp", alt: "Studio Nova & Cie" },
      gallery: [
        { src: "/a.webp", alt: "Studio Nova & Cie" },
        { src: "https://youtu.be/abc", alt: "Démo", type: "embed" },
      ],
      details: [{ label: "Client", value: "Studio Nova" }],
    });
  });

  it("keeps an existing slug when the title changes and defaults an empty category", () => {
    const cleaned = cleanDraft({ ...blank, slug: "studio-nova", title: "Nouveau titre" });
    expect(cleaned.slug).toBe("studio-nova");
    expect(cleaned.category).toBe("Projet");
  });

  it("gives the same signature to equivalent drafts and another one to edited drafts", () => {
    const base = cleanDraft({
      ...blank,
      title: "Studio Nova",
      category: "Web",
      cover: { src: "/a.webp", alt: "" },
    });
    expect(draftSignature(base)).toBe(draftSignature({ ...base }));
    expect(draftSignature(base)).not.toBe(draftSignature({ ...base, title: "Studio Nova 2" }));
  });

  it("counts photos and videos in a gallery", () => {
    expect(
      galleryCounts([
        { src: "/a.webp", alt: "" },
        { src: "/b.webp", alt: "", type: "image" },
        { src: "/c.mp4", alt: "", type: "video" },
        { src: "https://youtu.be/x", alt: "", type: "embed" },
      ]),
    ).toEqual({ photos: 2, videos: 2 });
  });
});
