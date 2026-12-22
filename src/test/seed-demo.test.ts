import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  upsert: vi.fn(),
  select: vi.fn(),
}));

vi.mock("@/lib/supabase", () => ({
  getSupabase: () => ({
    from: () => ({ upsert: mocks.upsert }),
  }),
}));

import { seedDemoProjects } from "@/lib/projects-repository";

describe("seedDemoProjects", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.upsert.mockReturnValue({ select: mocks.select });
    mocks.select.mockResolvedValue({ data: [{ id: "new-1" }, { id: "new-2" }], error: null });
  });

  it("adds only the missing examples and never overwrites an existing slug", async () => {
    const inserted = await seedDemoProjects();

    expect(inserted).toBe(2);
    expect(mocks.upsert).toHaveBeenCalledTimes(1);
    const [rows, options] = mocks.upsert.mock.calls[0];
    expect(options).toEqual({ onConflict: "slug", ignoreDuplicates: true });
    expect(mocks.select).toHaveBeenCalledWith("id");
    expect(rows).toHaveLength(3);
    expect(rows.map((row: { slug: string }) => row.slug)).toEqual([
      "dmbtp",
      "zephyr",
      "freelancia",
    ]);
    expect(rows.every((row: { published: boolean }) => row.published)).toBe(true);
  });

  it("reports zero when every example is already in the database", async () => {
    mocks.select.mockResolvedValue({ data: [], error: null });

    await expect(seedDemoProjects()).resolves.toBe(0);
  });

  it("turns a Supabase refusal into a readable error", async () => {
    mocks.select.mockResolvedValue({
      data: null,
      error: { code: "42501", message: "permission denied for table projects" },
    });

    await expect(seedDemoProjects()).rejects.toThrow(/supabase\/setup\.sql/);
  });
});
