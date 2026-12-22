import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";
import { loadProjects } from "@/data/projects";
import { THEME } from "@/data/site";
import { absoluteUrl, SITE_URL } from "@/lib/site-meta";

// The portfolio uses WebGL and browser APIs, so it renders on the client only.
const PortfolioApp = lazy(() => import("@/components/portfolio-app"));

const TITLE = "Dev-designer — Webmaster, designer & développeur front-end";
const DESCRIPTION =
  "Portfolio de Dev-designer : création de sites WordPress, webdesign et développement front-end sur mesure.";
const OG_IMAGE = absoluteUrl("/og-image.jpg");

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Dev-designer — Webmaster & designer" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "fr_FR" },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Aperçu du portfolio Dev-designer" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Dev-designer — Webmaster & designer" },
      { name: "twitter:description", content: DESCRIPTION },
      { name: "twitter:image", content: OG_IMAGE },
    ],
    links: SITE_URL ? [{ rel: "canonical", href: `${SITE_URL}/` }] : [],
  }),
  component: Index,
});

function applyTheme() {
  const root = document.documentElement.style;
  if (!THEME.accent) return;
  root.setProperty("--color-accent", THEME.accent);
  root.setProperty("--color-accent-ink", THEME.accentInk);
  root.setProperty("--color-label", THEME.accent);
}

function Index() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    applyTheme();
    let cancelled = false;
    // Never block the page for long: if Supabase is slow or down, the built-in
    // projects are displayed instead.
    const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, 4000));
    Promise.race([loadProjects(), timeout]).finally(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  if (!ready) return <div className="min-h-screen bg-ink" />;
  return (
    <Suspense fallback={<div className="min-h-screen bg-ink" />}>
      <PortfolioApp />
    </Suspense>
  );
}
