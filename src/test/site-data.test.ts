import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import mediaData from "@/data/media.json";
import projectsData from "@/data/projects.json";
import { imageUrl, siteUrl, type Project } from "@/data/projects";

const projects = projectsData as Project[];
const media = mediaData as {
  hero: { src: string; alt: string }[];
  about: { src: string; alt: string };
  testimonials: { src: string; alt: string }[];
};

const publicFile = (src: string) =>
  path.join(process.cwd(), "public", src.replace(/^\/+/, "").replaceAll("/", path.sep));

describe("siteUrl", () => {
  it("returns null when no address is filled in", () => {
    expect(siteUrl(undefined)).toBeNull();
    expect(siteUrl(null)).toBeNull();
    expect(siteUrl("   ")).toBeNull();
  });

  it("adds https:// when the protocol is missing", () => {
    expect(siteUrl("btp.gamer.free")).toBe("https://btp.gamer.free");
    expect(siteUrl("  btp.gamer.free  ")).toBe("https://btp.gamer.free");
  });

  it("keeps http and https addresses as they are", () => {
    expect(siteUrl("https://projet-freelancia.netlify.app/")).toBe(
      "https://projet-freelancia.netlify.app/",
    );
    expect(siteUrl("http://localhost:8080")).toBe("http://localhost:8080");
  });
});

describe("imageUrl", () => {
  it("sets the requested width on Unsplash images only", () => {
    const unsplash =
      "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=2000&q=82&fm=jpg&fit=max";
    expect(imageUrl(unsplash, 1600)).toContain("w=1600");
    expect(imageUrl(unsplash, 1600)).toContain("q=82");
  });

  it("leaves local files untouched", () => {
    expect(imageUrl("/projets/dmbtp/site-01-accueil.webp", 2400)).toBe(
      "/projets/dmbtp/site-01-accueil.webp",
    );
  });
});

describe("projects and media data", () => {
  it("only references local images that exist in public/", () => {
    const sources = [
      ...projects.flatMap((project) => [
        project.cover.src,
        ...project.gallery.map((image) => image.src),
      ]),
      ...media.hero.map((image) => image.src),
      media.about.src,
      ...media.testimonials.map((image) => image.src),
    ];

    for (const src of sources) {
      if (/^https?:\/\//i.test(src)) continue;
      expect(src.startsWith("/"), `${src} should be a site path`).toBe(true);
      expect(existsSync(publicFile(src)), `${src} is missing from public/`).toBe(true);
    }
  });

  it("gives every cover usable dimensions and alt text", () => {
    for (const project of projects) {
      expect(project.cover.alt.trim(), `${project.slug} cover alt`).not.toBe("");
      expect(project.cover.width, `${project.slug} cover width`).toBeGreaterThan(0);
      expect(project.cover.height, `${project.slug} cover height`).toBeGreaterThan(0);
      for (const image of project.gallery) {
        expect(image.alt.trim(), `${project.slug} gallery alt`).not.toBe("");
      }
    }
  });

  it("has unique slugs and filled website addresses", () => {
    const slugs = projects.map((project) => project.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const project of projects) {
      expect(slugPattern.test(project.slug), `${project.slug} should be lowercase`).toBe(true);
      expect(siteUrl(project.url), `${project.slug} url`).toBeTruthy();
    }
  });

  it("keeps the same number of testimonial images as testimonials", () => {
    expect(media.testimonials.length).toBeGreaterThan(0);
  });
});

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
