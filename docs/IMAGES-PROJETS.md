# Modifier les images des projets (dans le code)

Les images de la section « Travaux » sont définies dans **`src/data/projects.json`**.
Chaque projet possède deux emplacements d'images :

| Champ     | Où c'est affiché                                              |
| --------- | ------------------------------------------------------------- |
| `cover`   | Image de la carte dans la grille + en-tête de la fiche projet |
| `gallery` | Les images de la galerie dans la fiche projet                 |

---

## 1. Ranger les fichiers dans `public/projets/<projet>/`

Crée (ou utilise) un dossier par projet dans **`public/projets/`**, nommé comme le
`slug` du projet :

```
public/
  projets/
    dmbtp/
      site-01-accueil.png
      site-02-services.png
      site-03-a-propos.png
      site-04-expertise.png
    freelancia/
      site-01-accueil.png
      site-02-avantages.png
      site-03-freelances.png
```

Tout ce qui est dans `public/` est servi à la racine du site : le fichier
`public/projets/dmbtp/site-01-accueil.png` s'écrit **`/projets/dmbtp/site-01-accueil.png`**
dans le JSON.
Tu peux remplacer une image plus tard en écrasant simplement le fichier par un autre
du même nom (pense à vider le cache du navigateur : Ctrl+F5).

## 2. Référencer les images dans `src/data/projects.json`

Ouvre `src/data/projects.json` et repère le projet voulu (ici `dmbtp`) :

```json
"cover": {
  "src": "/projets/dmbtp/site-01-accueil.png",
  "alt": "Site DMBTP — page d'accueil",
  "width": 1467,
  "height": 866
},
"gallery": [
  {
    "src": "/projets/dmbtp/site-02-services.png",
    "alt": "Site DMBTP — nos domaines d'expertise"
  },
  {
    "src": "/projets/dmbtp/site-03-a-propos.png",
    "alt": "Site DMBTP — page À propos"
  },
  {
    "src": "/projets/dmbtp/site-04-expertise.png",
    "alt": "Site DMBTP — plans et gros œuvre"
  }
]
```

### Règles à respecter

- **`src`** : chemin commençant par `/projets/...` (relatif à `public/`).
  N'utilise **pas** de chemin `file:///C:/...` : le navigateur ne peut pas lire tes
  fichiers locaux depuis le site.
- **`alt`** : description courte de l'image (accessibilité et référencement).
- **`cover.width` / `cover.height`** : dimensions réelles de l'image de couverture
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

## 3. Trouver les dimensions d'une image

- **Windows** : clic droit sur le fichier → **Propriétés** → onglet **Détails**
  (Largeur / Hauteur).
- **PowerShell** :

  ```powershell
  Add-Type -AssemblyName System.Drawing
  $img = [System.Drawing.Image]::FromFile("C:\chemin\cover.jpg")
  "$($img.Width) x $($img.Height)"
  $img.Dispose()
  ```

## 4. Vérifier le rendu

1. Lance le site : `npm run dev`.
2. Ouvre la section **Travaux** puis clique sur le projet : la carte doit afficher
   la nouvelle couverture et la fiche la nouvelle galerie.
3. En cas d'image manquante, vérifie que le chemin dans `src` correspond exactement
   à un fichier présent dans `public/projets/<projet>/` (majuscules et accents
   compris).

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

## Aide-mémoire des fichiers

| Fichier | Rôle |
| ------- | ---- |
| `public/projets/<projet>/` | Tes fichiers images |
| `src/data/projects.json` | Couvertures et galeries de chaque projet |
| `src/data/projects.ts` | Chargement des projets (JSON + Supabase) |
| `src/components/work-grid.tsx` | Affichage des cartes (proportions) |
| `src/components/project-modal.tsx` | Affichage de la fiche et de la galerie |
