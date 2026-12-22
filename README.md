# Electric Pixel Portfolio

Portfolio de **Dev-designer** (Kenny Amoussou) : webmaster, designer et développeur front-end.
Sites WordPress, webdesign et intégration front-end sur mesure.

Réalisé avec TanStack Start, React, Vite, Tailwind CSS et Three.js.

## Développement

```sh
npm install
npm run dev       # serveur local (http://localhost:8080)
npm run build     # build de production
npm run preview   # prévisualiser le build
npm test          # tests Vitest
npm run lint      # ESLint
npm run format    # formater le code avec Prettier
```

Copier `.env.example` vers `.env.local` puis renseigner les variables utiles :

| Variable                | Rôle                                                                 |
| ----------------------- | -------------------------------------------------------------------- |
| `VITE_SUPABASE_URL`     | URL du projet Supabase (active `/admin`)                             |
| `VITE_SUPABASE_ANON_KEY`| Clé publique « anon » ou « publishable » de Supabase                 |
| `VITE_SITE_URL`         | Adresse publique du site, pour `og:url`, `og:image` et `canonical`   |
| `VITE_FORM_ENDPOINT`    | URL d'un service de formulaire (Formspree…) ; vide = envoi par e-mail |

Sans Supabase, le site affiche les projets de `src/data/projects.json` et `/admin` reste inactif.

## Ajouter des projets sans code

Le panneau d'administration sur **`/admin`** (liste des projets à gauche, éditeur à droite) permet
d'ajouter, modifier, publier, réordonner et supprimer les projets, photos comprises : brouillons
enregistrés automatiquement dans le navigateur, publication explicite, glisser-déposer, compression
WebP automatique des photos et lecteurs vidéo intégrés (YouTube, Vimeo, Dailymotion, Loom,
Streamable, Google Drive, MP4). Les contenus publiés sont stockés dans une base Supabase gratuite.

La configuration (une seule fois) est décrite dans
[`docs/CONTENU-SANS-CODE.md`](docs/CONTENU-SANS-CODE.md). Le fichier
[`supabase/setup.sql`](supabase/setup.sql) crée les tables, les règles de sécurité et les droits
d'accès ; il est sans risque à relancer (à refaire après chaque mise à jour du schéma, par
exemple l'ajout de la colonne `url`).

## Modifier les images des projets (code)

Les images de la section « Travaux » sont rangées dans `public/projets/<projet>/` (format WebP) et
référencées dans `src/data/projects.json`. Les images du hero et du témoignage vivent dans
`src/data/media.json`. La marche à suivre est décrite dans
[`docs/IMAGES-PROJETS.md`](docs/IMAGES-PROJETS.md).

## Contenu du site

Tout le texte du site (accueil, sections, FAQ, contact, pied de page) est centralisé dans
`src/data/site.ts`. Les projets sont dans `src/data/projects.json`.

## Déploiement

Le site est rendu côté serveur (TanStack Start) : `sitemap.xml` et `robots.txt` sont générés
dynamiquement à partir du domaine de la requête. Renseigner `VITE_SITE_URL` dans
l'environnement de production pour des balises de partage complètes.
