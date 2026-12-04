# DOC_REVERSE — Gestion de la couleur des zones

Analyse rétro-conçue + correctif appliqué (couleur modifiable après création).

## 1. Modèle de données

- Une zone = `{ id, name, desc, color }` dans `appState.zones` (`state.js`).
- Les hébergements sont rattachés à une zone via `hotel.zoneId`.
- Couleur par défaut partout : `#6366f1` (fallback `zone.color || '#6366f1'`).
- `zone.color` est persisté avec tout l'état via `saveToLocalStorage()` / IndexedDB (`state.js:57`, `state.js:102`).

## 2. Points de lecture de `zone.color` (avant correctif)

| Emplacement | Référence |
|---|---|
| Boutons de la timeline des jours | `ui.js:318` + `btn.style.backgroundColor` (`ui.js:323`) |
| Bordure gauche des cartes « jour » (onglet Structure/Chrono) | `ui.js:733` |
| Pastille de la carte « Détail par Zone » | `ui.js:1102`, `ui.js:1125` |
| Roadbook / aperu imprimable (bordure gauche du secteur) | `ui.js:1858` |
| Bandeau de zones du planning | `ui.planning.js:34` |
| Zone la plus proche d'un point | `state.js:307` |

> Constat initial : la couleur n'était **jamais** appliquée à la carte Leaflet
> (`map.js` codait les cercles d'hébergement en `#3b82f6` en dur).

## 3. Constat à l'origine du correctif

`openZoneModal(zoneId)`, `editZone(zoneId)` et `deleteZone(zoneId)` existaient déjà
avec une vraie branche d'édition (`saveZone()` → `zone.color = color`), **mais aucun
bouton de l'interface ne les appelait** : seul `openZoneModal()` sans argument
(bouton « + Zone » de `pvi.html:195`) était reachable → couleur figée à la création
(aléatoire, `modals.js:398`), impossible à modifier ensuite autrement qu'en
réimportant un `voyage.json`.

## 4. Correctif appliqué (Option B + bonus carte)

1. **`modals.js:404-413` — nouvelle fonction `quickZoneColor(zoneId, color)`**
   Met à jour `zone.color` sans passer par le modal, puis
   `invalidateRouteCache()` → `renderApp()` → `saveToLocalStorage()`.
2. **`ui.js:1122-1138` — en-tête des cartes « Détail par Zone »**
   Ajout de 3 contrôles avant les boutons Monter/Descendre :
   - `<input type="color">` → `onchange="quickZoneColor('<id>', this.value)"`
     (valeur normalisée : tout `color` non `#rrggbb` retombe sur `#6366f1`) ;
   - bouton crayon → `editZone('<id>')` (rouvre le modal en édition, nom/desc/couleur) ;
   - bouton corbeille → `deleteZone('<id>')` (supprime la zone **et ses hébergements**,
     avec `confirm()` déjà présent dans `modals.js:466`).
   Le `onclick` « aller au jour J+ » a été déplacé du conteneur vers le bloc
   titre/dates uniquement, pour que les nouveaux contrôles ne déclenchent pas la navigation.
3. **`map.js:28-40` — bonus cohérence carte**
   Pour chaque hébergement : `parentZone = appState.zones.find(z => z.id === h.zoneId)`
   et `zoneColor = parentZone?.color || '#3b82f6'`. Utilisés pour :
   - le marqueur (style inline `background:${zoneColor}`, la classe `bg-blue-600` retirée) ;
   - le cercle de rayon (`color` + `fillColor`) ;
   - le popup, qui affiche maintenant « Zone : <nom> » teinté de la couleur de la zone.
   Le tracé d'itinéraire global reste en `#6366f1` (`map.js:78`) — inchangé volontairement.

## 5. Flux de mise à jour

`quickZoneColor` / `saveZone` → mutation d'`appState.zones[i].color`
→ `invalidateRouteCache()` + `cleanOrphanTransitsAndTargets()` (dans `saveZone`)
→ `renderApp()` (qui rappelle `renderMapMarkers()`, `ui.js:360`) → reprint complet
timeline + cartes jours + détail zones + planning + carte
→ `saveToLocalStorage()` persiste.

## 6. Bouton « Palette » — attribution automatique de couleurs distinctes

Objectif : une seule action pour réattribuer des couleurs **perceptuellement
distinctes** à toutes les zones, en tenant compte de leur proximité géographique.

| Morceau | Rôle | Référence |
|---|---|---|
| `ZONE_PALETTE` | constantes de réglage (grille HSL, seuils, rayon de voisinage) | `state.js:316` |
| `hexToRgb`, `hslToHex`, `relativeLuminance`, `contrastRatio`, `readableTextColor`, `hexToLab`, `deltaE76` | maths couleur sRGB / luminance WCAG / CIE Lab | `state.js:328-394` |
| `buildZoneColorPool`, `computeZoneNeighborMatrix`, `buildDistinctPalette` | générateur de palette | `state.js:405-499` |
| `applyZonePalette()` | action UI (confirm → calcul → écrit `zone.color` → re-render + save) | `modals.js:415-464` |
| Bouton `<i class="fa-palette">Palette` | en-tête du panneau « Détail par Zone » | `ui.js:1089-1099` |

### Stratégie retenue (hybride ΔE + voisinage)

1. **Pool de candidats** : grille HSL quantifiée (`H` par pas de 5°,
   `SATS [58,70,82]`, `LIGHTS [42,49,56]`), filtrée sur **double contraste ≥ 3**
   (vs `#ffffff` **et** vs `#0f172a`), dédupliquée au seuil `ΔE < 3`, puis triée
   par proximité au *seed* `H = 245` → 234 couleurs, la première étant
   `#7f33eb` (violet très proche de l'indigo historique `#6366f1`).
2. **Sélection gloutonne « farthest point »** en CIE Lab, dans l'ordre
   chronologique des zones : pour la zone *i*, on prend la couleur qui
   **maximise la plus petite séparation ΔE** déjà obtenue avec les couleurs
   posées (aucun `Math.random` → palette déterministe).
3. **Contrainte géographique** : matrice de voisinage (`haversineDistanceKm`
   < `NEIGHBOR_RADIUS_KM = 100`) ; pour une paire voisine, le ΔE est multiplié
   par `NEIGHBOR_WEIGHT = 1.55` dans le score, donc le glouton **réserve les
   teintes les plus éloignées aux zones proches** et tolère des teintes plus
   voisines entre zones éloignées. Les ancres viennent de
   `getZoneAnchorPoint(zoneId)` (`state.js:243`), déjà existant.

### Pourquoi ces deux contraintes supplémentaires

- Trois emplacements forçaient le texte en **blanc** sur la couleur de zone →
  remplacés par `readableTextColor(color)` (`ui.js:324`, `ui.js:1924`,
  `ui.planning.js:34`), qui renvoie `#0f172a` ou `#ffffff` selon le meilleur
  contraste. Sans ce patch, une couleur claire de palette rendait les libellés
  illisibles.
- La couleur sert aussi de **bordure 4 px sur fond blanc ET sur fond sombre**
  (cartes jours, roadbook) → d'où la double borne de contraste du pool.
  `map.js:34` l'utilise en couleur de **texte sur fond blanc** : la borne
  `≥ 3` vs `#ffffff` couvre ce cas, aucun patch nécessaire.

### Mesures (harnais temporaire `vm` exécutant le vrai code, depuis supprimé)

Séparation minimale ΔE selon le nombre de zones (sans contrainte géographique) :

| N | 2 | 3 | 5 | 8 | 12 | 16 | 20 | 40 |
|---|---|---|---|---|---|---|---|---|
| min ΔE | 181 | 129 | 67 | 39 | 30 | 24 | 20 | 12.5 |

- La garantie `min ΔE ≥ 18` tient jusqu'à ~20 zones ; au-delà dégradation douce
  → `SOFT_WARN_ZONE_COUNT = 12` déclenche une ligne d'avertissement dans la
  `confirm()` et un rapport `console.log` (ΔE mini global + entre voisines) est
  écrit après application.
- **Cas mixte** (6 zones groupées à <40 km + 6 zones isolées) : le min ΔE des
  paires *voisines* passe de **29.6** (sans géographie) à **64.5** → la
  pondération de voisinage fait exactement le travail demandé.
- **Cas « toutes les zones sont voisines »** : les poids deviennent uniformes,
  la pondération ne peut pas améliorer le max-min (déjà atteint) ; le résultat
  reste ≥ 18 tant que N ≤ 20. C'est une limite informationnelle, pas un bug.
- Robustesse : ancres `null` / `lat|lng` `NaN` ⇒ traitées « non voisines » ;
  `buildDistinctPalette(0)` → `[]` ; pool insuffisant ⇒ ré-essai automatique
  avec contraste plancher 2.0 puis 1.0 ; `hexToRgb` invalide ⇒ `null` /
  `readableTextColor` retombe sur `#ffffff`.

### Régler finement

Tout passe par `ZONE_PALETTE` (`state.js:316`) : `NEIGHBOR_RADIUS_KM: 150` pour
un voisinage plus large, `MIN_DELTA_E` / `NEIGHBOR_WEIGHT` pour durcir
l'étalement, `LIGHTS: [38, 46, 54]` pour des teintes plus profondes,
`SEED_HUE` pour changer la couleur de la première zone.

> Note : `ui.planning.js` n'est **pas** chargé par `pvi.html` (aucune balise
> `<script>` ne le référence) ; le patch de lisibilité y a été appliqué par
> cohérence. L'équivalent réellement affiché est `ui.js:1924`.

## 7. Limites connues (palette de zones)

- Le glyph blanc des marqueurs d'hébergement (`map.js:32`, classe
  `.custom-leaflet-marker`) reste blanc sur la couleur de zone : contraste
  ≥ 3 garanti par construction du pool, non adapté par `readableTextColor`
  (icône, pas du texte).
- `applyZonePalette()` écrase les couleurs personnalisées : d'où le `confirm()`.
- Les couleurs choisies ne sont pas garanties « accessibles aux daltoniens »
  (aucun test de type CVD) ; la contrainte de voisinage réduit toutefois le
  risque de confusion entre zones proches sur la carte.


## 8. Vérifications et limites du correctif couleur

Limite connue : `renderApp()` n'appelle `renderMapMarkers()` qu'en mode « designer »
(`ui.js:354-362`) ; en mode voyageur la carte n'est pas rebuild — sans impact ici,
les cartes de zones éditable n'existent que dans l'onglet Structure du mode designer.

- `node --check` sur `map.js`, `modals.js`, `ui.js` : OK.
- Harnais temporaire (supprimé) exécutant les fonctions réelles avec stubs DOM :
  - `openZoneModal('z_1')` → titre « Éditer la Zone », `#zoneColor` pré-rempli ;
  - `quickZoneColor('z_1','#e11d48')` → couleur mutée, 1× `renderApp`/`save`/`invalidate` ;
  - `saveZone` en édition → zone mise à jour **sans** doublon (`zones.length === 1`) ;
  - `renderMapMarkers` (snippet) → cercle `#0ea5e9`, popup « Zone : … » ;
  - en-tête de carte zone → `input[type=color]` + `editZone` + `deleteZone` présents,
    fallback `#6366f1` si la couleur stockée n'est pas un hex à 6 chiffres.


## 9. Bandeau des jours toujours visible (frise collante)

### Constat

- Le `<header>` de la toolbar était déjà collant (`pvi.html:57`, `sticky top-0 z-[1000]`),
  mais la frise des jours (`#timelineHeader`) vivait dans un `div` de **flux normal**
  juste sous le header → elle défilait hors écran dès que le document scroll
  (`body` = `min-h-screen flex flex-col`, sans `overflow:hidden` ; très marqué en
  mode Voyageur et sur petits écrans).
- Son `z-[990]` était **inopérant** (aucune `position`) : les panneaux Leaflet
  (z 400‑800) pouvaient la recouvrir pendant le défilement.

### Correctif (Option A : un seul bloc collant)

| Réf. | Changement |
|---|---|
| `pvi.html:145-150` | frise déplacée **à l'intérieur du `<header>`**, en rang full-width séparé par `border-t` |
| `pvi.html:148` | ajout de **`relative`** sur `#timelineHeader`, retrait de `z-[990]` |
| `pvi.html:152-155` | `#mapPickingNotice` déplacé lui aussi dans le header, retrait de `z-[1001]` |
| `ui.js:333` | `btn.dataset.day = String(d)` (repère du jour actif) |
| `ui.js:346-360` | recentrage automatique du jour actif, **seulement s'il est hors champ** |

- **Pourquoi `relative`** : sans positionnement, l'`offsetParent` des pastilles devient
  le `<header>` (sticky ⇒ positionné) ; `offsetLeft` ne serait plus relatif au conteneur
  qui scrolle et le calcul de recentrage serait faux.
- **Pourquoi déplacer `#mapPickingNotice`** : en flux normal avec `z-[1001]` (supérieur à
  celui du header), il passait au-dessus de la frise pendant le scroll. Les classes
  `hidden … flex justify-between` sont conservées : `map.js:100/106/112` ne toggle que
  `hidden`, et Tailwind génère `.hidden` **après** `.flex`, donc le masquage reste prioritaire.
- **Volontairement non modifié** : les hauteurs `max-h-[calc(100vh-280px)]` des panneaux
  (`pvi.html:228/230/269`). Au repos la frise occupe exactement la même place visuelle
  qu'avant le correctif — seul son comportement au scroll change, le calcul reste valable.

### Coût / limite

La barre fixe gagne ~46 px **pendant le défilement** (c'est l'objectif). Sur mobile, le
toolbar `flex-wrap` tient sur 2‑3 lignes : la barre collante peut atteindre ~160‑200 px.
Variantes si cela gêne : frise collante uniquement en `lg:` (avec une var CSS mesurant la
hauteur du header via `ResizeObserver`), ou toolbar forcé sur une ligne scrollable en
petit écran.

### Validation (harnais temporaire supprimé depuis)

- **Structure HTML** : `#timelineHeader` et `#mapPickingNotice` bien entre `<header>` et
  `</header>` ; une seule occurrence de chaque id ; `relative` présent ; `z-[990]` et
  `z-[1001]` disparus ; paire `hidden`+`flex` conservée ; `<main>` toujours après le header.
- **`renderTimelineHeader()` exécutée pour de vrai** dans un faux DOM (séjour de 20 jours,
  frise de 300 px, pastilles de 80 px espacées de 90 px) :
  - 20 pastilles, `data-day` séquentiels, `backgroundColor` = couleur de zone, texte =
    `readableTextColor()` (`#ffffff` sur `#1e3a8a`, `#0f172a` sur `#e2e8f0`) ;
  - jour 0 visible ⇒ **aucune** écriture de `scrollLeft` ; jour 10 hors champ ⇒
    `scrollLeft = 790` en **une seule** écriture ; re-render du même jour ⇒ inchangé
    (le scroll manuel n'est jamais contrarié) ; retour au jour 0 ⇒ `0` ; dernier jour ⇒
    borné à `scrollWidth - clientWidth = 900` ;
  - clic en mode designer ⇒ `currentSelectedDay` + `switchLeftTab('planning')` ; clic en
    mode voyageur (frise reconstruite par `switchViewMode`, `ui.js:265`) ⇒ `renderTravelerUI()` ;
  - séjour de 0 jour, jour sélectionné inexistant, conteneur absent ⇒ aucun crash, aucun scroll.
- `node --check` sur les 5 fichiers JS : OK. À valider visuellement : thème sombre, mode
  focus carte, voyage long (scroll horizontal + atterrissage sur le jour actif), export PDF
  (sans impact : `@media print` masque tout sauf `#roadbookModal`, `pvi.css:127-137`).
