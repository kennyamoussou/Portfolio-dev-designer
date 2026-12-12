<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

- Portfolio follows the uploaded "Portfolio Pixel" template: content lives only in src/data (site.ts, media.json, projects.json); template components are copied verbatim, so avoid rewriting them. The page renders client-only because it uses WebGL.
- Projects can also be managed without code from /admin (Supabase). Setup and usage live in docs/CONTENU-SANS-CODE.md; the database schema is supabase/setup.sql. Never expose the Supabase service_role key in the client.
