import { describe, expect, it } from "vitest";
import { toUserError } from "@/lib/projects-repository";

describe("toUserError", () => {
  it("asks to re-run setup.sql when SQL grants are missing", () => {
    const message = toUserError({
      code: "42501",
      message: "permission denied for table projects",
    }).message;

    expect(message).toContain("supabase/setup.sql");
    expect(message).toContain("droits SQL");
    expect(message).not.toContain("public.admins");
  });

  it("points to the admins table when row-level security refuses the action", () => {
    const message = toUserError({
      code: "42501",
      message: 'new row violates row-level security policy for table "projects"',
    }).message;

    expect(message).toContain("public.admins");
    expect(message).not.toContain("droits SQL");
  });

  it("explains a duplicate slug", () => {
    expect(toUserError({ code: "23505", message: "duplicate key value" }).message).toContain(
      "adresse (slug)",
    );
  });

  it("explains network failures and keeps other messages", () => {
    expect(toUserError({ name: "TypeError", message: "Failed to fetch" }).message).toContain(
      "Impossible de joindre Supabase",
    );
    expect(toUserError({ code: "XX000", message: "Erreur inattendue" }).message).toBe(
      "Erreur inattendue",
    );
  });
});
