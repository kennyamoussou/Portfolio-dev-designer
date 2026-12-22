import { Spinner } from "@/components/admin/ui";

/**
 * Shown when the two Supabase environment variables are missing. The full
 * walkthrough lives in docs/CONTENU-SANS-CODE.md.
 */
export default function SetupNotice() {
  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-16">
      <p className="text-[11px] uppercase tracking-[0.25em] text-label">[Administration]</p>
      <h1 className="mt-4 font-pixel text-3xl uppercase leading-tight md:text-5xl">
        Un dernier réglage
      </h1>
      <p className="mt-6 text-sm leading-relaxed text-paper/75">
        Le panneau a besoin d'une base Supabase pour enregistrer vos projets. Elle est gratuite et
        se met en place en quelques minutes.
      </p>

      <ol className="mt-8 space-y-5 text-sm leading-relaxed text-paper/80">
        <li>
          <span className="mr-2 text-stone">01</span> Créez un projet sur{" "}
          <a
            href="https://supabase.com/dashboard"
            target="_blank"
            rel="noreferrer"
            className="underline decoration-line underline-offset-4 hover:decoration-paper"
          >
            supabase.com/dashboard
          </a>
          .
        </li>
        <li>
          <span className="mr-2 text-stone">02</span> Ouvrez <em>SQL Editor</em>, collez le contenu
          du fichier <code className="text-paper">supabase/setup.sql</code> du dépôt, puis cliquez
          sur <em>Run</em>.
        </li>
        <li>
          <span className="mr-2 text-stone">03</span> Dans <em>Authentication → Users</em>, ajoutez
          votre email et un mot de passe (cochez <em>Auto Confirm User</em>).
        </li>
        <li>
          <span className="mr-2 text-stone">04</span> Dans le SQL Editor, autorisez cet email :
          <code className="mt-2 block overflow-x-auto whitespace-pre border border-line bg-black/5 p-3 text-xs text-paper/90">
            insert into public.admins (email) values ('vous@exemple.com');
          </code>
        </li>
        <li>
          <span className="mr-2 text-stone">05</span> Dans <em>Settings → API</em>, copiez l'URL du
          projet et la clé <em>anon public</em>, puis ajoutez-les au fichier{" "}
          <code className="text-paper">.env.local</code> (et dans les variables d'environnement de
          votre hébergeur pour le site en ligne) :
          <code className="mt-2 block overflow-x-auto whitespace-pre border border-line bg-black/5 p-3 text-xs text-paper/90">
            {`VITE_SUPABASE_URL=https://xxxx.supabase.co\nVITE_SUPABASE_ANON_KEY=eyJ...`}
          </code>
        </li>
        <li>
          <span className="mr-2 text-stone">06</span> Relancez le serveur (<code>npm run dev</code>
          ), puis rechargez cette page.
        </li>
      </ol>

      <p className="mt-8 border-t border-line pt-5 text-[11px] uppercase tracking-[0.2em] text-stone">
        État actuel : variables Supabase absentes
      </p>
    </div>
  );
}

/** A centred loading state used while the session is being checked. */
export function LoadingScreen() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Spinner label="Vérification de la session…" />
    </div>
  );
}
