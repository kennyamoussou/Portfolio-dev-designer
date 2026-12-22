# Electric Pixel Portfolio

Créer mon portfolio avec le skill en pièce jointe

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/3c1a4045-00b4-4865-9d0b-946fac55784d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Ajouter des projets sans code

Le site possède un panneau d'administration sur **`/admin`** : ajout, modification, publication,
réordonnancement et suppression des projets, photos comprises. Les contenus sont stockés dans une
base Supabase gratuite.

La configuration (une seule fois) est décrite dans
[`docs/CONTENU-SANS-CODE.md`](docs/CONTENU-SANS-CODE.md). Le fichier
[`supabase/setup.sql`](supabase/setup.sql) crée les tables, les règles de sécurité et les droits
d'accès ; il est sans risque à relancer.

## Modifier les images des projets (code)

Les images de la section « Travaux » sont rangées dans `public/projets/<projet>/` et
référencées dans `src/data/projects.json`. La marche à suivre est décrite dans
[`docs/IMAGES-PROJETS.md`](docs/IMAGES-PROJETS.md).
