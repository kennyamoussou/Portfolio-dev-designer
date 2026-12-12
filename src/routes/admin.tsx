import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";

// Supabase auth and WebGL-free, but everything here is browser-only.
const AdminApp = lazy(() => import("@/components/admin/admin-app"));

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Administration — Gestion des projets" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="min-h-screen bg-ink" />;
  return (
    <Suspense fallback={<div className="min-h-screen bg-ink" />}>
      <AdminApp />
    </Suspense>
  );
}
