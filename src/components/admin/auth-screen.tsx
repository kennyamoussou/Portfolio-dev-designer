import { useState, type FormEvent } from "react";
import { Button, Field, Spinner, TextInput } from "@/components/admin/ui";
import { errorMessage } from "@/lib/project-utils";
import { signIn } from "@/lib/projects-repository";

export default function AuthScreen({ onSignedIn }: { onSignedIn: () => Promise<void> }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await signIn(email, password);
      await onSignedIn();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-5 py-16 md:py-24">
      <p className="text-[11px] uppercase tracking-[0.25em] text-label">[Administration]</p>
      <h1 className="mt-4 font-pixel text-3xl uppercase leading-tight md:text-4xl">
        Ajouter mes projets
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-stone">
        Connectez-vous avec le compte créé dans Supabase pour gérer les réalisations du site.
      </p>

      <form onSubmit={submit} className="mt-8 space-y-5">
        <Field label="Email">
          <TextInput
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="vous@exemple.com"
          />
        </Field>
        <Field label="Mot de passe">
          <TextInput
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
          />
        </Field>

        {error ? (
          <p
            role="alert"
            className="border border-red-500/50 bg-red-500/10 px-3 py-2 text-xs leading-relaxed text-red-700"
          >
            {error}
          </p>
        ) : null}

        <div className="flex items-center justify-between gap-4 pt-1">
          <Button type="submit" variant="primary" disabled={busy}>
            {busy ? <Spinner label="Connexion…" /> : "Se connecter"}
          </Button>
          <a
            href="/"
            className="text-[11px] uppercase tracking-[0.18em] text-stone underline-offset-4 hover:text-paper hover:underline"
          >
            Retour au site
          </a>
        </div>
      </form>
    </div>
  );
}
