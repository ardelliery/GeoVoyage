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

---

## 9. Chantier v2.6 — `attach` comme seule représentation (option B : remplacement total)

### 9.1 Contrat de schéma retenu

```
spots[i].attach / bonsPlans[i].attach =
  { kind: 'day'|'transit', ref: cid, leg: transitId|null, seq: Number, orphan?: true }
    ref : conteneur canonique — 'day:3' ou identifiant de trajet ('transit_z1_z2')
    leg : trajet de rattachement (remappé par POSITION de jambe) — null pour une journée
    seq : position dans la tournée (sinon ordre de déclaration dans spots[] / bonsPlans[])
    orphan : trajet visé inexistant -> constat réparable, jamais effacé (leçon ARC-19)
attach === null  <=>  point libre (il reste dans la banque)
```

Champs **supprimés** : `spots[].target`, `bonsPlans[].target`, `dailyItineraries`,
`dailyBonsPlans`, `transitSpotOrder`. Persistance : `DB_VERSION` 1 -> 2 ; la migration
s'exécute **dans** la transaction `versionchange` de `openGeoVoyageDb()` (jamais de second
`indexedDB.open()`), copie de sécurité sous `mainState.v1.bak`, empreinte de conversion dans
`state.migration.legacy`.

Règle « une relation à la fois » appliquée à la conversion : double affectation v1 (`target`
**et** table journalière) => **le trajet gagne**, conflit consigné dans `report.details[]`
(`kind:'double-affectation'`) ; deux présences journalières => journée du secteur le plus
proche ; cible de trajet morte => **conservée** et marquée `orphan:true`.

### 9.2 Primitives (state.js) — toute écriture du rattachement passe par là

`setAttachment(itemType,id,cid)` (seule écriture ; refuse un conteneur inexistant ; renumérote
les deux conteneurs touchés) · `removeAttachment` · `moveAttachment` ·
`toggleAttachmentContainer` · `getContainerSequence` / `getContainerItemIds` /
`resequenceContainer` · `getLegsForDay` / `getDayTour` · `dayCid` / `dayFromCid` /
`attachmentFromCid` / `cidOfItem` / `isItemAttached` / `forEachItem` / `findItem` ·
`distanceToSegmentKm` · `getTransitEnds` (unique résolution des extrémités d'un trajet) ·
`getLegDetourKm` · `transitLabel` / `getContainerLabel` / `attachLabel` · `getLegPosition` /
`legPositionsSnapshot` / `remapAttachmentsByLegPosition` · `scanCoherenceIssues`
(`COHERENCE.LEG_OFF_TRACK_KM = 60`) · `nearestLegForItem` · `getZoneForDay` · `normalizeState`
/ `normalizeAttachments` / `migrateStateV1ToV2` / `hasLegacyAttachments` /
`summarizeMigrationReport` / `consumeMigrationReport` · `showAppFeedback` / `hideAppFeedback` /
`reportLegRemap`.

`getTransits()` expose en plus `label` (libellé normalisé « Trajet X → Y ») et `leg` (position
de jambe) ; un trajet personnalisé dépourvu de `day` reçoit `day: null` (en v2.4, `undefined`
le rendait invisible des vues par jour). `getZoneComputedDates`, `getTotalDays`, `getTransits`,
`getZoneAnchorPoint`, `calculateTransitDistances`, `calculateDayRoute` acceptent désormais un
état optionnel : les helpers lisent l'état passé, plus seulement le global.

### 9.3 Porté et vérifié

- **state.js** — contrat complet. `node tests/test_v26_state.js` : **27/27** (schéma de départ,
  conversion v1->v2, idempotence, écriture unique, tournée du jour, remap par position de
  jambe, constats de cohérence + réparation, libellés).
- **modals.js** — `renderModalAttachment()` : le modal Point/Bon Plan ne fait plus que **lire**
  le rattachement (incident FON-054/124 fermé : plus aucun chemin vivant ne lit les champs cachés `spotTarget*`/`bpTarget*`) ;
  sélecteur unique `openAttachPicker` / `renderAttachPicker` / `attachPickerPick` /
  `applyAttachment` (tri par distance au tracé ou au départ du jour ; groupes « sur le trajet /
  < 60 km / ailleurs » ; badge « actuel ») ; actions de ligne `attachDetach`, `attachToggle`,
  `attachMove`, `attachRepairNearest` ; `universalAssign*` / `unassign*` réduits à des
  délégations ; `saveZone` / `deleteZone` prennent un `legPositionsSnapshot()` **avant**
  mutation puis `remapAttachmentsByLegPosition()` ; clustering sur `!isItemAttached(s)` ;
  `importZIP` derrière une porte de version (`schemaVersion` absent => `migrateStateV1ToV2`)
  avec rapport affiché ; `deleteSpot` / `deleteBonPlan` re-numérotent les tournées orphelines.
- **map.js** — couleur et icône lues sur `attach.kind` ; popups affichant `attachLabel()`.
- **pvi.html** — peignes d'auto-complétion et les deux `<select>` « Ajouter un spot / Attacher
  un bon plan à cette journée » supprimés ; blocs « Rattachement (lecture seule ici) » + bouton
  `Changer…` dans les deux modales ; `#attachPickerModal` (`#attachPickerTitle`,
  `#attachPickerSubtitle`, `#attachPickerSearch`, `#attachPickerList`) et `#appFeedbackBar` +
  `#appFeedbackMessage` ajoutés avant `#coherenceModal`.
- `node --check` OK sur `state.js`, `map.js`, `modals.js`, `ui.js`.

### 9.4 Harnais de vérification des rendus (`node tests/test_v26_ui.js`)

Les deux harnais sont versionnés dans `tests/` ; chacun réoriente `__dirname` vers la racine du
dépôt (`test_v26_ui.js` en ligne 19, `test_v26_state.js` via sa constante `ROOT`) pour que les
lectures de sources restent valides quel que soit le répertoire courant — à conserver si un
déplacement est fait de nouveau.

`vm.createContext` sur un `globalThis` partagé (les `function`/`let` de script des quatre
fichiers chargés par `pvi.html` se retrouvent dans le même contexte, portées incluses) avec :

- `document` minimal : nœuds créés à la demande, `innerHTML` conservé en texte, `style` et
  `dataset` en objets distincts (sinon `Object.assign` écrase l'un par l'autre), vraie
  remontée `parentNode` pour `closest()`, `classList` branché sur la classe `dark` du stub
  `<html>` ; `documentElement`/`head`/`body` créés avant l'évaluation des fichiers ;
- timers **capturés** (`drainTimers`) : le debounce de 500 ms du rendu de cohérence est déclenché,
  pas attendu ; `fetch` **ne résout jamais** (OSRM et Nominatim neutres) ; `confirm` / `alert`
  espionnés ; `IntersectionObserver`, `matchMedia`, `canvas` bouchonnés ;
- `map.js` **non chargé** (il suppose Leaflet) : ses cinq points d'entrée sont neutralisés après
  l'évaluation de `state.js`, qui déclare déjà `let map` — `var map` dans le même contexte lève
  `SyntaxError` ;
- état de test : 3 secteurs, J+0→J+5, deux jambes, **étapes de jambe et points de journée
  entremêlés** sur J+2 (`getDayTour` renvoie 4 entrées dans l'ordre `attach.seq`), un bon plan
  sans rattachement, un hébergement par secteur ;
- rendu forcé en mode concepteur (`travelerMode = false`, `activeTab = 'planning'`) : la vue
  voyageur est masquée et `display:none` n'existe pas dans le stub.

Groupes : **A** rendus (Planning, banque, cohérence, voyageur) · **B** banque et sélecteur de
rattachement · **C** vue voyageur + alignement des distances · **D** actions
(`attachMove` / `attachToggle` / `attachDetach` / `universalAssign*` / `attachPicker*` /
`locateAndHighlightItem`) · **E** roadbook asynchrone · **F** `saveToLocalStorage` puis
`onupgradeneeded` (vrai `oldVersion: 1`) et paquet v1 sans empreinte · **G** contrats DOM ·
**G** contrats DOM · **G2** cohérence branchée (§9.6) · **H** non-régression complète après migration.

Résultats : `node tests/test_v26_state.js` **33/33**, `node tests/test_v26_ui.js` **39/39** (exit 0) à la
clôture du chantier v2.6 — le harnais UI est depuis passé à **44 cas / 1 178 lignes** (rubriques `E2`, `I`,
`J` des passes A1, §9.7 et §9.8).

### 9.6 Passe v3 — branchement du moteur de cohérence (constats A24 + A16)

Le moteur `scanCoherenceIssues` (`state.js:821-856`) était écrit et testé mais **aucun écran ne le
consommait**, et `checkCoherence()` ne tournait qu'en mode concepteur. La passe les branche tous les
deux, en séparant calcul et rendu dans `ui.js` :

| Élément | Emplacement | Rôle |
|---|---|---|
| `coherenceAlerts()` | `ui.js:1621-1683` | les 3 règles historiques, **sans DOM**, retournent `[{type, key, text, actions[]}]` ; termine par `coherenceEngineAlerts(alerts, totalDays)` (`1681`) |
| `coherenceEngineAlerts(alerts, totalDays)` | `ui.js:1690-1743` | lit `scanCoherenceIssues(appState)` **une fois** (`1691`) et mappe `orphans` (`1693-1709`), `outOfRange` (`1711-1723`), `offTrack` (`1725-1742`) |
| `coherenceRowClass` / `coherenceSlug` | `ui.js:1745-1753` / `1756-1758` | style d'une ligne (au lieu d'une concaténation de classes), id de bouton stable |
| `checkCoherence()` | `ui.js:1760-1806` | **rendu pur** : badge (`1763-1767`), liste en `createElement` / `innerText` / `addEventListener` (`1769-1805`), plus aucun `innerHTML` de donnée |
| appel dans `renderApp()` | `ui.js:383-385` | sorti de la branche `designer` : le badge est juste dans les deux modes |

Décisions prises à l'écriture, à respecter si on étend le panneau :

- **`issues.free` n'est pas une anomalie** : un point non rattaché est un état voulu (banque). Le
  mapper produirait une alerte par point de la banque. Seuls `orphans`, `outOfRange`, `offTrack`
  sortent.
- **Réparation uniquement par les gestes existants** : le bouton appelle `attachRepairNearest`
  (`modals.js:1532-1541`) → `applyAttachment` → `renderApp()`, qui recompte le badge — aucune écriture
  manuelle d'`attach` dans `ui.js` (RG-01, single writer). Le bouton n'est proposé que si
  `nearestLegForItem` renvoie une jambe **différente** de la jambe actuelle ; sinon on offre le
  sélecteur (`openAttachPicker`).
- **`outOfRange` propose deux actions** : « Ramener au jour J+n » (le dernier jour du voyage, jamais un
  jour inventé) et « Rendre libre » ; le voyage peut compter 0 jour, d'où le garde `totalDays > 0`.
- **Clés stables et uniques** (`orphan-<id>`, `range-<id>`, `offtrack-<id>`) : sans `key`, l'id de bouton
  `coherence-<anomalie>-<action>` collide et le premier bouton d'une ligne déclencherait l'action d'une
  autre.
- Coût : `nearestLegForItem` n'est appelé que pour les lignes déjà signalées, jamais pour toute la
  banque (sinon le constat A25 empire à chaque rendu).

Vérifications (`tests/test_v26_ui.js:862-921`, rubrique G2, 5 cas) : les trois classes du moteur
apparaissent avec leurs libellés et leur distance ; chaque ligne porte ≥ 1 action ; un clic sur le
bouton de l'orphelin appelle `applyAttachment` avec la cible attendue, fait disparaître la ligne et met
à jour le badge ; le rattachement hors plage est ramené dans le voyage ; le même jeu d'anomalies est
calculé en mode concepteur et en mode voyageur. Les 34 cas antérieurs restent verts sans modification,
dont le contrat DOM du panneau (`#alertBadge`, `#coherenceList`).

⚠️ Conséquence documentaire : `ui.js` passe de 2 010 à 2 134 lignes. Les références `ui.js:` de
`DOC_RETRO_CONCEPTION.md` valaient pour l'état précédent ; la zone cohérence/roadbook a été
re-vérifiée, les références entre `386` et `1610` portent **+2** (non reprises une à une) — voir
l'avertissement en tête de ce document.

### 9.5 Deux pièges « fichiers/fonctions vivants » relevés par le harnais

1. **`ui.planning.js` est un orphelin** : `pvi.html:741-750` ne charge que `state.js`, `map.js`,
   `modals.js`, `ui.js`. Ce fichier écrit encore dans `appState.dailyItineraries`
   (`ui.planning.js:192`, `:318`, `:348-350`) et n'a donc **aucun** effet à l'exécution. Le
   harnais vérifie l'absence de structures v1 uniquement sur les scripts **réellement chargés**
   (une liste codée en dur aurait masqué le problème) ; l'orphelin reste à supprimer ou à migrer
   séparément.
2. **Le « peigne » v1 est garé, pas supprimé** (`modals.js:869-965`) : `_v24PeigneSpotSansAppel`,
   `_v24PeigneBpSansAppel`, `selectSpotTarget`, `selectBpTarget` et leurs ids
   `spotTargetSearch`/`spotTargetDropdown`/`bpTargetSearch`/`bpTargetDropdown` ne correspondent
   plus à aucun nœud de `pvi.html`. `filterSpotTargetOptions` / `filterBpTargetOptions` sont
   conservés comme **shims** vers `openAttachPicker` ; toute fonction qui les rebrancherait
   lèverait une exception. Le harnais verrouille cet état : le bloc doit rester
   auto-contenu (aucune de ces mentions hors du bloc, ni dans `pvi.html`, `ui.js`, `state.js`)
   et les deux shims doivent continuer à déléguer.
   **Depuis la passe §9.9 : le bloc est supprimé** et le verrou inversé — le harnais interdit
   désormais sa réapparition, `openAttachPicker` restant seul point d'entrée du rattachement.


### 9.7 Passe A1 — vague 1 : une frontière de confiance dans le code (décembre 2026)

**Point de départ.** L'audit de A1 avait d'abord été chiffré à « 6 lignes à corriger » d'après la
documentation. En le rejouant sur le code courant, le chiffre est devenu **≈119 interpolations de
données dans ≈90 gabarits `innerHTML`**, réparties sur `ui.js` (roadbook, vue voyageur, structure,
planning, banque), `map.js` (cinq popups + cinq icônes) et `modals.js` (modales, sélecteur, dropdown
d'adresses). La correction a donc été ** sérialisée en vagues** ; cette vague 1 couvre tout ce qui est
affiché automatiquement, à l'exclusion du code mort et des modales de saisie.

**Ce qui a été posé.**

1. Onze primitives en fin de `state.js` (`1810-1939` au sortir de la vague), par **contexte** et non par champ :
   `esc` (texte et attribut entre guillemets), `safeHref` (`https:`/`http:`/`mailto:`/`tel:`, contrôle
   après retrait des espaces de contrôle — `java\tscript:` est refusé), `safeDataImg`
   (`data:image/…;base64,` seulement), `safeColor` (hexadécimal seulement, sinon repli annoncé),
   `finiteCoords` / `coordArg` / `coordPair` (deux nombres ou rien), `centerClickAttr` /
   `rowRevealClickAttr` (attribut `onclick` entier, vide si les coordonnées sont inutilisables),
   `jsArg` (argument de chaîne d'un gestionnaire en ligne), `safeFileToken` (fragment de nom de fichier) ;
   `intValue` et `dayIndex` s'ajouteront à la passe d'audit (§9.8) pour les deux valeurs d'état qui
   n'entraient dans aucun des contextes ci-dessus mais dans un `onclick` numérique ou un sélecteur CSS.
   Le bloc vit en **fin de fichier** : `state.js` est chargé en premier, ses fonctions sont donc vues des
   trois autres scripts, et cette position ne décale aucune ancre du document d'analyse.
2. Les cinq popups de `map.js` deviennent des **nœuds DOM** (`buildMarkerPopup`, `map.js:421-462`).
   `L.divIcon` reste une chaîne (contrainte Leaflet) mais ne reçoit plus que des constantes internes et
   deux nombres (`buildMarkerIcon`, `map.js:395-415`) : la surface d'injection disparaît au lieu d'être
   échappée. `addTripMarker` (`map.js:466-479`) saute le marqueur dont les coordonnées ne sont pas des
   nombres — un `NaN` importé faisait échouer tout `renderMapMarkers` et vidait la carte sans message
   (effet de bord de A5, corrigé ici).
3. Le roadbook (`ui.js:1867-2084`) garde sa chaîne — il est copié tel quel dans la fenêtre d'impression —
   mais deux fabricants concentrent les décisions : `roadbookUrlLine` (`ui.js:2157-2167`) et
   `roadbookImageBlock` (`ui.js:2170-2178`). Une URL refusée n'est pas supprimée en silence : la ligne
   devient « lien masqué (protocole non autorisé) » suivie de l'URL en texte ; une image refusée devient
   « Image non affichée (source non reconnue) ».
4. Les rendus automatiques (`renderTravelerUI`, `renderStructureUI`, `renderPlanningUI`,
   `renderAllSpotsUI`, frise, bandeaux) sont passés au lavage, y compris les trois sites du sélecteur de
   rattachement de `modals.js` et le dropdown « spot parent ».
5. `getGoogleMapsUrl` / `getGeoUrl` (`state.js:1136-1137`) ne concatènent plus `lat`/`lng` bruts : ils
   passent par `coordPair` et **renvoient une chaîne vide** sur coordonnée invalide. Une URL dont
   l'attribut `href` était construit à partir d'un champ texte pouvait en effet fermer le guillemet et
   poser un `onmouseover`.

**Le point qui a changé l'approche : `esc()` ne suffit pas dans un gestionnaire en ligne.**
`onclick="editSpot('${esc(id)}')"` semble protégé. Il ne l'est pas : le parseur HTML **décode** `&#39;`
en `'` avant de compiler le JavaScript de l'attribut, le guillemet referme donc la chaîne et le reste
s'exécute. D'où `jsArg()`, qui encode la valeur en JSON puis écrit chaque caractère sensible en séquence
`\uXXXX` — que seul le moteur JavaScript décode. C'est ce qui a motivé, pour les popups, le passage
 intégral au `createElement` (même leçon qu'en v3 pour le panneau de cohérence).

**Choix assumés et limites.**
`readableTextColor()` est maintenant appelé **sur la couleur lavée** et non sur la couleur brute : la
mesure de contraste porte sur ce qui est réellement affiché. Un marqueur sans coordonnées valides n'est
plus posé (aucun message à l'écran : à rattacher à A5). `formatMarkdownToHtml` échappe avant de convertir,
mais `help.html` reste injecté tel quel — fichier livré, même frontière de confiance que `pvi.html` :
A21 n'est donc que **partiellement** clos. Le code mort (`_v24PeigneSpotSansAppel`,
`_v24PeigneBpSansAppel`, `ui.planning.js`) garde ses schémas pré-A1 et reste le dernier vecteur de A1
tant qu'il n'est pas supprimé — la décision de purge (supprimer ou archiver) est laissée ouverte.
*(Note de la passe §9.9 : le peigne est depuis supprimé, avec ses copies de `search*Address` dans
`map.js` ; il ne reste que `ui.planning.js`, non chargé, en-tête « hors service ».)*

**Mesures.** `state.js` 1 809 → 1 939 lignes ; `ui.js` 2 134 → 2 192 ; `map.js` 370 → 479 ;
`modals.js` 1 848 → 1 863. Occurrences de `onclick=` dans les gabarits : 99 → 47 (les trois fabricants
de `state.js` portent le reste). Appels aux primitives de lavage : 258. Harnais UI : 939 → 1 149 lignes,
39 → 44 cas — rubriques `E2` (roadbook), `I` (carte, avec un stub Leaflet qui enregistre popups et
chaînes d'icônes) et `J` (état hostile rejoué sur tous les rendus). Re-exécutés le 2026-12-09 :
**77/77 verts** (33 + 44), `node --check` OK sur les quatre fichiers chargés.

**Conséquence documentaire.** Les ancres `ui.js:` au-delà de `1 610` prennent **+3**, celles de la tranche
`386`–`1 610` entre **+2** et **+5** ; dans `modals.js`, **+8** entre `808` et `1 264` et **+15** au-delà.
`DOC_RETRO_CONCEPTION.md` a été réaligé sur §1 (tailles), §5 (en-têtes), §7.10, §14, §15, §16, §17, §19,
§20 ; l'avertissement en tête du document énonce la règle pour les ancres non reprises.


### 9.8 Passe A1 — audit de la vague 1 : là où le contrôle ne regardait pas (même jour)

**Intention.** Vérifier que la vague 1 est bien complète, sans repartir des mêmes motifs. Trois balayages
nouveaux sur les quatre fichiers chargés :

1. les attributs tenus pour « mineurs » — `onchange` (deux `select` de la frise et du sélecteur de
   rattachement, `input type=color` de la modale zone), `title`, `value`, et les `style="…"` dont la valeur
   n'est pas une couleur ;
2. les exutoires HTML moins évidents — `insertAdjacentHTML`, `outerHTML`, `document.write` : **aucune
   occurrence** dans le projet, `innerHTML` reste le seul puits de chaîne, ce qui simplifie la frontière ;
3. les nœuds construits en `createElement` puis remplis par un champ d'état sans `esc()` — c'est là que le
   contrôle avait un angle mort, et non dans le code.

**L'angle mort du harnais.** `makeEl` ne mémorisait les éléments que par leur `id`, et `dumpDom` ne
parcourait que cette table. Tout gabarit `createElement` qui ne pose pas d'`id` sur ses enfants —
transparents, ou rattachés à un parent sans `id` — sortait du champ de la rubrique `J`. Le faux DOM retient
désormais **chaque** nœud créé (`allEls`) et le vidage parcourt l'arbre complet ; le test est plus
couvrant à données identiques, ce qui est le seul genre de raffinement qui ne peut pas faussement verdir.

**Deux brèches trouvées, et seulement deux.**

- **Libellé de jambe** (`ui.js:1227`, bandeau du Planning) : `transitLabel(transit)` est construit à partir
  des **noms des extrémités**, donc de données importées, et il était interpolé brut dans une bannière
  `innerHTML`, alors que tous ses voisins passaient par `esc()`. Le compteur de nuits (`nightCount`)
  entrait nu dans le même gabarit. Corrigé : `esc(transitLabel(transit))` + `intValue()` côté nuits.
- **Jour sélectionné** (`appState.currentSelectedDay`) : cette valeur d'état atterrissait dans un
  `onclick="openAttachPicker(dayCid('…'))"` **et** dans un sélecteur CSS `[data-day="…"]` (`ui.js:353`,
  `418`, `1307`). Une valeur écrite `'` + `); detachSpotFromDay(99, 'x` refermait le gestionnaire.
  Corrigé par une primitive dédiée `dayIndex()` (`state.js:1957`) qui renvoie un entier ou `0`, et au
  passage par le retour aux comparaisons strictes `t.day === curDay` au lieu des `==` tolérants.

**Ce qui s'est révélé faux positif** (à ne pas « corriger » deux fois) : les couleurs passées par
`safeColor()` dans un `style`, `getGoogleMapsUrl` dont les coordonnées sont lavées en amont, les classes
CSS issues de ternaires internes au code, les compteurs `for (let day = …)` dans un `data-day`, et les
`title` déjà portés par `esc()`.

**Mesures.** `state.js` 1 939 → **1 960** lignes, 11 → **13** primitives (`intValue`, `dayIndex`) ;
`ui.js` **2 192** (trois remplacements en place, aucun décalage) ; appels aux primitives, recomptés avec
une regex unique sur les quatre fichiers et **définitions déduites** : **251** — le chiffre de 258 annoncé
en §9.7 comptait aussi les lignes de déclaration. Harnais UI : 1 149 → **1 178** lignes, rubriques `E2`
`:709`, `I` `:987`, `J` `:1103` ; **44 cas**, dont de nouvelles assertions sur `currentSelectedDay`
hostile et sur la forme entière de chaque `dayCid` rendu. Re-exécutés le 2026-12-09 : **77/77 verts**
(33 + 44), `node --check` OK sur les quatre fichiers chargés.

**Leçon.** « Plus aucun `innerHTML` non échappé » ne se prouve pas en relisant les mêmes motifs. Les deux
trous restants n'étaient pas dans une catégorie oubliée du plan de lavage, mais dans un fichier **oublié du
contrôle automatique** — l'angle mort était le harnais, pas le code. Avant de déclarer une frontière de
confiance close, demander au test **ce qu'il ne voit pas**.



### 9.9 Passe « restauration puis purge » — une action muette et ce qu'elle traînait (2026-12-10)

**Leçon d'ouverture.** La modale des bornes (départ / arrivée) avait gardé son gabarit mais perdu
ses comportements, et **aucun cas de harnais ne testait `saveEndpoint`** : la régression était
invisible depuis plusieurs passes, alors même que §9.5 racontait l'histoire d'une édition « devenue
orpheline ». Un fichier qui s'ouvre n'est pas une fonction qui écrit.

**Rétabli (avec preuve).**
- `saveEndpoint()` — `modals.js:571` : le nom est `trim()`**é** et le nom vide est refusé ; le champ
  de coordonnée **vidé** est refusé *avant* `finiteCoords()` (`Number('')` vaut `0`, la borne partait
  donc en mer) ; les valeurs sont bornées à ±90 / ±180 puis arrondies à 6 décimales, la même
  granularité que le pointage carte ; en cas d'accord seulement viennent `invalidateRouteCache()`,
  `closeModal()`, `renderApp()`, `saveToLocalStorage()`.
- `startMapPickEndpoint()` — `map.js:110` : met le nom saisi de côté dans `endpointPickName` **avant**
  `closeModal()`, qui vidait le formulaire ; `onMapClick()` (`map.js:131`) reprend cette mise de côté,
  n'écrit **rien** si la coordonnée cliquée n'est pas finie, et `cancelMapPick()` l'oublie.
- `renderEndpointRow()` — `ui.js:654` : une borne sans coordonnées lisibles affiche une ligne propre,
  plus jamais `NaN` ou `undefined`.

**Purgé.** Les noms ci-dessous n'existent plus dans `pvi.html`, `state.js`, `map.js`, `modals.js`,
`ui.js` (le harnais le vérifie, commentaires exclus) :

| Supprimé | Nature |
|---|---|
| `getContainerItemIds`, `dayCidsWithItems` | primitives `state.js` remplacées par `getContainerSequence` / `attachedContainerIds` |
| `MIN_DELTA_E` | clé de `ZONE_PALETTE` jamais relue (le seuil réel est ailleurs) |
| `loadDemoData` | jeu de démonstration PROVENCE, plus aucun bouton ne l'appelait |
| `clearRouteCache` | simple alias de `invalidateRouteCache` |
| `toggleTransitNight` | écriture v1 de `customTransits` ; le vivant passe par la modale transit |
| `unassignSpot`, `unassignBonPlan` | alias de `attachDetach`, plus aucun appelant |
| le « peigne » v1 (`_v24Peigne*SansAppel`, `select*_Target`, `filter*TargetOptions` et leurs 8 ids) | bloc garé de §9.5, devenu ~100 lignes et 3 fabricants de HTML non échappé |
| 4 copies locales de `search*Address` dans `map.js` | **jamais exécutées** : `modals.js` est chargé après et les masquait ; seul le quatuor de `modals.js` court |
| le `<script>` de bascule de thème dans `pvi.html` | `updateThemeUI` / `toggleTheme` y étaient redéfinies puis écrasées par `ui.js` |
| l'appel à `updateMapTileLayer` | fonction **jamais définie** nulle part : le `typeof` garde-fou ne protégeait qu'un dead code |
| le bloc « Rattachement (lecture seule) » des modales spot / bon plan | `spotAttachLabel` affichait en permanence « Aucun rattachement » et `*AttachButton` n'avait **aucun** gestionnaire : bouton inerte |
| id `transitModalTitle` | jamais relu ; la modale transit est en édition seule |

`ui.planning.js` n'est **pas** supprimé (fichier suivi, documenté) : il reçoit un en-tête « HORS
SERVICE » nommant les deux fonctions qu'il appelle et qui n'existent plus, pour qu'on ne le
réincline pas en croyant le ressusciter.

**Garde-fous ajoutés** (harnais UI : 44 → **52 cas**, `tests/test_v26_ui.js` 1 178 → 1 374 lignes) :
`saveEndpoint` (écrit / refuse / invalide le cache / referme), le pointage carte d'une borne (nom
survivant, coordonnée injouable jetée), une rubrique « Purge » qui interdit le retour des noms
supprimés **et** la redéfinition des `search*Address` dans `map.js`, et surtout un test statique de
**chaque `onclick` fabriqué par un gabarit JS** : `pvi.html` était déjà vérifié, les 90 gestionnaires
construits dans les chaînes de `ui.js` / `modals.js` ne l'étaient pas — c'est exactement la classe de
régression que la purge pouvait produire.

**Mesures** (début de passe → fin, purge comprise) : `pvi.html` 753 → **717**, `state.js` 1 962 →
**1 913**, `map.js` 481 → **392**, `modals.js` 1 881 → **1 775**, `ui.js` 2 240 → **2 215**, soit
**−305 lignes** pour le build chargé. Harnais : **33/33** (`state.js`) et **52/52** (rendus),
`node --check` OK sur les quatre fichiers chargés.

**Effet de bord sur A1.** La vague 1 laissait « le code mort comme dernier vecteur » (§9.7) : le
peigne garé fabriquait du `innerHTML` avec des libellés non échappés, et les copies de `map.js`
aussi. En les supprimant, **le dernier vecteur A1 du build chargé disparaît sans réécriture** — il
ne reste que `ui.planning.js`, hors service et non chargé.

**Ancres.** Les suppressions retirent 49 lignes à `state.js` (décalage **−49** au-delà de `273`,
**−52** au-delà de `896`), 89 à `map.js` (après `168`), 106 à `modals.js` (−4 après `178`,
−94 après `883`) et 25 à `ui.js` (après `2172`) ; `pvi.html` perd 36 lignes (−28 après `434`,
−4 après `566`). Les citations `fichier:ligne` antérieures à la passe ne sont donc plus justes :
remonter au texte plutôt qu'au numéro.

