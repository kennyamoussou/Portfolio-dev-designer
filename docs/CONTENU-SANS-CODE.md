# Ajouter des projets sans écrire de code

Le site possède un panneau d'administration à l'adresse **`/admin`**. Il permet d'ajouter,
modifier, publier, réordonner ou supprimer les projets de la section « Travaux », photos comprises.

Les contenus sont enregistrés dans une base **Supabase** gratuite. Le site public lit cette base au
chargement ; si elle est absente, vide ou injoignable, les projets d'exemple du modèle restent
affichés.

> Vous n'avez à faire la configuration ci-dessous **qu'une seule fois**.

---

## 1. Créer le projet Supabase

1. Allez sur [supabase.com/dashboard](https://supabase.com/dashboard) et créez un compte (gratuit).
2. Cliquez sur **New project**.
3. Choisissez un nom, un mot de passe de base de données, et une région proche (par exemple
   `eu-west-3` / Paris). Attendez la fin de la création (~2 minutes).

## 2. Créer les tables et les règles de sécurité

1. Dans le menu de gauche, ouvrez **SQL Editor** → **New query**.
2. Ouvrez le fichier [`supabase/setup.sql`](../supabase/setup.sql) du dépôt, copiez **tout** son
   contenu et collez-le dans l'éditeur.
3. Cliquez sur **Run**.

Le script crée la table `projects`, la table `admins`, les règles d'accès, les droits de base
pour l'API et le dossier de stockage `projects` pour les images. Il peut être relancé sans risque.

## 3. Créer votre compte de connexion

1. Allez dans **Authentication** → **Users** → **Add user** → **Create new user**.
2. Saisissez votre email et un mot de passe solide.
3. Cochez **Auto Confirm User** (sinon Supabase enverra un email de confirmation).
4. Cliquez sur **Create user**.

## 4. Autoriser votre email à modifier le site

La connexion seule ne suffit pas : l'email doit figurer dans la table `admins`.

1. Retournez dans **SQL Editor** → **New query**.
2. Exécutez, en remplaçant l'email par celui de l'étape 3 :

```sql
insert into public.admins (email) values ('vous@exemple.com');
```

> Pour retirer un accès plus tard : `delete from public.admins where email = '…';`

## 5. Relier le site à Supabase

1. Dans Supabase : **Project Settings** → **API** (ou **API Keys**).
2. Copiez **Project URL** et la clé **anon public** — ou la clé **publishable**
   (`sb_publishable_…`) sur les projets récents. N'utilisez jamais la clé `service_role` / `secret`.
3. En local, créez un fichier `.env.local` à la racine du projet :

```sh
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
```

4. Pour le site en ligne, ajoutez les **deux mêmes variables** dans les réglages du projet Lovable
   (section _Environment variables_ / _Secrets_), puis redéployez.

> Ces deux valeurs sont publiques par conception : la clé `anon` ne donne aucun droit d'écriture
> sans être connecté en tant qu'administrateur. Ne mettez **jamais** la clé `service_role` dans le
> front-end.

## 6. Se connecter

Lancez le site (`npm run dev`), ouvrez **`/admin`** et connectez-vous avec l'email et le mot de passe
de l'étape 3.

Au premier chargement, la base est vide : cliquez sur **« Importer les projets d'exemple »** pour
récupérer les 5 projets du modèle, ou créez directement votre premier projet.

---

## Utiliser le panneau au quotidien

| Action                            | Comment                                                                                                                                         |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **Ajouter un projet**             | Bouton **+ Nouveau projet**, puis renseignez le titre, la catégorie, le résumé, la description et la couverture.                                |
| **Ajouter des photos**            | Dans le formulaire, **Choisir un fichier** (couverture) ou **Ajouter des fichiers** (galerie). Les fichiers sont envoyés dans Supabase Storage. |
| **Utiliser une image en ligne**   | Collez son URL dans le champ prévu (couverture ou galerie).                                                                                     |
| **Vidéo ou lecteur**              | Ajoutez le fichier vidéo, ou collez un lien YouTube / Vimeo puis choisissez le type **Lecteur**.                                                |
| **Mettre un projet en brouillon** | Décochez « Afficher ce projet sur le site », ou utilisez **Dépublier** dans la liste.                                                           |
| **Changer l'ordre**               | Flèches **↑** / **↓** à droite de chaque projet.                                                                                                |
| **Modifier / supprimer**          | Boutons **Modifier** et **Supprimer** dans la liste.                                                                                            |

La description accepte plusieurs paragraphes : laissez **une ligne vide** entre chacun.

Un projet contient aussi des **détails** libres (Client, Rôle, Livrables, Outils…). Supprimez une
ligne avec ✕, ajoutez-en une avec « + Ajouter un détail ».

---

## Comprendre ce qui s'affiche sur le site

- Base Supabase configurée **et** contenant au moins un projet publié → le site affiche ces projets.
- Base vide → les **projets d'exemple** du fichier `src/data/projects.json` restent visibles (le
  panneau le rappelle). Cela évite un site vide avant le premier ajout.
- Base injoignable (projet Supabase en pause, réseau, variables absentes) → le site affiche aussi
  les exemples, et le panneau indique l'erreur.

Le plan gratuit Supabase met un projet **en pause après une semaine sans activité**. À la reprise,
le site affiche les exemples pendant quelques instants. Pour éviter cela, ouvrez le tableau de bord
Supabase de temps en temps, ou passez au plan payant.

---

## En cas de problème

| Symptôme                                     | Cause probable                              | Solution                                                      |
| -------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------- |
| `/admin` affiche « Un dernier réglage »      | Variables `VITE_SUPABASE_*` absentes        | Ajoutez-les dans `.env.local`, **redémarrez** `npm run dev`.  |
| « Email ou mot de passe incorrect »          | Mauvais identifiants, ou email non confirmé | Recréez l'utilisateur avec **Auto Confirm User**.             |
| « Accès refusé » après connexion             | Email absent de `public.admins`             | Exécutez l'`insert` de l'étape 4.                             |
| « Action refusée : droits d'administration » | Règles RLS / email non autorisé      | Vérifiez `public.admins`, puis relancez `supabase/setup.sql`. |
| « permission denied for table projects »     | Droits de table manquants                    | Relancez `supabase/setup.sql` (il accorde les droits de base). |
| « Ce slug est déjà utilisé »                 | Deux projets avec la même URL               | Modifiez le champ **Slug** du projet.                         |
| Les images ne s'envoient pas                 | Bucket ou règles Storage manquants          | Relancez `supabase/setup.sql`.                                |
| Le site montre encore les exemples           | Aucun projet publié, ou variables absentes  | Publiez un projet et rechargez la page.                       |

---

## Notes techniques

- Le panneau n'utilise que la clé publique `anon` / `publishable` ; toute la sécurité repose sur les
  règles **Row Level Security** de `supabase/setup.sql` (lecture publique des projets publiés,
  écriture réservée aux emails de `public.admins`). Le script accorde aussi les droits de table
  nécessaires à l'API.
- Pensez à désactiver **Allow new users to sign up** dans _Authentication_ pour empêcher toute
  création de compte non désirée.
- Supprimer un projet ne supprime pas ses fichiers dans Storage (ils restent dans le bucket
  `projects/`). Vous pouvez les effacer depuis **Storage** dans Supabase.
- Les modifications sont immédiates : aucune reconstruction du site n'est nécessaire.
