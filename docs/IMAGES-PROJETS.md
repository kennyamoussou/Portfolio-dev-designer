# Modifier les images des projets (dans le code)

Les images de la section « Travaux » sont définies dans **`src/data/projects.json`**.
Chaque projet possède deux emplacements d'images :

| Champ     | Où c'est affiché                                              |
| --------- | ------------------------------------------------------------- |
| `cover`   | Image de la carte dans la grille + en-tête de la fiche projet |
| `gallery` | Les images de la galerie dans la fiche projet                 |

Le **hero** (galerie 3D en haut de page), le **portrait** de la section « À propos » et l'image
du **témoignage** sont définis dans **`src/data/media.json`**.

---

## 1. Ranger les fichiers dans `public/projets/<projet>/`

Crée (ou utilise) un dossier par projet dans **`public/projets/`**, nommé comme le
`slug` du projet, **en minuscules** :

```
public/
  about-photo.webp
  og-image.jpg
  placeholder-projet.svg
  temoignages/
    zephyr.webp
  projets/
    dmbtp/
      site-01-accueil.webp
      site-02-services.webp
      site-03-a-propos.webp
      site-04-expertise.webp
    freelancia/
      site-01-accueil.webp
      site-02-avantages.webp
      site-03-freelances.webp
    zephyr/
      cover.webp
      1.webp
      2.webp
      3.webp
```

Tout ce qui est dans `public/` est servi à la racine du site : le fichier
`public/projets/dmbtp/site-01-accueil.webp` s'écrit **`/projets/dmbtp/site-01-accueil.webp`**
dans le JSON.
Tu peux remplacer une image plus tard en écrasant simplement le fichier par un autre
du même nom (pense à vider le cache du navigateur : Ctrl+F5).

Les captures sont au format **WebP** (bien plus léger que le PNG : ~60–130 Ko contre
600–780 Ko par capture). Pour convertir une nouvelle capture PNG avec FFmpeg :

```powershell
ffmpeg -i ma-capture.png -c:v libwebp -quality 86 -compression_level 6 -preset picture ma-capture.webp
```

## 2. Référencer les images dans `src/data/projects.json`

Ouvre `src/data/projects.json` et repère le projet voulu (ici `dmbtp`) :

```json
"cover": {
  "src": "/projets/dmbtp/site-01-accueil.webp",
  "alt": "Site DMBTP — page d’accueil",
  "width": 1467,
  "height": 866
},
"gallery": [
  {
    "src": "/projets/dmbtp/site-02-services.webp",
    "alt": "Site DMBTP — nos domaines d’expertise"
  },
  {
    "src": "/projets/dmbtp/site-03-a-propos.webp",
    "alt": "Site DMBTP — page À propos"
  },
  {
    "src": "/projets/dmbtp/site-04-expertise.webp",
    "alt": "Site DMBTP — plans et gros œuvre"
  }
]
```

### Règles à respecter

- **`src`** : chemin commençant par `/projets/...` (relatif à `public/`).
  N'utilise **pas** de chemin `file:///C:/...` : le navigateur ne peut pas lire tes
  fichiers locaux depuis le site.
- **`alt`** : description courte et précise de l'image (accessibilité et référencement).
- **`cover.width` / `cover.height`** : dimensions **réelles** de l'image de couverture
  en pixels. Elles servent à calculer les proportions de la carte dans la grille
  (ratio limité entre 0,62 et 1,8). Si elles sont fausses, la carte n'a pas la
  bonne forme.
- **`gallery`** : ajoute ou retire des entrées `{ "src": "...", "alt": "..." }`.
  Tu peux aussi mettre `"type": "video"` (fichier vidéo) ou `"type": "embed"`
  (lien YouTube / Vimeo), comme dans le panneau `/admin`.

### Ordre de la galerie

Dans la fiche projet, la galerie s'affiche sur 2 colonnes :

- les images aux positions **1, 4, 7, 10…** (index 0, 3, 6…) prennent **toute la
  largeur en 16:9** → idéal pour les captures d'écran et les photos panoramiques ;
- les autres sont affichées en **4:5 portrait**.

Les images sont recadrées automatiquement (`object-cover`) : place les sujets
importants au centre.

## 3. Images du hero, du portrait et du témoignage (`src/data/media.json`)

- `hero` : galerie d'images qui défilent en 3D sur la page d'accueil. Ce sont
  actuellement les captures des projets (locales, donc rapides à charger). Pour en
  ajouter ou en retirer, complète le tableau `hero` avec `{ "src": "...", "alt": "..." }`.
- `about` : portrait de la section « À propos » (`/about-photo.webp`).
- `testimonials` : une image par témoignage, dans le même ordre que `TESTIMONIALS`
  dans `src/data/site.ts` (actuellement `/temoignages/zephyr.webp`).

## 4. Trouver les dimensions d'une image

- **Windows** : clic droit sur le fichier → **Propriétés** → onglet **Détails**
  (Largeur / Hauteur).
- **FFprobe** (fourni avec FFmpeg) :

  ```powershell
  ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 cover.webp
  ```

## 5. Vérifier le rendu

1. Lance le site : `npm run dev`.
2. Ouvre la section **Travaux** puis clique sur le projet : la carte doit afficher
   la nouvelle couverture et la fiche la nouvelle galerie.
3. En cas d'image manquante, vérifie que le chemin dans `src` correspond exactement
   à un fichier présent dans `public/projets/<projet>/` (majuscules et accents
   compris : les dossiers de projets sont en minuscules).

---

## Bon à savoir : Supabase

Le site lit d'abord les projets publiés dans **Supabase** ; `src/data/projects.json`
sert de contenu par défaut quand la base est vide ou injoignable.

- Tant que tes projets viennent de `projects.json`, modifier ce fichier suffit.
- Si tu actives plus tard `/admin` (Supabase) et que des projets y sont publiés, ce
  sont eux qui s'affichent : les modifications de `projects.json` ne seront plus
  visibles. Il faudra alors mettre à jour les images depuis `/admin`
  (voir [`docs/CONTENU-SANS-CODE.md`](CONTENU-SANS-CODE.md)) ou réimporter les
  projets d'exemple après avoir vidé la base.
- Les images de `projects.json` sont référencées par chemin (`/projets/...webp`) :
  elles restent valides même après import dans Supabase.

## Aide-mémoire des fichiers

| Fichier | Rôle |
| ------- | ---- |
| `public/projets/<projet>/` | Tes fichiers images (WebP) |
| `public/temoignages/` | Image du témoignage |
| `public/about-photo.webp` | Portrait « À propos » |
| `public/og-image.jpg` | Image de partage (réseaux sociaux, 1200×630) |
| `public/placeholder-projet.svg` | Image de secours si une couverture manque |
| `src/data/projects.json` | Couvertures et galeries de chaque projet |
| `src/data/media.json` | Images du hero, du portrait et du témoignage |
| `src/data/projects.ts` | Chargement des projets (JSON + Supabase) |
| `src/components/work-grid.tsx` | Affichage des cartes (proportions) |
| `src/components/project-modal.tsx` | Affichage de la fiche et de la galerie |
