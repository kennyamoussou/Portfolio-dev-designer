import { describe, expect, it } from "vitest";
import {
  coerceLocalDraft,
  mergeEntries,
  newLocalDraft,
  nextSortOrder,
  storageKey,
} from "@/lib/local-drafts";
import { cleanDraft, type ProjectDraft } from "@/lib/project-utils";

function draft(id: string, overrides: Partial<ProjectDraft> = {}): ProjectDraft {
  return {
    id,
    slug: `projet-${id}`,
    title: `Projet ${id}`,
    category: "Web",
    year: 2025,
    url: "",
    details: [],
    summary: "",
    description: [],
    cover: { src: "/projets/x/cover.webp", alt: "Couverture", width: 1600, height: 900 },
    gallery: [],
    published: true,
    sortOrder: 10,
    ...overrides,
  };
}

describe("local drafts", () => {
  it("creates blank browser-only drafts with distinct keys", () => {
    const first = newLocalDraft();
    const second = newLocalDraft();

    expect(first.title).toBe("");
    expect(first.published).toBe(false);
    expect(first.cover.src).toBe("");
    expect(first.localKey).toBeTruthy();
    expect(first.localKey).not.toBe(second.localKey);
    expect(storageKey(first)).toBe(first.localKey);
  });

  it("rejects unusable stored values and fills missing fields", () => {
    expect(coerceLocalDraft(null)).toBeNull();
    expect(coerceLocalDraft({ title: "Sans clé" })).toBeNull();

    const restored = coerceLocalDraft({
      localKey: "local-1",
      title: "Brouillon",
      gallery: [{ src: "/a.webp", alt: "", type: "embed" }, { nope: true }],
    });
    expect(restored).not.toBeNull();
    expect(restored?.localKey).toBe("local-1");
    expect(restored?.category).toBe("");
    expect(restored?.cover).toEqual({ src: "", alt: "", width: 1600, height: 1200 });
    expect(restored?.gallery).toEqual([{ src: "/a.webp", alt: "", type: "embed" }]);
  });

  it("appends new projects after the existing ones", () => {
    expect(nextSortOrder([])).toBe(10);
    expect(nextSortOrder([draft("a", { sortOrder: 10 }), draft("b", { sortOrder: 30 })])).toBe(40);
  });
});

describe("mergeEntries", () => {
  it("sorts database rows and flags unpublished drafts as to-publish", () => {
    const entries = mergeEntries(
      [
        draft("b", { sortOrder: 20 }),
        draft("a", { sortOrder: 10, published: false }),
      ],
      [],
    );

    expect(entries.map((entry) => entry.key)).toEqual(["a", "b"]);
    expect(entries[0]).toMatchObject({ dirty: false, online: false, toPublish: true });
    expect(entries[1]).toMatchObject({ dirty: false, online: true, toPublish: false });
  });

  it("overlays local edits on a published project and marks them as to-publish", () => {
    const remote = draft("a");
    const local = cleanDraft({ ...remote, title: "Titre modifié" });
    const [entry] = mergeEntries([remote], [local]);

    expect(entry.draft.title).toBe("Titre modifié");
    expect(entry.remote?.title).toBe("Projet a");
    expect(entry).toMatchObject({ dirty: true, online: true, toPublish: true });
  });

  it("does not mark an identical local copy as dirty", () => {
    const remote = draft("a");
    const [entry] = mergeEntries([remote], [{ ...remote }]);

    expect(entry.dirty).toBe(false);
    expect(entry.toPublish).toBe(false);
  });

  it("puts browser-only drafts first and turns a stale id into a local key", () => {
    const local = newLocalDraft();
    local.title = "Sans titre";
    const orphan = draft("supprime-ailleurs", { sortOrder: 5 });
    const entries = mergeEntries([draft("a")], [orphan, local]);

    expect(entries.map((entry) => entry.draft.title)).toEqual(["Projet supprime-ailleurs", "Sans titre", "Projet a"]);
    expect(entries[0].remote).toBeUndefined();
    expect(entries[0].key).toBe("supprime-ailleurs");
    expect(entries[0].draft.id).toBeUndefined();
    expect(entries[0]).toMatchObject({ dirty: true, online: false, toPublish: true });
    expect(entries[1].key).toBe(local.localKey);
  });
});
