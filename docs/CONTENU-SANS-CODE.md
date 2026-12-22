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

4. Pour le site en ligne, ajoutez les **deux mêmes variables** dans les réglages de votre
   hébergeur (section _Environment variables_ / _Secrets_), puis redéployez.

> Ces deux valeurs sont publiques par conception : la clé `anon` ne donne aucun droit d'écriture
> sans être connecté en tant qu'administrateur. Ne mettez **jamais** la clé `service_role` dans le
> front-end.

## 6. Se connecter

Lancez le site (`npm run dev`), ouvrez **`/admin`** et connectez-vous avec l'email et le mot de passe
de l'étape 3.

Au premier chargement, la base est vide : cliquez sur **« Importer les projets d'exemple »** pour
récupérer les projets de `src/data/projects.json` (les 3 projets actuels), ou créez directement
votre premier projet.

---

## Utiliser le panneau au quotidien

Le panneau s'organise en deux colonnes : la **liste des projets** à gauche (avec les compteurs
« à publier » et « en ligne ») et l'**éditeur** du projet sélectionné à droite.

| Action                              | Comment                                                                                                                                                                                                 |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Importer les exemples**           | Bouton **Importer les projets d'exemple** dans la colonne de gauche : ajoute à la base les exemples du modèle qui n'y sont pas encore (DMBTP, Zéphyr, Freelancia), en publié. Les projets existants de même adresse ne sont pas modifiés. |
| **Ajouter un projet**               | Bouton **+ Nouveau projet** : un brouillon « Sans titre — À compléter » apparaît dans la liste. Renseignez le titre, la catégorie et la photo principale ; la mention « Il manque : … » sous le titre indique les champs obligatoires encore vides. |
| **Enregistrer sans publier**        | Les saisies sont **enregistrées automatiquement dans le navigateur** (indicateur « Enregistré »). Pour conserver le projet dans la base sans l'afficher sur le site, cliquez sur **Enregistrer le brouillon**. |
| **Publier**                         | Bouton **Publier sur le site**, en haut de l'éditeur : le projet (ou la modification) devient visible dans la section « Travaux ».                                                                         |
| **Retirer temporairement**          | Bouton **Retirer du site**, en bas de l'éditeur : le projet redevient un brouillon « à publier », sans être supprimé.                                                                                     |
| **Ajouter des photos**              | Glissez vos fichiers dans « Ajoutez les photos et vidéos du projet », ou cliquez sur **Choisir des fichiers**. Formats JPG, PNG ou WebP ; chaque photo est réduite à 1920 px de large et convertie en WebP automatiquement avant l'envoi. |
| **Ajouter une vidéo**               | Glissez un fichier MP4 ou WebM de **20 Mo maximum**, ou collez un lien dans le champ prévu : YouTube, Vimeo, Dailymotion, Loom, Streamable, Google Drive et fichiers `.mp4` sont reconnus et transformés en lecteur intégré. |
| **Changer l'ordre de la galerie**   | Flèches **←** / **→** sur chaque média de la galerie.                                                                                                                                                    |
| **Changer l'ordre des projets**     | Flèches **↑** / **↓** à droite de chaque projet dans la liste.                                                                                                                                          |
| **Infos complémentaires**           | Bouton **+ Ajouter une info** (Client, Rôle, Livrables, Outils…) : les lignes vides ne sont pas enregistrées.                                                                                            |
| **Supprimer**                       | Bouton **Supprimer le projet** en bas de l'éditeur, avec confirmation. Les photos déjà envoyées restent dans Supabase Storage.                                                                            |

La description accepte plusieurs paragraphes : laissez **une ligne vide** entre chacun. L'accroche
(résumé), la description, l'année, le lien vers le site et les infos complémentaires sont
facultatifs.

> Les modifications « enregistrées automatiquement » vivent dans le navigateur (stockage local) :
> elles survivent à la fermeture de l'onglet mais restent propres à ce navigateur. Cliquez sur
> **Publier sur le site** ou **Enregistrer le brouillon** pour les confier à Supabase et les
> retrouver depuis n'importe quel appareil.

---

## Comprendre ce qui s'affiche sur le site

- Base Supabase configurée **et** contenant au moins un projet publié → le site affiche ces
  projets **à la place** des exemples. Dès le premier projet publié, les projets d'exemple
  (DMBTP, Zéphyr, Freelancia) disparaissent donc du site s'ils n'ont pas été importés dans la
  base : le bouton **« Importer les projets d'exemple »**, toujours présent dans la colonne de
  gauche de `/admin`, les ajoute sans jamais écraser un projet qui a déjà la même adresse (slug).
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
| « Un autre projet utilise déjà cette adresse (slug) » | Deux projets avec le même titre | Modifiez légèrement le **Titre du projet** de l'un des deux.    |
| Les images ne s'envoient pas                 | Bucket ou règles Storage manquants          | Relancez `supabase/setup.sql`.                                |
| « La base Supabase refuse l'accès aux tables (droits SQL manquants) » | `setup.sql` a été exécuté avant l'ajout des droits `GRANT` | Ouvrez Supabase → **SQL Editor** → recollez tout `supabase/setup.sql` → **Run**, puis rechargez `/admin`. Vos données ne sont pas touchées. |
| Le site montre encore les exemples           | Aucun projet publié, ou variables absentes  | Publiez un projet et rechargez la page.                       |
| Une saisie a disparu                         | Brouillon local effacé, ou autre navigateur | Cliquez sur **Enregistrer le brouillon** / **Publier sur le site** pour sauvegarder dans Supabase |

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
