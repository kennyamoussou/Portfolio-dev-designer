-- ============================================================================
--  Portfolio — espace d'administration des projets
--
--  À exécuter une seule fois dans Supabase :
--  Dashboard → SQL Editor → New query → collez ce fichier → Run.
--
--  Ce script est idempotent : vous pouvez le relancer sans risque.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Administrateurs autorisés
-- ----------------------------------------------------------------------------
-- Seuls les emails présents dans cette table peuvent modifier le site.
-- Aucune règle d'écriture n'est créée : ajoutez les emails depuis le SQL Editor
-- (voir l'étape 5 de docs/CONTENU-SANS-CODE.md).

create table if not exists public.admins (
  email text primary key,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

drop policy if exists "admins can read their own row" on public.admins;
create policy "admins can read their own row"
  on public.admins for select to authenticated
  using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2. Projets
-- ----------------------------------------------------------------------------

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text not null default 'Projet',
  year integer,
  url text,
  details jsonb not null default '[]'::jsonb,
  summary text not null default '',
  description jsonb not null default '[]'::jsonb,
  cover jsonb,
  gallery jsonb not null default '[]'::jsonb,
  published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Ajoute la colonne « lien vers le site » aux tables déjà créées.
alter table public.projects add column if not exists url text;

create index if not exists projects_published_sort_idx
  on public.projects (published, sort_order);

alter table public.projects enable row level security;

-- Tout le monde peut lire les projets publiés.
drop policy if exists "published projects are public" on public.projects;
create policy "published projects are public"
  on public.projects for select
  using (published);

-- Les administrateurs voient aussi les brouillons.
drop policy if exists "admins can read every project" on public.projects;
create policy "admins can read every project"
  on public.projects for select to authenticated
  using (public.is_admin());

drop policy if exists "admins can insert projects" on public.projects;
create policy "admins can insert projects"
  on public.projects for insert to authenticated
  with check (public.is_admin());

drop policy if exists "admins can update projects" on public.projects;
create policy "admins can update projects"
  on public.projects for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admins can delete projects" on public.projects;
create policy "admins can delete projects"
  on public.projects for delete to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- 2b. Droits de base pour l'API
-- ----------------------------------------------------------------------------
-- Supabase les accorde normalement par défaut ; on les répète ici pour que le
-- script répare aussi les projets créés sans ces droits. Les règles RLS
-- ci-dessus restent seules responsables du filtrage des lignes.

grant usage on schema public to anon, authenticated;
grant select on table public.projects to anon;
grant select, insert, update, delete on table public.projects to authenticated;
grant select on table public.admins to authenticated;

-- Met à jour updated_at à chaque sauvegarde.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists projects_touch_updated_at on public.projects;
create trigger projects_touch_updated_at
  before update on public.projects
  for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Photos et vidéos (Supabase Storage)
-- ----------------------------------------------------------------------------
-- Bucket public en lecture : les images servies sur le site n'ont pas besoin
-- d'être signées. Seuls les administrateurs peuvent envoyer ou supprimer.

insert into storage.buckets (id, name, public)
values ('projects', 'projects', true)
on conflict (id) do update set public = true;

drop policy if exists "project images are public" on storage.objects;
create policy "project images are public"
  on storage.objects for select
  using (bucket_id = 'projects');

drop policy if exists "admins upload project images" on storage.objects;
create policy "admins upload project images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'projects' and public.is_admin());

drop policy if exists "admins update project images" on storage.objects;
create policy "admins update project images"
  on storage.objects for update to authenticated
  using (bucket_id = 'projects' and public.is_admin())
  with check (bucket_id = 'projects' and public.is_admin());

drop policy if exists "admins delete project images" on storage.objects;
create policy "admins delete project images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'projects' and public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. (Optionnel) Durcir l'inscription
-- ----------------------------------------------------------------------------
-- Dans Dashboard → Authentication → Sign In / Providers, désactivez
-- « Allow new users to sign up » : seul votre compte doit pouvoir se connecter.

-- ----------------------------------------------------------------------------
-- 5. Autorisez VOTRE email (à personnaliser puis relancer cette requête)
-- ----------------------------------------------------------------------------
-- insert into public.admins (email) values ('vous@exemple.com');
