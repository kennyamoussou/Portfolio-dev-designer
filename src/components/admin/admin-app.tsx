import { useCallback, useEffect, useState } from "react";
import { Toaster } from "sonner";
import AuthScreen from "@/components/admin/auth-screen";
import ProjectsWorkspace from "@/components/admin/projects-workspace";
import SetupNotice, { LoadingScreen } from "@/components/admin/setup-notice";
import { Button } from "@/components/admin/ui";
import { currentEmail, currentUserIsAdmin, signOut } from "@/lib/projects-repository";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

type Phase =
  | { kind: "loading" }
  | { kind: "signedOut" }
  | { kind: "signedIn"; email: string }
  | { kind: "forbidden"; email: string };

export default function AdminApp() {
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });

  const evaluate = useCallback(async () => {
    try {
      const email = await currentEmail();
      if (!email) {
        setPhase({ kind: "signedOut" });
        return;
      }
      const admin = await currentUserIsAdmin();
      setPhase(admin ? { kind: "signedIn", email } : { kind: "forbidden", email });
    } catch {
      setPhase({ kind: "signedOut" });
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    void evaluate();
    const supabase = getSupabase();
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange(() => {
      // Defer: Supabase holds a lock while dispatching this event.
      window.setTimeout(() => void evaluate(), 0);
    });
    return () => data.subscription.unsubscribe();
  }, [evaluate]);

  const logout = useCallback(async () => {
    await signOut().catch(() => undefined);
    setPhase({ kind: "signedOut" });
  }, []);

  if (!isSupabaseConfigured) return <SetupNotice />;
  if (phase.kind === "loading") return <LoadingScreen />;

  return (
    <div className="min-h-screen bg-ink text-paper">
      {phase.kind === "signedOut" ? (
        <AuthScreen onSignedIn={evaluate} />
      ) : (
        <>
          <header className="border-b border-line">
            <div className="mx-auto flex max-w-5xl flex-wrap items-end justify-between gap-4 px-5 py-5">
              <div>
                <a
                  href="/"
                  className="text-[11px] uppercase tracking-[0.25em] text-stone underline-offset-4 hover:text-paper hover:underline"
                >
                  ← Retour au site
                </a>
                <h1 className="mt-2 font-pixel text-xl uppercase leading-none md:text-2xl">
                  {phase.kind === "signedIn" ? "Gestion des projets" : "Accès refusé"}
                </h1>
              </div>
              <div className="flex items-center gap-4">
                <span className="max-w-[220px] truncate text-[11px] text-stone">{phase.email}</span>
                <Button onClick={logout}>Déconnexion</Button>
              </div>
            </div>
          </header>

          {phase.kind === "signedIn" ? (
            <main className="mx-auto w-full max-w-6xl px-5 py-8 md:py-10">
              <ProjectsWorkspace />
            </main>
          ) : (
            <main className="mx-auto w-full max-w-lg px-5 py-24 text-center">
              <p className="text-sm leading-relaxed text-paper/75">
                Le compte <span className="text-paper">{phase.email}</span> est connecté, mais son
                email n'est pas autorisé à modifier le site.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-stone">
                Ajoutez-le dans la table <code className="text-paper">public.admins</code> depuis le
                SQL Editor de Supabase, puis rechargez la page.
              </p>
              <Button className="mt-8" onClick={logout}>
                Se déconnecter
              </Button>
            </main>
          )}
        </>
      )}
      <Toaster theme="light" position="bottom-right" richColors closeButton />
    </div>
  );
}
