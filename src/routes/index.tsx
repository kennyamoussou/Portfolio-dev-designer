import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";
import { loadProjects } from "@/data/projects";
import { THEME } from "@/data/site";
import { logoSvg } from "@/lib/logo";

// The portfolio uses WebGL and browser APIs, so it renders on the client only.
const PortfolioApp = lazy(() => import("@/components/portfolio-app"));

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dev-designer — Webmaster, designer & développeur front-end" },
      {
        name: "description",
        content:
          "Portfolio de Dev-designer : création de sites WordPress, webdesign et développement front-end sur mesure.",
      },
      { property: "og:title", content: "Dev-designer — Webmaster & designer" },
      {
        property: "og:description",
        content: "Sites WordPress, webdesign et développement front-end sur mesure.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function applyTheme() {
  const icon =
    document.querySelector<HTMLLinkElement>('link[rel="icon"]') ??
    document.head.appendChild(document.createElement("link"));
  icon.rel = "icon";
  icon.type = "image/svg+xml";
  icon.href =
    "data:image/svg+xml," +
    encodeURIComponent(logoSvg("#f2f2f2", "#0e0e0e", THEME.accent ?? "#0e0e0e"));
  if (!THEME.accent) return;
  const root = document.documentElement.style;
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
