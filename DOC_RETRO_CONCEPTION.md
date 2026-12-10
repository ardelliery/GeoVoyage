# DOC_RETRO_CONCEPTION — GeoVoyage v2.6 (analyse technique rétro-conçue)

> Document de **rétro-conception** : il décrit l'architecture, le modèle de données et les
> mécanismes internes **tels qu'ils existent dans le code**, sans modifier celui-ci.
> Date d'analyse : décembre 2026 · **Révision v2.6** : re-baseline sur le code courant — modèle
> d'attachement unique (`attach`), schéma v2 + migration IndexedDB v1→v2, sélecteur de rattachement
> `attachPicker`, tournées fusionnées, harnais de tests headless, import/export robustes. Registres
> §16-§20 réalignés ligne à ligne sur le dépôt : **31 constats** (A2, A16, A22, A24 et A31 clos, A1 fermé
> sur tout le code chargé par la vague 1 de lavage), index
> d'amorçage et table des constantes re-vérifiés, code mort signalé (`updateMapTileLayer`,
> `MIN_DELTA_E`, règle des 200 km), `dayMaxSpots` et la limite d'upload retirés faute d'existence.
> **Passe v3 (A24 + A16)** : le moteur `scanCoherenceIssues` est branché à l'écran (`coherenceEngineAlerts`
> `ui.js:1693-1746`, renderer `checkCoherence` `1763-1809`) avec une action corrective par ligne, et
> `checkCoherence()` s'exécute dans les **deux** modes (`ui.js:383-385`) ; `attachRepairNearest` quitte
> donc la liste du code mort.
> **Passe A1 — vague 1 (décembre 2026)** : une **frontière de confiance** existe désormais dans le code.
> Les primitives de lavage vivent en fin de `state.js` (`1810-1960` : `esc`, `safeHref`, `safeDataImg`,
> `safeColor`, `finiteCoords`, `coordArg`, `coordPair`, `centerClickAttr`, `rowRevealClickAttr`, `jsArg`,
> `safeFileToken`, `intValue`, `dayIndex`), les popups de carte se construisent en `createElement`
> (`map.js:383-479`) et le roadbook comme les rendus automatiques de `ui.js` sont échappés à la source.
> Une **passe d'audit** a balayé ensuite les surfaces que la première sweep ne regardait pas (attributs
> autres que `onclick`/`href`/`src`/`style`, nœuds créés sans `id` et donc absents du vidage de test) :
> deux trous restants ont été trouvés et fermés — libellé de jambe (`ui.js:1227`, `esc(transitLabel(…))`)
> et jour sélectionné, donnée d'état qui entrait dans un `onclick` et un sélecteur CSS (`ui.js:353`,
> `418`, `1307` via `dayIndex`). **A1 est clos pour tout ce que l'application affiche** ; restent ouverts
> le code mort (A10, A15, A28) et le fichier `help.html` injecté tel quel (A21, réduit à sa branche non-HTML).
> **Passe « restauration puis purge » (2026-12-10)** : l'édition des bornes, muette depuis plusieurs
> passes, est rétablie et prouvée (`saveEndpoint` validé, nom conservé au pointage carte,
> `renderEndpointRow` sans `NaN`) ; **305 lignes de code mort sortent du build** — peigne v1 et ses ids,
> quatre copies de `search*Address` dans `map.js` (jamais exécutées, masquées par `modals.js`), le
> `<script>` de thème inline de `pvi.html`, l'appel à `updateMapTileLayer` (fonction **jamais définie** :
> A27 fermé), les alias `clearRouteCache` / `unassignSpot` / `unassignBonPlan` / `toggleTransitNight` /
> `loadDemoData` / `getContainerItemIds` / `dayCidsWithItems`, et le bloc inerte « Rattachement (lecture
> seule) » des modales spot et bon plan. `ui.planning.js` (A10) reste en dépôt, marqué « HORS SERVICE » :
> il appelle deux fonctions supprimées. **A1 est clos pour tout le code chargé, dernier vecteur mort
> compris** ; restent A21 (`help.html` injecté tel quel) et A28 (`ui.planning.js`, non chargé).
> ⚠️ **Règle d'ancres, reprise le 2026-12-10.** La purge retranche des lignes partout : `state.js`
> **−49** au-delà de `273` (et **−52** au-delà de `896`), `map.js` **−89** au-delà de `168`, `modals.js`
> **−4** au-delà de `178` puis **−94** au-delà de `883`, `ui.js` **−25** au-delà de `2172`, `pvi.html`
> **−28** au-delà de `434` et **−4** au-delà de `566`. Les décalages annoncés par les passes A1
> (+3, +8, +15, +10) sont **sans objet** — le solde net est négatif. Un numéro de ligne antérieur au
> 2026-12-09 ne se corrige plus par addition : revenir au texte ou au nom de fonction.
> Tailles après passe : `pvi.html` **717**, `state.js` **1 951**, `map.js` **392**, `modals.js`
> **1 792**, `ui.js` **2 215** ; harnais `test_v26_state.js` **489** lignes / **36** cas,
> `test_v26_ui.js` **1 455** lignes / **53** cas — **89/89 verts** le 2026-12-10, `node --check` OK
> sur les quatre fichiers chargés. Vague **A3** (gate de confirmation à l'import) : **+38** à `state.js`
> à partir de `896`, **+17** à `modals.js` à partir de `1709`, **+81** au harnais UI à partir de `798`.
> Les ancres placées avant l'un de ces trois seuils restent valides ; après, on reprend au texte.
> §1 (taille, modales, tests), §16 (A10, A15, A27) et §20 (item **12**) ont été re-vérifiés ligne à ligne ;
> **§6.1 et §6.2 le sont aussi depuis la vague A3** (tous les numéros `state.js` / `ui.js` / `map.js` /
> `modals.js` de ces deux sections ont été repris au texte, et le total de sauvegardes est passé de
> « 31 sites » à **28** — la purge avait retiré `loadDemoData` et deux garde-fous `typeof`).
> Ailleurs, la dérive résiduelle mesurée sur les ancres `state.js` non reprises est régulière et faible :
> **−6** autour de `600-640`, **−8** de `958` à `1050` (fonctions `haversineDistanceKm`,
> `getZoneAnchorPoint` `972-1017`, `getNearestZoneInfo` `1019-1042`), **−9** au-delà de `1400`
> (`getTransits` `1475-1531`, `fetchOsrmRoute` `1690-1730`, `invalidateRouteCache` `1743-1748`,
> `getEffectiveDistanceAndDuration` `1750-1770`, `getSegmentOsrmData` `1772-1800`, primitives
> d'échappement `1817-1951`). Un lecteur qui rebondit sur une de ces ancres peut donc retirer 6 à 9
> lignes ; le nom de fonction reste, lui, exact.
> Périmètre : `pvi.html`, `state.js`, `map.js`, `modals.js`, `ui.js`, `ui.planning.js`, `pvi.css`,
> `help.html`, `prompt.txt`, `tests/`.

## Sommaire

| Bloc | Sections |
|---|---|
| Méthode & synthèse | 0, 1 |
| Architecture | 2 (style, amorçage, PWA, dépendances), 3 (modules, duplications, manques) |
| Données | 4 (modèle **v2.6**, entités, invariants), 5 (contrats `.pvi` / `prompt.txt`), 6 (IndexedDB v2 + migration, sauvegardes) |
| Métier | 7 (calendrier, soleil, ancres, **rattachement `attach` / tournées**, distances), 8 (OSRM / Nominatim / tuiles) |
| Interface | 9 (rendu & complexité), 10 (machines à états), 11 (modales & formulaires), 12 (photos & EXIF), 14 (cohérence), 15 (roadbook) |
| Algorithmes | 13 (clustering, palette) |
| Recul | 16 (qualité/tests), 17 (registre des constats), 18 (intention), 19 (index d'entrée), 20 (constantes), 21 (documents liés), 22 (limites), Conclusion |

## 0. Méthode et conventions

- Lecture du code **par blocs de 150-200 lignes**, chaque affirmation rattachée à une référence
  `fichier:ligne` vérifiée par recherche textuelle.
- Trois niveaux de confiance : ✅ **confirmé** (lu et/ou exécuté) · 🟡 **inféré** (indices
  concordants) · ⚠️ **à confirmer** (hypothèse non testée à l'exécution).
- Les anomalies sont **constatées et documentées**, jamais corrigées ici (§17 les priorise). L'historique
  des correctifs déjà appliqués vit dans **`DOC_REVERSE.md`** (couleur des zones §1-8, frise collante
  §9), référencé au §21.
- Documentation produite **externe** au code source : aucun gros bloc de commentaire injecté.

## 1. Synthèse technique

| Mesure | Valeur | Source |
|---|---|---|
| Fichiers JS applicatifs | 5 dont **1 non chargé** (`ui.planning.js`) | `pvi.html:705-715` |
| Lignes de JS applicatif | 6 729 dont **6 350 chargées** (état 1 951 · modales 1 792 · UI 2 215 · carte 392 · planning mort 379) | comptage |
| Fonctions déclarées | **232** (220 chargées : `state.js` 107, `modals.js` 66, `ui.js` 37, `map.js` 10 + 12 dans `ui.planning.js`) | grep `^(async )?function` |
| Modales | **11** : `zone` 287, `endpoint` 310, `transit` 346, `spot` 409, `hotel` 477, `bonPlan` 539, `clustering` 597, **`attachPicker` 619 (v2.6)**, `coherence` 643, `roadbook` 653, `help` 673 | `pvi.html` |
| Handlers inline | 46 `onclick=` dans `pvi.html` + 44 dans les gabarits (`ui.js` 39, `modals.js` 3, `state.js` 2, `map.js` **0** depuis la vague 1 de A1) — les deux sont vérifiés par le harnais | comptage |
| Réassignations `innerHTML` | 79 sur code chargé (`ui.js` 50, `modals.js` 27, `map.js` 1, `state.js` 1) | comptage |
| Dialogues natifs | 14 × `alert(`, 7 × `confirm(` | `modals.js` 14/6 (dont le gate d'import A3, `1719`), `state.js` 0/1 |
| Accès à l'état par le DOM | 256 `getElementById` (`modals.js` 176, `ui.js` 50, `map.js` 25, `state.js` 5) | comptage |
| Garde-fous `typeof fn === 'function'` | 31 (`ui.js` 15, `modals.js` 14, `map.js` 2) | comptage |
| Accessibilité | **0** `aria-*`, 0 `role`, 0 `alt`, 0 `tabindex`, 43 `<label>` sans `for` | `pvi.html` |
| Build / paquets / lint / CI | **aucun** (`package.json` absent de la racine) | racine du dossier |
| Tests automatisés | **2 harnais Node versionnés** : `tests/test_v26_state.js` (489 lignes, 36 cas) + `tests/test_v26_ui.js` (1 455 lignes, 53 cas) → 89/89 verts | re-exécution du 2026-12-10 (`node tests/…`) |
| Journaux de debug résiduels | 43 × `console.log` sur code chargé (`modals.js` 23, `map.js` 14, `state.js` 6, `ui.js` 0) | comptage |

**Nature du produit** : application web « 1 page + 4 scripts », sans serveur, sans framework, sans
authentification, conçue pour un usage **local** (titre réel : « GeoVoyage - Planificateur & Viewer
Offline Bi-Mode », `pvi.html:6`), persistée en **IndexedDB** et échangeable en archive **`.pvi`** (ZIP
**ou** JSON plat depuis la v2.6).

## 2. Architecture générale

### 2.1 Style architectural

Monolithe procédural à **état global unique** (`appState`) et **rendu impératif par ré-impression
totale** : chaque action mute l'objet global, `renderApp()` recrée tout le HTML des panneaux, puis la
persistance est déclenchée. Ni composant, ni observateur, ni diff DOM.

```
pvi.html  (structure + 46 onclick inline + 11 modales)
   ├── state.js    état global, IndexedDB v2 + migration, rattachements `attach`, calendrier,
   │               géométrie des jambes, cohérence, retour utilisateur, palette couleurs
   ├── map.js      Leaflet : marqueurs, polyligne, cadrage, géocodage Nominatim, pointage carte
   ├── modals.js   cycle des 11 modales, sélecteur de rattachement, clustering, photos, .pvi
   └── ui.js       rendu panneaux/timeline, modes, alertes de cohérence, OSRM, roadbook, thème
        ▲ appels croisés dans les DEUX sens : couplage par nom global, jamais par import
```

- **Visibilité** : toutes les fonctions sont globales, donc appelables depuis le HTML ; la dépendance
  est **nominale et non vérifiée** — renommer une fonction casse silencieusement les `onclick`.
- **Garde-fous défensifs** : `if (typeof fn === 'function')` répété **33 fois** (`ui.js` 16 sites,
  `modals.js` 15, `map.js` 2) — trace de contrats de chargement fragiles : un
  `invalidateRouteCache` absent ne fait pas échouer l'enregistrement, il est silencieusement ignoré.
- **Ordre de chargement significatif** : `state.js` (4 `<script>` en `pvi.html:741-750`, ordre
  `state → map → modals → ui`) doit précéder les autres (lecture immédiate d'`appState`,
  `haversineDistanceKm`, `getTotalDays`) **et** `modals.js` est chargé après `map.js`, ce qui masque
  quatre fonctions homonymes de `map.js` (§3.1, constat A15).
- **Constantes globales non protégées** : `map`, `mapMarkers`, `routePolyline`, `mapPickMode`,
  `shouldFitBoundsOnce` (`state.js:57-61`) sont réassignées par `map.js`/`ui.js`/`modals.js` sans
  encapsulation ; s'y ajoutent `LAST_MIGRATION` (`state.js:70`) et `appFeedbackTimer`
  (`state.js:861`), tous deux mutés à distance.

### 2.2 Séquence de démarrage (`ui.js:119-244`, point d'entrée unique)

| # | Étape | Réf. | Commentaire |
|---|---|---|---|
| 1 | `updateThemeUI()` | `ui.js:120` | icône lune/soleil selon la classe `dark` de `<html>` |
| 2 | `await loadFromLocalStorage()` | `ui.js:121` → `state.js:147` | ouvre la base (`openGeoVoyageDb`, `state.js:78`) : **la migration v1→v2 s'exécute dans `onupgradeneeded`** (`state.js:93-119`) si `oldVersion < 2`, puis l'état lu passe par `normalizeState` (`state.js:614`) qui met à plat le schéma et complète les champs manquants |
| 3 | câblage nom du voyage + date pivot | `ui.js:123-141` | `input` → save ; changement de pivot → `invalidateRouteCache()` + `renderApp()` |
| 4 | `L.map('map')` + couche tuiles OSM | `ui.js:149-152` | vue initiale sur l'ancre de la 1re zone, sinon 48.591/2.217, zoom 7 |
| 5 | `map.on('click', onMapClick)` | `ui.js:154` | unique écouteur de clic, dispatché selon `mapPickMode` |
| 6 | écouteur global de fermeture des dropdowns | `ui.js:156-160` | **ne reste que** l'autocomplétion « parent de spot » (`spotParentSearch`) : les deux peignes de rattachement v1 ont été retirés de la page (v2.6) |
| 7 | boutons roadbook | `ui.js:162-183` | l'ouverture **attend l'OSRM** (`await generateRoadbookContent()`) avant d'afficher |
| 8 | `recalculateOsrmBtn` → `recalculateOsrmRoutes` | `ui.js:185-188`, `ui.js:9-33` | `disabled` + sablier + texte « Calcul... » pendant le calcul |
| 9 | `switchViewMode` puis `switchLeftTab` | `ui.js:190-191` | restauration des préférences persistées |
| 10 | ré-application de `mapFocusMode` si vrai | `ui.js:192-195` | normalise l'état « Plein écran » au chargement |
| 11 | `renderApp()` | `ui.js:196` | premier rendu complet |
| 12 | **`consumeMigrationReport()` → `showAppFeedback()`** | `ui.js:198-206` | **nouveauté v2.6** : si la base a migré, le résumé de conversion (`summarizeMigrationReport`, `state.js:582`) est affiché **une seule fois** dans la barre `#appFeedbackBar`, échappé par `escAttachHtml` |
| 13 | `enrichTripWithOsrmRoutes().then()` | `ui.js:208-214` | **recalcul OSRM automatique au démarrage**, sans demande utilisateur, puis `isCacheStale = false` + re-render |
| 14 | `setTimeout` 300 ms : `invalidateSize` + `renderMapMarkers()` | `ui.js:216-222` | correction de dimension + cadrage `fitBounds` unique |
| 15 | **auto-save toutes les 5 s** + save sur `beforeunload` | `ui.js:227-243` | filet de sécurité parallèlement aux sauvegardes transactionnelles |

### 2.3 PWA annoncée, fichiers absents

- `state.js:6-12` enregistre `sw.js` ; `pvi.html:9` déclare `manifest.json`.
- ✅ **Les deux fichiers sont absents du dossier** (`Get-ChildItem` de la racine, re-vérifié le
  2026-12-08 : ni `sw.js` ni `manifest.json`). L'échec est **avalé** par `.catch` (`state.js:8-10`) :
  aucun message, aucune trace visible. Le « offline » du titre repose donc uniquement sur le cache
  HTTP du navigateur + IndexedDB. La v2.6 n'a pas touché ce point (constat A12 inchangé).

### 2.4 Dépendances externes

CDN référencés (`pvi.html:15`, `40`, `43`, `46`, `49`, `52`) : Tailwind Play CDN, Leaflet 1.9.4
(CSS + JS), Font Awesome 6.4.0, exif-js (jsdelivr), JSZip 3.10.1, `pvi.css` local. **Des copies
locales exactes sont déjà dans le dossier** (`cdn.tailwindcss.com_3.4.17.js`, `leaflet.js`,
`leaflet.css`, `all.min.css`, `exif-js.js`, `jszip.min.js`) **mais aucune n'est référencée** 🟡 →
basculer les `<script src>` vers les fichiers locaux est la correction offline à moindre coût.

## 3. Cartographie des modules

| Fichier | Rôle | Lignes | Fonctions | Dépend de | Dépendances sortantes |
|---|---|---|---|---|---|
| `state.js` | « noyau métier » : état + **schéma v2**, IndexedDB v2 et **migration v1→v2**, **primitives `attach`** (lecture/écriture/remap), calendrier, géométrie des jambes, cohérence, **retour utilisateur**, distances, cache OSRM, palette couleurs, URLs externes | 1 809 | 94 | DOM (`recalculateOsrmBtn`, `#appFeedbackBar`, `#appFeedbackMessage`) | — |
| `map.js` | restitution cartographique + interactions carte + géocodage aller/retour + pointage de coordonnées | 370 | 11 | `appState`, `calculateDayRoute`, `getZoneAnchorPoint`, `invalidateRouteCache`, `cleanOrphanTransitsAndTargets`, `attachLabel`, `quickAdd`→modales | Leaflet, Nominatim |
| `modals.js` | formulaires : ouverture/pré-remplissage/sauvegarde, **sélecteur de rattachement `attachPicker`**, clustering, photos EXIF/resize, import-export `.pvi` **v2**, rendu de l'aide | 1 848 | 74 | `appState`, `getTransits`, `deltaToDateStr`, `setAttachment`/**`applyAttachment`**, `renderApp`, `saveToLocalStorage`, `invalidateRouteCache`, `esc*` local | Nominatim, JSZip, EXIF, `formatMarkdownToHtml` |
| `ui.js` | mise en scène : 4 zones de rendu, timeline collante, modes, onglets, thème, alertes de cohérence (`coherenceAlerts` + `checkCoherence`), OSRM, roadbook imprimable | 2 134 | 35 | tout ce qui précède (`getDayTour`, `getTransits`, `legPositionsSnapshot`, `reportLegRemap`) | `renderMapMarkers`, `fetchOsrmRoute`, modales |
| `ui.planning.js` | **version antérieure** du rendu « Planning par jour » ; écrit encore dans `dailyItineraries` (`:192`, `:318`, `:348-350`), **champ supprimé du schéma v2** | 373 | 12 | — | **jamais chargé** (`pvi.html:741-750` ne le référence pas) |

### 3.1 Redondances et duplications constatées

| Doublon | Références | Nature |
|---|---|---|
| Rendu du planning jour | `ui.js:1302 renderPlanningUI` (chargé) vs `ui.planning.js:5 renderPlanningByDay` (mort) | 373 lignes mortes, risque de correction du mauvais fichier |
| Détachement d'un spot / bon plan du jour | `ui.js:1203`, `ui.js:1205` vs `ui.planning.js:190`, `ui.planning.js:198` | 2 paires de définitions homonymes (la seconde écrasera la première si le fichier est chargé) — et les versions `ui.planning.js` écriraient un champ qui n'existe plus |
| Recherche d'adresse Nominatim | `modals.js:967 searchSpotAddress`, `1040 searchHotelAddress`, `1113 searchBpAddress`, `1186 searchEndpointAddress` | ~55 lignes × 4, même requête `fetch`, mêmes `slice(0, 5)`, diffèrent par les ids de champs |
| Application d'une adresse résolue | `modals.js:1021`, `1094`, `1167`, `1240` (`apply*Address`) | ~4 × 20 lignes quasi identiques, diffèrent seulement par les ids de champs |
| Recherche d'adresse (Nominatim) | `map.js:157-246` : `searchEndpointAddress`, `searchSpotAddress`, `searchHotelAddress`, `searchBpAddress` — **les mêmes noms** redéfinis `modals.js:967-1263` (+ 4 `apply*Address`) | `modals.js` étant chargé après `map.js` (`pvi.html:744-747`), les versions `map.js` sont **inaccessibles** (masquées) et dépourvues de `try/catch` : code mort + piège de maintenance majeur 🟠 |
| Affectation universelle d'un point | `modals.js:171 universalAssignSpot` vs `550 universalAssignBonPlan` | **réduites à des délégations** (v2.6) : les deux décodent la valeur `transit:<id>` puis appellent `applyAttachment` — la syntaxe de cible reste dupliquée, l'écriture non |
| Bloc « peigne » v1 garé | `modals.js:869-965` (`_v24PeigneSpotSansAppel`, `_v24PeigneBpSansAppel`, `selectSpotTarget`, `selectBpTarget`) | ~100 lignes sans appelant, verrouillées par le harnais `tests/test_v26_ui.js` ; `filterSpotTargetOptions` (`865`) et `filterBpTargetOptions` (`916`) subsistent comme **shims** vers `openAttachPicker` |
| Helpers couleur & dates | `state.js:1068-1143`, `1253-1279` | utilisés par `ui.js` et `modals.js` via le global |
| Bascule de thème | `pvi.html:713-738` (script inline : `updateThemeUI` `714-724`, `toggleTheme` `726-735`) vs `ui.js:68-84` (mêmes noms) | `ui.js` étant chargé en dernier (`pvi.html:750`), **la copie inline est morte** : celle de `ui.js` s'exécute seule. Les deux copies appellent de surcroît `updateMapTileLayer()`, qui n'est définie nulle part (A13) |

### 3.2 Ce qui manque structurellement

- Aucune couche de **validation d'entrée** centralisée (`saveSpot` accepte `parseFloat` → `NaN`,
  `modals.js:97-98`, sans contrôle) ;
- ✅ **Écart résorbé en v2.6** : il existe désormais un **schéma versionné** (`STATE_SCHEMA_VERSION = 2`,
  `state.js:24`) et une **migration explicite** (`migrateStateV1ToV2`, `state.js:592`) exécutée dans la
  transaction `versionchange` (`state.js:93-119`) ; la complétion au chargement (`normalizeState`,
  `state.js:614`) reste le filet pour les champs manquants ;
- Un échappement HTML **partiel** : `escAttachHtml` (`modals.js:1264`) est appliqué au sélecteur de
  rattachement, aux badges de rattachement (`ui.js:1281`, `1486`, `1560`) et aux messages de retour —
  **pas** au roadbook, ni aux cartes des panneaux, ni aux popups Leaflet (§15, constat A1) ;
- Aucun **gestionnaire d'erreur** métier : les échecs se traduisent par `console.error` + `alert`,
  sauf à l'import `.pvi` qui mappe une cause par étape (`PVI_IMPORT_CAUSES`, `modals.js:1590-1597`).

## 4. Modèle de données

### 4.1 `appState` — objet racine (`state.js:26-55`, schéma **v2**)

| Champ | Type | Défaut | Rôle |
|---|---|---|---|
| `schemaVersion` | int | `2` (`STATE_SCHEMA_VERSION`, `state.js:24`) | version du schéma persisté ; **posée par `normalizeState`** (`state.js:633`) et lue à l'import (`modals.js:1726`) |
| `viewMode` | `'designer'｜'traveler'` | `designer` | mode bi-modal |
| `name` | string | `Mon Voyage GeoVoyage` | titre + nom de fichier `.pvi` |
| `pivotDate` | `YYYY-MM-DD` | `2025-11-22` | ancrage de **J+0** ; tout le calendrier en découle |
| `currentSelectedDay` | int ≥ 0 | `0` | jour actif (frise, voyageur, planning) |
| `activeTab` | `structure｜planning｜allspots` | `structure` | onglet gauche |
| `departurePoint` / `arrivalPoint` | `{name,lat,lng}` | Ollainville (48.591/2.217) / « Arrivée » (43.8333/5.7833, Manosque) | extrémités du voyage, alignées sur le jeu de démo |
| `zones` | `Zone[]` | 1 zone | **secteurs chronologiques** : l'ordre du tableau **est** l'ordre du parcours |
| `hotels` | `Hotel[]` | 1 hôtel | hébergements rattachés à une zone, porteurs des nuits |
| `spots` | `Spot[]` | 1 spot | points d'intérêt, porteurs d'**un** `attach` (ou `null`) |
| `bonsPlans` | `BonPlan[]` | 2 | adresses utiles, même structure d'`attach` |
| `customTransits` | `CustomTransit[]` (le code tolère un objet via `Object.values`, `state.js:625`, `990-992`) | `[]` | **surcouches** éditables des transits |
| `mapFocusMode` | bool | `false` | mode « Plein écran » |
| `isCacheStale` | bool | `true` à la normalisation (`state.js:629`) | distances possiblement périmées |
| `routeCache` | `{ [clé]: OsrmRoute }` | `{}` | résultats OSRM (exclu de l'export) |
| `migration` *(facultatif)* | `{from,to,at,backupKey,legacy}` | absent | **empreinte de conversion v1→v2** écrite par `migrateStateV1ToV2` (`state.js:603-609`), gardée comme preuve de migration |

🔻 **Champs supprimés en v2.6** : `spots[].target`, `bonsPlans[].target`, `dailyItineraries`,
`dailyBonsPlans`, `transitSpotOrder`. Le harnais `tests/test_v26_ui.js` (groupe H) vérifie qu'aucun
script **réellement chargé** n'y recourt encore ; seul l'orphelin `ui.planning.js` en écrit encore.

Tous ces champs sont persistés (un seul enregistrement IndexedDB, §6).

### 4.1bis Contrat `attach` — représentation unique du rattachement (v2.6)

```
attach = { kind: 'day'|'transit', ref: cid, leg: transitId|null, seq: Number, orphan?: true }
   kind : nature du conteneur  (ATTACH_KIND, state.js:207)
   ref  : identifiant canonique du conteneur — 'day:3'  (dayCid, state.js:210)
          ou un identifiant de trajet — 'transit_z1_z2'
   leg  : trajet de rattachement, transportable par POSITION de jambe — null pour une journée
   seq  : position explicite dans la tournée du conteneur (sinon ordre de déclaration)
   orphan : vrai quand le trajet visé n'existe plus — constat réparable, jamais effacé
attach === null  ⇔  point libre (il reste dans la banque)
```

| Facette | Fonctions | Réf. (`state.js`) |
|---|---|---|
| Lecture normalisée | `getAttachment` · `cidOfItem` · `isItemAttached` · `forEachItem` · `findItem` | `231-245` |
| Validité d'un conteneur | `isValidCid` (journée dans l'intervalle du voyage **ou** trajet existant) | `246-257` |
| Tournée d'un conteneur | `getContainerSequence` (tri par `seq`, sinon ordre de déclaration) · `getContainerItemIds` · `resequenceContainer` | `258-290` |
| **Écriture unique** | `setAttachment` (refuse un conteneur invalide, renumère les deux tournées touchées) · `removeAttachment` · `moveAttachment` · `toggleAttachmentContainer` | `291-369` |
| Tournée du jour | `getLegsForDay` + `getDayTour` (étapes de jambe **puis** points de journée : une liste, une numérotation, une somme) | `370-390` |
| Libellés | `transitLabel` · `getContainerLabel` · `attachLabel` | `393-413` |
| Migration | `hasLegacyAttachments` · `buildLegacyIndexes` · `resolveDayCollision` · `buildSyntheticAttach` · `normalizeAttachments` · `summarizeMigrationReport` · `migrateStateV1ToV2` | `421-611` |
| Transport du rattachement | `getLegPosition` · `legPositionsSnapshot` · `remapAttachmentsByLegPosition` · `nearestLegForItem` | `720-808` |
| Types d'item | `ITEM_TYPE = {SPOT, BONPLAN}` (`208`) — un spot et un bon plan sont traités par les mêmes primitives | `207-208` |

### 4.2 Entités

| Entité | Champs écrits | Id | Validations |
|---|---|---|---|
| `Zone` | `id, name, desc, color` (`saveZone`, `modals.js:397`) | `zone_<Date.now()>` | aucune (nom vide accepté) |
| `Hotel` | `id, name, lat, lng, nights, zoneId, desc, url, radiusKm` (`saveHotel`, `modals.js:234-278`) | `hotel_<ts>` | **zone obligatoire** (`modals.js:246-249`) ; `nights` défaut 1 (`240`) ; `radiusKm` défaut **50** (`244`) |
| `Spot` | `id, name, lat, lng, desc, url, parentId, imageBase64, attach` (`saveSpot`, `modals.js:93-146`) | `spot_<ts>` (`modals.js:124`) | aucune ; `lat/lng` peuvent rester `NaN` (`97-98`) ; **`attach` n'est jamais touché par l'enregistrement** (`modals.js:137`) |
| `BonPlan` | `id, title, lat, lng, category, desc, url, attach` (`saveBonPlan`, `modals.js:487-531`) | `bp_<ts>` | aucune ; même règle d'invisibilité du rattachement (`modals.js:518`) |
| `CustomTransit` | `id, name, mode, desc, isNightTransit, nightCount, fromPoint, toPoint` (`saveTransit`, `modals.js:651-695`) | **imposé** par la convention de transit | `fromPoint`/`toPoint` passent à `0/0` si un nom est saisi sans coordonnée (`modals.js:668-676`) ; `customTransits` repassé en tableau (`678-680`) |
| `AttachCandidate` *(volant)* | `{item, type, distanceKm}`, trié puis regroupé « ici / ≤ 60 km / ailleurs » | id de l'entité | construit à la volée par `renderAttachPicker` (`modals.js:1420-1432`), **jamais persisté** |
| Entrée `routeCache` | `{distanceKm, durationMin, legs[], alternatives[]}` (`state.js:1722-1733`) | clé = `transit.id` **ou** `day_<n>` (`ui.js:1828`, `ui.js:1849`) | — |

### 4.3 Relations et invariants

```
Zone (ordre = parcours) 1 ── n Hotel (nights, radiusKm) ──> calendrier de la zone
     └── trajet i→i+1 ── n Spot/BonPlan  via attach{kind:'transit', ref, leg}
Journée J+n             ── n Spot/BonPlan  via attach{kind:'day', ref:'day:n'}
Spot.parentId ──> Spot          (hiérarchie « sous-spot », non transitive)
Hotel.zoneId  ──> Zone          (seule vraie clé étrangère du modèle)
```

| Invariant | Tenue | Mécanisme / faille |
|---|---|---|
| Un point porte **au plus un** rattachement | ✅ **forte** (v2.6) | la structure ne permet que cela : `attach` est un objet unique ; `setAttachment` (`state.js:291`) écrase l'ancien conteneur et renumère les deux tournées touchées — **la double écriture à l'origine des incidents v1 (point affiché deux fois, ordre fantôme) est rendue impossible** |
| Le `ref` d'un `attach` désiste un conteneur existant | ✅ | `isValidCid` (`state.js:246`) refuse l'écriture ; si le conteneur disparaît **après** coup, `remapAttachmentsByLegPosition` (`state.js:752`) marque l'item `orphan` au lieu de le supprimer : il reste visible et réparable (§14.4) |
| Suppression d'un spot ⇒ retrait de sa tournée | ✅ | `deleteSpot` (`modals.js:148-169`) : `resequenceContainer` sur l'ancien `ref` (`modals.js:160`) avant `splice` ; idem `deleteBonPlan` (`modals.js:533`) |
| Suppression d'une zone ⇒ suppression de ses hôtels + transport des rattachements | ✅ | `deleteZone` (`modals.js:437`) : `legPositionsSnapshot()` **avant** mutation, purge des hôtels, puis `remapAttachmentsByLegPosition()` (`modals.js:439`/`442`) ; même garde dans `saveZone` (`modals.js:407`/`430`) |
| `hotel.zoneId` toujours valide | ⚠️ **non garanti** | aucune purge des hôtels orphelins après import `.pvi` ou mutation directe du JSON |
| Une zone = un hôtel qui compte | 🟡 convention | seul `hotels.find(...)` / `zoneHotels[0]` est lu (`state.js:982`, `ui.js:1643`) : les nuits des hôtels supplémentaires sont **ignorées** |
| Coordonnées numériques valides | ❌ | `parseFloat` non contrôlé → `NaN` persisté et propagé aux calculs. Côté rattachement en revanche, `usablePoint` (`state.js:661`) écarte les ancres invalides du peuplement de la modale |
| Unicité des ids | 🟡 | `préfixe_<Date.now()>` : collision possible dans la même milliseconde ; le clustering ajoute `_idx` (`modals.js:1277`) |
| Ordre de passage dans une tournée | ✅ | ou « explicite » (`seq`), ou par ordre de déclaration (`getContainerSequence`, `state.js:258`) ; `moveAttachment` (`state.js:333`) réécrit uniquement des `seq` |

## 5. Contrats d'entrée / sortie de données

> ⚠️ Les ancres `modals.js:` de ce §5 sont en retard de **+15** (deux blocs de commentaires insérés en
> amont lors de la vague 1 de A1 — cf. tête de document). Les deux en-têtes ci-dessous sont à jour.

### 5.1 Archive `.pvi` en sortie (`exportZIP`, `modals.js:1537-1579`)

- Conteneur **ZIP** (JSZip) ; nom = `appState.name` passé en minuscules, tout ce qui n'est pas
  `a-z0-9` remplacé par `_`, + `.pvi` (`modals.js:1568`).
- Contenu : `voyage.json` (JSON indenté 2, `modals.js:1564`) + dossier `images/spot_<spotId>.jpg`,
  l'`id` étant d'abord réduit à un jeton de nom de fichier par `safeFileToken` (`modals.js:1555`,
  `state.js:1926-1929`) : un `.pvi` à l'id farfelu (`../../…`) ne peut plus faire remonter l'arborescence
  dans l'archive produite.
- Transformations : copie profonde d'`appState` (`JSON.parse(JSON.stringify(...))`, `modals.js:1544`),
  **suppression de `routeCache`** (`1548`) ; pour chaque spot, `imageBase64` est extraite dans le ZIP
  et remplacée par `imagePath = images/spot_<id>.jpg`, l'original étant **retiré** du JSON
  (`1553-1562`).
- Depuis la v2.6 le paquet porte `schemaVersion: 2` et des `attach` (plus `target`,
  `dailyItineraries`, `dailyBonsPlans`, `transitSpotOrder`) : **le format écrit est le schéma v2**.
- L'export sérialise **aussi** l'état d'interface (`viewMode`, `activeTab`, `currentSelectedDay`,
  `mapFocusMode`) puisque c'est `appState` entier qui est vidé ; l'import, lui, **les ré-injecte depuis
  la machine qui reçoit le fichier** et force `currentSelectedDay` à `0` (`modals.js:1741-1746`) :
  l'écart « ce qui est écrit ≠ ce qui est lu » demeure, mais il est désormais **assumé et explicite**.

### 5.2 Import (`importZIP`, `modals.js:1678-1792`) — pipeline refondu en v2.6

Cinq étapes, chacune avec sa cause d'échec (`PVI_IMPORT_CAUSES`, `modals.js:1590-1597`), et le gate
de confirmation ajouté par la vague A3 :

| Étape | Ce qui se passe | Réf. |
|---|---|---|
| `read` | `file.arrayBuffer()`, puis **détection par signature** : entête `PK\x03\x04` → ZIP (JSZip), sinon **JSON plat** lu tel quel | `modals.js:1613-1621` |
| (structure) | entrée cherchée parmi `voyage.json`, `data.json`, `state.json`, sinon **un unique `.json` à la racine** ; au-delà, refus sans deviner | `modals.js:1607`, `1634-1644` |
| `parse` | `JSON.parse` du document ; une erreur de syntaxe est distinguée d'une erreur de contenant | `modals.js:1625`, `1646-1649` |
| `structure` / `too-recent` / `migrate` | objet non vide et contenant au moins un tableau `zones` ou `spots` requis ; version lue (`importedSchemaVersion`, **absente = tenue pour 1**) ; **un paquet plus récent que l'application est refusé** ; un paquet v1 ou porteur de champs legacy passe par `migrateStateV1ToV2` (avec rapport), sinon `normalizeState` | `modals.js:1653-1676` |
| **`confirm` (A3)** | le paquet étant lu et validé mais **avant toute écriture** : si le voyage affiché porte des saisies, `confirm()` nomme les deux voyages et dénombre ce qui est perdu ; un refus remet la main sur le champ fichier et **ne touche à rien** | `modals.js:1709-1724`, gardes `state.js:896-932` |
| images | les médias sont ré-injectés **après** normalisation, spot par spot, avec compteur des fichiers manquants — un média absent ne fait plus échouer l'import | `modals.js:1728-1737` |
| `render` | l'état précédent est conservé en `previous`, le nouvel état est engagé, puis **le rendu sert de validation** : si `renderApp()` lève, `appState` est **restauré** et l'import est déclaré échoué | `modals.js:1739-1767` |
| sauvegarde | `await saveToLocalStorage()` **seulement après** un rendu réussi | `modals.js:1769` |

- ✅ **Écart v2.4 résorbé** : `accept=".pvi,.zip,.json"` (`pvi.html:140`, id `importZipInput`) est
  maintenant honoré — le `voyage.json` isolé, notamment celui produit selon `prompt.txt`, s'importe.
- ✅ **Robustesse** : la boucle d'images n'itère plus sur un tableau non normalisé (`prepared.state.spots || []`,
  `modals.js:1729`) ; le `TypeError` qui se soldait par un message générique a disparu (constat A22 clos).
- ✅ **Réversibilité** : plus aucun écrasement définitif — un échec laisse le voyage affiché intact, et
  le message le dit (`modals.js:1694-1695`).
- ✅ **Constat A3 clos le 2026-12-10** : l'écrasement est **demandé** (`modals.js:1709-1724`). La question
  est posée **après** lecture et validation, jamais avant : elle peut ainsi annoncer le nom réel du voyage
  entrant plutôt que le seul nom de fichier. Elle nomme les deux voyages, dénombre les saisies perdues
  (`describeTripContents`, `state.js:911-921`) et rappelle le geste de secours (« exportez-le avant de
  continuer »). Un refus ne touche à rien, vide le champ fichier et affiche une trace non bloquante
  (`showAppFeedback`, `1721`) ; un voyage vide ne répond pas à `tripHasData` (`state.js:903-908`) et
  n'est donc pas retardé par une question inutile. Les libellés viennent d'un fichier tiers : ils passent
  par `dialogLabel` (`state.js:928-932`), qui plat les blancs et tronçonne — un `file.name` de 300
  caractères ne forge plus la ligne d'un dialogue natif.
- Migration à l'import : un `alert` détaille le rapport (`summarizeMigrationReport` + liste des ids
  convertis) et rappelle que « le fichier `.pvi` d'origine est resté inchangé sur votre disque »
  (`modals.js:1782-1787`).
- Ce qui demeure : `alert()` pour le succès (`modals.js:1790`) et pour JSZip manquant (`1684`) 🟡 ; la
  copie `previous` qui sert au rollback reste **mémoire** — un crash entre le rendu et la sauvegarde
  n'est pas couvert ⚠️ ; **aucune purge des `hotel.zoneId` orphelins** ni de contrôle de cohérence
  après import ⚠️ (§4.3).

### 5.3 `prompt.txt`, schéma « documentaire » — maintenant désynchronisé

`prompt.txt:39-137` formalise toujours le JSON d'un voyage généré par un LLM avec le vocabulaire **v1** :
`target` (`prompt.txt:106`, `115`, `159`, `179`), `dailyItineraries` (`122`), `transitSpotOrder` (`131`),
préfixes d'id `z_` / `h_` / `spot_` / `bp_` (`62`, `71`, `98`, `112`) contre `zone_<ts>` / `hotel_<ts>` /
`spot_<ts>` / `bp_<ts>` côté code.

🟡 **L'écart s'est inversé sans se résorber** : ces fichiers **sont acceptés** (le migrateur les reconnaît
via `hasLegacyAttachments`, `state.js:421-426`), mais **l'application ne les produit plus** — le contrat
documenté décrit un format d'entrée seulement, plus le format de sortie. À reprendre (§21) ou à compléter
d'un exemple v2 (`attach`, `schemaVersion: 2`) pour rester une spécification exploitable.

## 6. Persistance et cycle de vie des données

### 6.1 IndexedDB (malgré le nom des fonctions) — base **version 2**

| Élément | Valeur | Réf. (`state.js`) |
|---|---|---|
| Constantes | `DB_NAME = 'GeoVoyageDB'`, `DB_STORE = 'appState'`, **`DB_VERSION = 2`**, `STATE_KEY = 'mainState'`, `STATE_BACKUP_KEY = 'mainState.v1.bak'`, `LAST_MIGRATION = {report:null}` | `64-70` |
| Ouverture | `openGeoVoyageDb()` → `Promise<IDBDatabase>` ; `onblocked` **rejette avec un message explicite** (« fermez les autres onglets ouverts… ») | `80-125`, `91-93` |
| **Migration de schéma** | dans `onupgradeneeded` : store créé s'il manque (`97-101`) ; `oldVersion === 0` ou `≥ 2` ⇒ rien à faire (`102`) ; sinon, **dans la transaction `versionchange` fournie** : lecture de `mainState`, saut si `raw.schemaVersion === 2` (`108`), **copie de l'original sous `mainState.v1.bak`** (`110`), `migrateStateV1ToV2` (`111`), réécriture (`112`), rapport exposé dans `LAST_MIGRATION` (`113`) | `95-121` |
| Garde d'échec | la conversion est dans un `try/catch` : en cas d'erreur l'original **reste** dans la clé de sauvegarde et le log le dit (`116-118`) ; aucun `indexedDB.open()` récursif n'est tenté (interdit en `versionchange`, commentaire `77`) | `109-120` |
| Écriture | `saveToLocalStorage()` (`127-147`) → `Promise` **qui ne rejette jamais** (`resolve()` dans tous les cas) ; **rouvre la base à chaque appel** (`openGeoVoyageDb()` en tête de fonction) ; `db.close()` en fin de transaction | `127-147` |
| Lecture | `loadFromLocalStorage()` (`149-199`) → `Promise<bool>` ; **ne lève jamais** : `false` si ouverture, lecture ou abort ; `appState = normalizeState(raw)` | `149-199` |
| Normalisation | `normalizeState` (`608-629`) : défauts de tous les champs, `customTransits` remis en tableau (`619`), `isCacheStale` à `true` par défaut (`623`), **`normalizeAttachments(s)`** (`626`) puis **`schemaVersion = STATE_SCHEMA_VERSION`** (`627`) | `608-629` |
| Rapport de migration | `consumeMigrationReport()` (`890-894`) lit **et vide** `LAST_MIGRATION.report` : affiché une seule fois au démarrage (`ui.js:200-206`) ; phrase lisible via `summarizeMigrationReport` (`576-583`) | `576-583`, `890-894` |
| Thème | clé séparée `pvi-theme` en **localStorage** (seul usage réel de localStorage) | `ui.js:78`, `82` |

### 6.2 Déclencheurs d'écriture

| Déclencheur | Lieu | Fréquence |
|---|---|---|
| Chaque sauvegarde / suppression de modale (zone, hôtel, spot, bon plan, transit, extrémité, clustering) | `modals.js` : `145`, `167`, `280`, `292`, `335`, `370`, `430`, `445`, `526`, `541`, `607`, `705`, `793` | transactionnelle |
| **Chaque acte sur le rattachement** (poser, détacher, basculer, réordonner, réparer) | `modals.js` : `1421` (`applyAttachment`), `1433` (`attachDetach`), `1455` (`attachMove`) — plus `793` (clustering, derrière garde `typeof`) | transactionnelle ; **un seul point de passage par famille d'action** |
| Chaque `renderApp()` | `ui.js:380` (fin de `renderApp`, `ui.js:361-381`) | **donc indirectement après presque toute action** |
| Changement de mode (concepteur ↔ consultation) | `ui.js:240`→`264` | idem (le changement d'**onglet**, `ui.js:84-88`, ne sauvegarde pas en soi) |
| Changement de `pivotDate` | `ui.js:130-133` | idem (`invalidateRouteCache` + `renderApp` + sauvegarde explicite) |
| Navigation jour (`changeDay` `ui.js:1492`→`1498` ; voyageur `changeTravelerDay` `ui.js:637`→`642`), réordonnancement des zones (`ui.js:383`→`395`) | `ui.js` | idem |
| Clic carte sur une **extrémité** (départ / arrivée) | `map.js:151` (dans `onMapClick`) | ponctuel (les pointages spot / hôtel / bon plan **ne sauvent pas**, §10.4) |
| Saisie du nom du voyage | `ui.js:122` | à chaque frappe |
| **Auto-save périodique** | `ui.js:221-225` | toutes les **5 s** |
| Fermeture de l'onglet | `ui.js:230-236` | `beforeunload` (+ `clearInterval` de l'auto-save) |
| « Nouveau voyage » (`resetTrip`) | `state.js:954` (définition `934`) | ponctuel, derrière `confirm()` |
| Import `.pvi` | `modals.js:1769` — **après** le gate de confirmation A3 (`1709-1724`) | ponctuel, **après validation par le rendu** |

Total : **28 sites d'appel** explicites à `saveToLocalStorage()` — 17 dans `modals.js`, 9 dans `ui.js`
(dont celui de `renderApp`, `ui.js:380`), 1 dans `map.js` (`151`), 1 dans `state.js` (`954`,
`resetTrip`) ; la définition est en `state.js:127`. Deux de ces appels sont doublés d'un garde-fou
`typeof` (`ui.js:222` auto-save, `231` fermeture d'onglet) : ils peuvent être silencieusement ignorés.

Conséquences documentées :

1. ✅ **Aucune sauvegarde manuelle n'est nécessaire** (le guide utilisateur est donc exact sur ce
   point) ; en revanche `renderApp()` **écrit systématiquement** alors qu'il est appelé par de
   simples changements d'affichage → sollicitation inutile d'IndexedDB 🟡, d'autant que chaque appel
   **rouvre la base** (`state.js:126`).
2. ⚠️ **`saveToLocalStorage()` renvoie une promesse sans `await` ni `catch` sur 27 des 28 sites** :
   la fonction **avale** l'erreur (`resolve()` inconditionnel, `state.js:127-147`) et ne log qu'en
   console → un échec de quota (photos base64 nombreuses) reste **invisible pour l'utilisateur** ;
   la perte est silencieuse. Seul l'import `.pvi` attend réellement la sauvegarde (`modals.js:1769`) —
   mais **rien ne remonte** : `saveToLocalStorage()` ne résout que `undefined`, erreur comprise
   (`state.js:130-136`), alors le gate A3 garantit que l'utilisateur a voulu l'écrasement, pas que le
   disque l'a enregistré (le cas reste ouvert, cf. A4).
3. ✅ **Écart v2.4 résorbé** : le schéma est versionné (`STATE_SCHEMA_VERSION = 2`) et la montée
   v1→v2 est **exécutée dans la transaction de version**, avec copie de l'original sous
   `mainState.v1.bak` et rapport affiché au démarrage (§6.1, §7.6). Un champ renommé à l'avenir
   devra être traité par `migrateStateV1ToV2` (ou une `migrateStateV2ToV3`) — la complétion de
   `normalizeState` n'est plus le seul filet, elle en devient le **filet secondaire**.
4. 🟡 `resetTrip()` (`state.js:934-956`) **demande `confirm()`** (`935`, l'un des sept dialogues natifs
   du projet avec les six de `modals.js`), passe par
   `normalizeState` (donc `attach` propres et `schemaVersion` à jour), remet le nom à « Mon Voyage »,
   vide zones / hôtels / spots / bons plans / `customTransits` / `currentSelectedDay`, puis
   `invalidateRouteCache()` — mais **ne touche ni à `pivotDate`, ni à `departurePoint` / `arrivalPoint`**
   (`941-943`) : le voyage repart de la date et des extrémités précédentes.

### 6.3 Motifs récurrents : modale de saisie et acte de rattachement

```mermaid
sequenceDiagram
    participant U as Utilisateur
    participant H as pvi.html et onclick
    participant M as modals.js
    participant S as state.js (appState)
    participant I as ui.js
    U->>H: clic « Éditer »
    H->>M: openSpotModal(id)
    M->>S: lecture (findItem) + pré-remplissage DOM (attach non modifiable ici)
    U->>M: submit
    M->>S: mutation (push / overwrite partiel, attach intact)
    M->>S: invalidateRouteCache()
    M->>I: closeModal + renderApp()
    I->>I: renderTimelineHeader + (designer) renderPlanning / AllSpots / MapMarkers
    I->>I: checkCoherence() — calculé dans les deux modes depuis v3 (ui.js:385)
    I->>S: saveToLocalStorage() (ui.js:386)
```

```mermaid
sequenceDiagram
    participant U as Utilisateur
    participant A as attachPicker (modale 11)
    participant M as modals.js
    participant S as state.js
    participant I as ui.js
    U->>A: choisit une cible (journée ou trajet)
    A->>M: applyAttachment(type, id, cid)
    M->>S: setAttachment()  (unique voie d'écriture, state.js:291)
    M->>U: showAppFeedback() — nom du point + conteneur, ou « rendu libre »
    M->>S: invalidateRouteCache() + currentSelectedDay amené sur le conteneur
    M->>I: renderApp() puis saveToLocalStorage() (modals.js:1492-1494)
```

Remarque : `renderApp()` déclenchant déjà `saveToLocalStorage()`, **les appels explicites qui le
suivent immédiatement sont redondants** (double écriture par action) 🟡 — c'est le cas dans
`applyAttachment` (`modals.js:1493-1494`), `attachDetach` (`1505-1506`), `attachMove`
(`1527-1528`) et dans les `save*/delete*` de `modals.js`. Le gain de la v2.6 est que **tous ces
appels partent maintenant d'un seul endroit par famille d'action**, alors qu'ils réécritaient
auparavant trois structures de rattachement distinctes.

## 7. Moteur géo-métier

### 7.1 Calendrier relatif J+n

Toutes les dates sont **dérivées**, jamais stockées : seul `pivotDate` (J+0) est saisi.

| Fonction | Règle | Réf. |
|---|---|---|
| `deltaToDateObj(n)` | `new Date(appState.pivotDate)` puis `setDate(+n)` | `state.js:1244-1248` |
| `deltaToDateStr(n)` | `.toISOString().split('T')[0]` | `state.js:1250-1252` |
| `deltaToFormattedDateStr` / `deltaToShortDateStr` | locale `fr-FR` (longue / `dd/MM/yyyy`) | `state.js:1254-1263` |
| `getZoneComputedDates(state)` | parcourt les zones **dans l'ordre** → `{checkinDay, checkoutDay, nights, rawNights, nightTransitArrival, nightTransitDeparture, nightTransitConsumed}` | `state.js:1384-1452` |
| `getTotalDays(state)` | `max(1, max(checkoutDay) + 1)` | `state.js:1454-1462` |
| `getZoneForDay(day)` | secteur dont `checkin ≤ day ≤ checkout` | `state.js:1465-1473` |

Règles de calcul (`state.js:1393-1450`) :

1. `checkinDay = currentDay + (index === 0 ? nightTransitArrival : 0)` (`state.js:1431-1432`) — **une nuit
   de train n'est comptée qu'une fois**. Le même objet `CustomTransit` est lu deux fois : au **départ** de la
   zone d'origine (`nightTransitDeparture`, `state.js:1414-1429`) et à l'**arrivée** dans la zone suivante
   (`nightTransitArrival`, `state.js:1397-1412`, `parseInt(nightCount) || 1`, `state.js:1403`, `1410`). Comme
   la règle 3 a déjà avancé `currentDay` de ces nuits, seule la **première** zone subit un décalage à
   l'arrivée (personne ne la précède) ; `nightTransitArrival` reste renseigné pour toutes les zones
   (`state.js:1442`) à des fins d'affichage ;
2. `checkoutDay = checkinDay + rawNights`, `rawNights = parseInt(hôtel.nights) || 0` — **un transit de
   nuit ne réduit jamais les nuits d'hôtel** (commentaire explicite `state.js:1433-1435`) ;
3. `currentDay = checkoutDay + nightTransitDeparture` (`state.js:1449`) — le transit de nuit qui **part**
   consomme des jours **après** le séjour : c'est là, et là seulement, que les nuits du train suivant une
   zone entrent dans le calendrier ;
4. `nightTransitConsumed = arrival + departure` (`state.js:1454`) : c'est ce champ qui autorise une
   zone « sans hébergement » à passer la règle 1 de `coherenceAlerts` (`ui.js:1633-1641`) ;
5. zone sans hôtel ⇒ 0 nuit ⇒ `checkinDay == checkoutDay` (zone « traversée ») ;
6. un trajet de nuit est **posé le jour du checkout** de sa zone d'origine (`state.js:1507`) : `J+n` est le
   soir de l'embarquement, `J+n+nightCount` le réveil dans le secteur suivant. Le voyage s'arrête au jour
   d'embarquement du retour : `transit_last_arr` de nuit n'ajoute **pas** de journée à `getTotalDays()`.

> ⚠️ **A31 — double comptage des nuits de transit (corrigé)** : la règle 1 additionnait `nightTransitArrival`
> à **toutes** les zones alors que la règle 3 l'avait déjà consommé. Chaque train de nuit inter-zones faisait
> donc **sauter une journée** : secteur atteint en J+8 au lieu de J+7, J+7 sans secteur (`getZoneForDay`
> renvoie `null`, journée vide au Planning et en cohérence), `getTotalDays()` gonflé de `nightCount`.
> Garde-fous : `tests/test_v26_state.js`, rubrique `E. Calendrier J+n : trains de nuit` (`362`, 6 cas dont le
> reproge géorgien 6 nuits + train → J+7 et 15 journées).

> 🔎 **Nouveau lien calendrier → intégrité (v2.6)** : `getTotalDays()` nourrit `isValidCid()`
> (`state.js:246-256`), donc **raccourcir le voyage rend orphelins les `attach.ref = "day:n"` hors
> plage** ; `scanCoherenceIssues` les classe dans `outOfRange` (`state.js:833-838`). Depuis v3 la classe
> est affichée dans l'analyse de cohérence, avec « Ramener au jour J+n » et « Rendre libre »
> (`ui.js:1714-1726`) — constat A24 clos.
>
> 🔎 **Effet de bord inchangé** : `new Date("YYYY-MM-DD")` est lu en **UTC** puis muté en fuseau local
> (`state.js:1254-1255`) et re-sérialisé en UTC (`state.js:1260`) : un décalage d'un jour reste
> possible selon le fuseau de la machine 🟡 (⚠️ à confirmer par test — les tests v2.6 ne couvrent pas
> ce cas).

### 7.2 Soleils et fuseaux (`getSunTimes`, `state.js:1280-1345`)

- Formule **NOAA simplifiée** : `B = 2π/365·(N−81)` (`state.js:1292`), équation du temps
  `9.87 sin2B − 7.53 cosB − 1.5 sinB` (`state.js:1295`), déclinaison `23.45 sin(2π/365·(N−81))`
  (`state.js:1298`), angle horaire via `cos(90.833°)` (réfraction standard, `state.js:1305-1306`),
  midi solaire `720 − 4·longitude − eqTime` en minutes UTC (`state.js:1314`).
- Garde-fous : coordonnées (`state.js:1281-1283`) ou date invalides (`state.js:1285-1287`) → `--:--` ;
  `cosHA > 1` → « Nuit polaire » ; `cosHA < −1` → « Jour polaire » (`state.js:1308-1309`). Ces deux
  derniers cas renvoient `timezoneDiff: '--'` : la colonne « décalage » du Planning est vide en hiver
  polaire, sans message d'explication.
- **Fuseau du lieu = géographique** : `Math.round((longitude + 7.5)/15)` h (`state.js:1369`),
  **+1 h si mois ∈ [3,10]** (`state.js:1373-1375`). La branche « hémisphère sud »
  (`state.js:1376-1379`) est **commentée puis neutralisée** (`dst = 0`) : l'app suppose donc un voyage
  de l'hémisphère nord. Approximations assumées : dates réelles de DST ignorées, fuseaux à 30/45 min
  impossibles → erreur possible de ±1 h.
- `timezoneDiff` = fuseau_lieu (`state.js:1321`) − fuseau_navigateur (`getClientTimezoneOffsetMinutes`,
  `state.js:1359-1361, 1324`), formaté en heures entières signées (`state.js:1327-1330`) : valeur
  dépendante de la machine qui consulte, alors qu'elle est présentée comme une donnée du voyage ;
  l'arrondi se fait **après** conversion en heures, donc un décalage de 30 min s'affiche `+0`.
- Affichage : l'heure locale du lieu est obtenue par `formatMin(lever/coucher_UT + tzOffsetMin)`
  (`state.js:1333-1342`) — le **fuseau du navigateur n'intervient pas** dans l'heure affichée, seulement
  dans `timezoneDiff` : les deux colonnes ne sont pas dans la même référence.

### 7.3 Ancrage géographique d'une zone (`getZoneAnchorPoint`, `state.js:972-1017`)

Ordre de repli (documenté `state.js:966-971`) :

1. hôtel de la zone (si `lat`/`lng` définis) — `state.js:974-977` ;
2. `toPoint` du transit **entrant** (`transit_dep_first` pour la 1re zone, sinon
   `transit_<zonePrécédente>_<zone>`) — `state.js:986-992` ;
3. `fromPoint` du transit **sortant** (`transit_last_arr` pour la dernière) — `state.js:994-1000` ;
4. **v2.6 : première coordonnée valide de la séquence du conteneur entrant**
   (`getContainerSequence(zoneTransitId)`, `state.js:1003-1011`) — remplace la lecture de `target`,
   champ supprimé ; ⚠️ le commentaire de la ligne `state.js:1002` parle encore de « via target transit
   inter-zone » ;
5. sinon `null` + `console.warn('[ZoneAnchor] …')` (`state.js:1013-1016`) → distances de la zone
   réduites à 0 et trajet non calculable (`getTransitEnds` renvoie une extrémité `null`).

L'identifiant du trajet est **reconstruit à la main** (`state.js:986-988`, `994-996`, `1003-1005`)
plutôt que lu depuis `getTransits()` : toute évolution de la convention de nommage des jambes doit être
reprise à trois endroits. La surcouche `customTransits` est, elle, lue en tolérant tableau **ou** objet
(`state.js:982-984`, même tolérance dans `getTransits` `state.js:1482-1484` et
`getZoneComputedDates`) — vestige du schéma v1 où `customTransits` était un dictionnaire.

`getNearestZoneInfo(lat,lng)` (`state.js:1019-1042`) fait un plus-proche-voisin Haversine sur ces
ancres : **seul** mécanisme de rattachement point→zone. Ni polygone, ni seuil : dès qu'une ancre
existe, **tout point est attribué à une zone**, y compris à 8 000 km. Coût : il appelle
`getZoneAnchorPoint` pour **chaque** zone, donc `getContainerSequence` (O(n items)) × O(zones)², à
chaque pointage carte — chemin chaud non mémoïsé (constat A25).

### 7.4 Transits (« jambes ») : génération, surcouche, jour d'exécution

- La liste est **recalculée à chaque appel** par `getTransits(state)` (`state.js:1484-1540`) :
  1. `transit_dep_first` (jour 0 par défaut) — `state.js:1494-1499` ;
  2. un `transit_<zoneA>_<zoneB>` par paire consécutive, jour = `checkoutDay` de `zoneA`
     (`state.js:1501-1512`, calcul du jour `1507`) ;
  3. les entrées de `customTransits` non rencontrées sont **ajoutées en fin de liste**
     (`state.js:1514-1520`) → un transit personnalisé orphelin reste affiché ; son `day` est forcé à
     `null` s'il n'est pas un nombre (`state.js:1518`) : il ne tombe dans **aucune** tournée de jour ;
  4. `transit_last_arr`, jour = `checkoutDay` de la dernière zone (`state.js:1522-1530`).
- Fusion `{...défaut, ...surcouche}` (`state.js:1498`, `1510`, `1529`) : la surcouche peut imposer
  `day`, `mode`, `name`, `isNightTransit`, `nightCount`, `fromPoint`, `toPoint`, `desc`.
- **nouveauté v2.6** : chaque objet sortant est enrichi de `leg` (position de jambe) et `label`
  (libellé normalisé) — `state.js:1532-1537`. C'est le seul endroit où le formatage d'un trajet est
  décidé, d'où la disparition de trois formulations concurrentes côté UI.
- **Un seul trajet par jour est réellement pris en compte** :
  `transits.filter(t => t.day === d)[0]` (`state.js:1545-1546`, `state.js:1606`, `ui.js:445`,
  `ui.js:626`, `ui.js:1800`) ; le deuxième trajet posé le même jour est compté dans les distances mais
  **jamais affiché** ni routé (constat A26).
- `isRoadTransitMode(mode, isNight)` (`ui.js:55-66`) : routable seulement si ce n'est **pas** une nuit
  et si le mode ne contient ni avion, ni train, ni bateau, ni ferry, ni vol. Les modes
  `Avion`/`Bateau`/`À pied` sont en plus court-circuités à la source (`state.js:1702-1704`) ; le mode
  `Vélo` est le seul à changer de profil OSRM (`getOsrmProfile`, `state.js:1694-1697`).
- Contexte d'un jour : `getDayContextDescription(day)` (`state.js:1542-1565`) renvoie, par priorité,
  « 🛌 transport de nuit » (`1548-1550`), « secteur + hôtel » (`1552-1564`), « hors secteur » (`1556`).
  ⚠️ la zone y est retenue si `checkin ≤ day ≤ checkout` (`1554`) alors que l'hôtel actif exige
  `day < checkin + nights` (`1560`) : le jour du checkout affiche donc un secteur **avec** la mention
  d'un hébergement devenu inactif.

### 7.5 Géométrie des jambes

Cinq primitives partagent la même lecture des extrémités d'un trajet ; elles sont le socle commun du
sélecteur de rattachement, des distances et de la cohérence (contrat documenté `state.js:667-672`).

| Primitive | Rôle | Détail | Réf. |
|---|---|---|---|
| `usablePoint(p)` | assainissement | renvoie `{name,lat,lng}` seulement si `lat`/`lng` finis, sinon `null` | `state.js:661-665` |
| `getTransitEnds(transit, s)` | extrémités effectives | aller : `fromPoint` \| `departurePoint` → `toPoint` \| ancre ; retour : ancre → `toPoint` \| `arrivalPoint` ; inter-sectoriel : ancres des deux zones, **sans repli** — sans ancre le trajet n'est pas calculable, choix assumé par le commentaire | `state.js:673-690` (branches `679-688`) |
| `distanceToSegmentKm(point, from, to)` | distance au **tracé** | projection sur la corde en équirectangulaire local (`kx = cos(lat_moyen)·111.32`, `ky = 110.57`), paramètre `t` borné à `[0,1]` ; renvoie `MAX_SAFE_INTEGER` si un paramètre manque ou si le point est non géolocalisé | `state.js:645-659` |
| `getLegDetourKm(transit, rows, s)` | détour ajouté par les étapes | `from → étapes (ordre de `seq`) → to` en Haversine ; 0 sans étape ou sans les deux extrémités | `state.js:696-713` |
| `getLegPosition(transit, s)` | **position stable** de la jambe | `'pos:-1'` (aller), `'pos:<index de la zone de départ>'` (inter), `'pos:<nb zones>'` (retour), sinon `'id:<transitId>'` = non transportable | `state.js:720-736` |

> 🔎 `distanceToSegmentKm` est une **approximation plane** calibrée pour un seuil de 60 km : correcte
> pour trier et pour un garde-fou, elle n'est jamais additionnée à une distance de route.

### 7.6 Attacher : primitives du contrat `attach` et tournée unifiée

Toute la logique de rattachement tient en quelques primitives de `state.js` — aucune écriture n'est
possible ailleurs (cf. §4.1bis) :

| Brique | Contrat | Réf. |
|---|---|---|
| `forEachItem(fn, state)` | itère `spots` puis `bonsPlans` de l'état passé — seule façon de balayer les items | `state.js:239-243` |
| `isValidCid(cid, state)` | conteneur existant = `day:n` avec `0 ≤ n < getTotalDays()` (`250`) **ou** identifiant sorti de `getTransits()` (`251`) | `state.js:246-252` |
| `getContainerSequence(cid, state)` | **ordre de tournée** : `{itemType, id, item, seq, decl}`, trié par `seq` puis par ordre de déclaration (`267`) — le `decl` sert de départage stable quand deux items portent le même `seq` (cas d'un état importé non re-numéroté) | `state.js:258-269` |
| `resequenceContainer(cid, state)` | réécrit `seq = 0..n-1` ; élimine toute valeur négative ou flottante héritée d'un import | `state.js:276-281` |
| `setAttachment(itemType, id, cid, state)` | **écriture unique** : valide le conteneur (`297-299`), pose `seq = longueur du conteneur cible` (`305`), construit l'objet via `attachmentFromCid` (`306`), re-séquence l'ancien puis le nouveau conteneur (`308-309`) ; renvoie `{ok, previous, cid, message}` et **ne persiste rien** | `state.js:291-317` |
| `removeAttachment` | `setAttachment(…, null)` : le point devient libre, **jamais supprimé** du voyage | `state.js:320-322` |
| `moveAttachment(itemType, id, ±1)` | réordonne **dans le seul conteneur** du point (splice + re-séquence complète, `336-338`) ; refuse en bout de tournée (`334`) | `state.js:325-340` |
| `toggleAttachmentContainer` | bascule ⇄ jambe ↔ journée : jour → `getLegsForDay(day)[0]` (`355-359`), jambe → `dayCid(transit.day ?? currentSelectedDay)` (`362-366`) ; message explicite quand aucun trajet ce jour-là (`356-358`) | `state.js:347-367` |
| `getLegsForDay(day)` | trajets dont `Number(t.day) === day` (0 ou 1 par construction, cf. §7.4) | `state.js:370-373` |
| **`getDayTour(day)`** | **la tournée du jour** : étapes des jambes du jour (ordre des jambes, puis `seq`), puis points `day:n` — une liste, une numérotation, une somme ; chaque ligne porte `{cid, kind, transit}` en plus du row | `state.js:379-390` |
| `transitLabel` / `getContainerLabel` / `attachLabel` | trois libellés normalisés (« Trajet X → Y », « Journée du AAAA-MM-JJ (J+n) », « Étape de … » / « Aucun rattachement — point libre ») | `state.js:393-413` |
| `attachedContainerIds` / `dayCidsWithItems` | conteneurs réellement peuplés (re-séquence globale, statistiques de journée) | `state.js:505-516` |

Côté interface, cinq gestes seulement écrivent l'état (`modals.js`) :

| Geste | Effet observable | Réf. |
|---|---|---|
| `applyAttachment(itemType,itemId,cid,note)` | écrit, **déplace la sélection sur le conteneur** (`currentSelectedDay`, `1494-1499`), affiche `showAppFeedback`, puis `invalidateRouteCache()` → `renderApp()` → `saveToLocalStorage()` | `modals.js:1486-1511` |
| `attachDetach` | ⌫ retire de la tournée ; le message répète l'invariant « rien n'est supprimé du voyage » | `modals.js:1514-1522` |
| `attachToggle` | ⇄ délègue à `toggleAttachmentContainer` puis `applyAttachment` (deux `renderApp` + deux `saveToLocalStorage` pour un clic) | `modals.js:1525-1532` |
| `attachMove` | ↑↓ réordonne | `modals.js:1535-1544` |
| `attachRepairNearest` | répare un orphelin vers la jambe la plus proche (`nearestLegForItem`) | `modals.js:1547-1556`, déclenché par la modale de cohérence (`ui.js:1701`, `ui.js:1734`) |

> ✅ **Branché en v3** (constat A24 clos) : `coherenceEngineAlerts()` (`ui.js:1693-1746`) appelle
> `scanCoherenceIssues(appState)` (`ui.js:1694`) une seule fois par rendu, transforme chaque ligne
> `orphans` / `outOfRange` / `offTrack` en anomalie affichée et pose un bouton « Rattacher au trajet le
> plus proche » dont le `click` appelle `attachRepairNearest` — donc `applyAttachment` → `renderApp()` →
> recompte du badge, sans écriture d'`attach` détournée (RG-01). `nearestLegForItem` n'est calculé **que**
> pour les lignes orphelines ou hors jambe, jamais pour toute la banque (garde de coût, cf. A25) ;
> `issues.free` ne génère volontairement aucune alerte (§7.5-2).

### 7.7 Le sélecteur de rattachement (`attachPickerModal`)

1. **État minimal** `{cid, itemType, itemId}` (`modals.js:1288`) : mode « ajout » si `itemId` absent,
   mode « déplacement » sinon (`openAttachPicker`, `modals.js:1295-1327`) ;
2. **mode déplacement** : propose « aucun rattachement — rester dans la banque » (`1370-1377`), puis les
   jambes (`1379-1392`), puis **toutes** les journées `0…getTotalDays()-1` (`1394-1409`), avec badge
   `actuel` — l'UI ne peut donc jamais produire une double affectation, contrairement à v1 ;
3. **mode ajout** : origine = `attachOriginOf(cid)` (`modals.js:1333-1343` — extrémité de la jambe,
   départ de la tournée du jour, ancre de zone, puis `departurePoint`) ; chaque candidat est noté à la
   **distance du tracé** (`distanceToSegmentKm`, jambe) ou **à vol d'oiseau de l'origine** (journée),
   trié (`modals.js:1420-1428`) puis réparti en trois groupes : déjà ici / ≤ `COHERENCE.LEG_OFF_TRACK_KM`
   (60 km) / ailleurs (`modals.js:1430-1454`) ;
4. `attachPickerPick(value, asAdd)` (`modals.js:1459-1468`) encode le candidat en `'type|id'` et appelle
   `applyAttachment` : le sélecteur ne contient **aucune** logique métier, il compose des arguments
   valides ;
5. tous les libellés passent par `escAttachHtml` (`modals.js:1264-1268`) : le sélecteur est le seul
   écran du projet qui échappe intégralement à l'injection HTML par `innerHTML` (constat A9).

### 7.8 Distances : Haversine d'abord, OSRM ensuite

| Étape | Fonction | Détail | Réf. |
|---|---|---|---|
| Point-à-point | `haversineDistanceKm` | sphérique, `R = 6371 km`, `atan2` | `state.js:966-972` |
| Chaîne d'un trajet | `calculateTransitDistances` | origine **et** but via `getTransitEnds` (plus de repli ad hoc hors aller/retour) ; étapes = `getContainerSequence(transit.id)` (`1574`, porté par `attach` seul) ; segments Haversine ; `label` normalisé via `transitLabel` (`1591`) | `state.js:1567-1599` |
| Chaîne d'un jour | `calculateDayRoute` | **une seule liste** : `getDayTour(curDay)` (`1604`), chaînée `originPoint → étapes → destPoint` (`1651-1654`) ; hôtel actif = `checkin ≤ day < checkin+nights` **et** pas de nuit en transit (`1611-1614`) ; replis d'origine en cascade (`1621-1649`) | `state.js:1601-1664` |
| Distance d'une zone | `calculateZoneTotalDistance` | somme des `totalDist` des jours `d ∈ ]checkinDay, checkoutDay[` — le **jour d'arrivée n'est pas compté** (comme en v2.4) et les nuits de transit ajoutées ne sont jamais parcourues | `state.js:1666-1675` |
| Distance du voyage | `calculateTotalTripDistance` | **une seule boucle** `d = 0…getTotalDays()-1` sur `calculateDayRoute(d)` : les jambes ne sont plus additionnées à part, elles sont déjà dans la tournée de leur jour | `state.js:1677-1682` |
| Replis de contexte | `calculateDayRoute` | zone sans ancre → `arrivalPoint` (commenté « moindre mal », `1637-1641`) ; `day 0` sans zone → `departurePoint` (`1633-1635`, `1643-1645`) | `state.js:1628-1649` |

> 🔎 **Corrections v2.6** :
> 1. la chaîne du jour ne peut plus insérer deux fois le même point — en v1, un spot à la fois dans
>    `dailyItineraries[d]` et `target` sur la jambe du jour était compté deux fois ; `getDayTour` rend
>    chaque item **une fois au plus** (un item n'a qu'un `attach`) ;
> 2. le total du voyage ne somme **plus** les jambes à part : une jambe est comptée **parce qu'elle est
>    exécutée un jour donné**. Corollaire : une jambe dont `day` est `null` ou hors `0…getTotalDays()-1`
>    (transit personnalisé orphelin, cf. §7.4) ne pèse **plus du tout** dans la distance totale ;
> 3. ⚠️ une journée de transit n'est comptée **dans aucune zone** : le trajet inter-sectoriel porte le
>    `checkoutDay` de la zone de départ, et `calculateZoneTotalDistance` exclut les deux bornes
>    (`]checkinDay, checkoutDay[`) — la somme des distances sectorielles est donc **inférieure** à la
>    distance totale du voyage (écart = toutes les journées de transport). Constat A18.

Cache OSRM (`state.js:1741-1808`) :

- clés `routeCache[<transitId>]` et `routeCache["day_<n>"]`, alimentées par
  `enrichTripWithOsrmRoutes()` (`ui.js:1808-1850`) **en boucle `await` séquentielle** — une jambe par
  jambe (`1813-1828`) puis un jour par jour (`1830-1849`), sans `Promise.all` ;
- le trajet d'un jour est **toujours demandé en profil `Voiture`** (`ui.js:1844`), même si le mode du
  trajet est `Vélo` : le vélo n'est respecté que sur les jambes (`ui.js:1814`, `1823`) — constat A30 ;
- écriture directe dans `appState.routeCache` (`ui.js:1825`, `1846`), lecture par
  `getEffectiveDistanceAndDuration()` (`state.js:1759-1779`) et `getSegmentOsrmData()`
  (`state.js:1781-1809`) ; sans `legs`, la distance d'un segment est **repartie au prorata** des
  distances Haversine (`state.js:1794-1801`) : les km par étape sont donc une estimation, et
  `isOsrm:true` dans ce cas — l'UI ne peut pas distinguer une mesure réelle d'un prorata ;
- `initRouteCache()` (`state.js:1741-1743`) crée l'objet `routeCache` s'il manque ; il n'est appelé
  qu'**un seul** endroit, en tête d'`enrichTripWithOsrmRoutes` (`ui.js:1809`, garde `typeof … ===
  'function'`) : les écritures directes en `ui.js:1825`/`ui.js:1846` ne dépendent donc que de cet appel ;
- `invalidateRouteCache()` (`state.js:1752-1757`) vide **tout** et pose `isCacheStale = true` ; il est
  appelé depuis **26 sites** (`map.js` 2, `modals.js` 17, `state.js` 2, `ui.js` 5) :
  **une modification locale force un recalcul global** ;
- 🔴 `isCacheStale` est écrit à 6 endroits (`state.js:53`, `629`, `1754`, `modals.js:1804`,
  `ui.js:22`, `ui.js:209`) et **jamais lu** : `updateRecalculateButtonState()`
  (`state.js:1745-1750`) réactive le bouton sans jamais afficher d'état « périmé » — drapeau mort
  (constat A7 inchangé).

### 7.9 Migration, transport des rattachements et politique des orphelins

Quatre fonctions assurent la bascule v1 → v2.6 et le maintien de l'invariant « un point, un conteneur » :

| Fonction | Quand | Ce qu'elle fait vraiment | Réf. |
|---|---|---|---|
| `hasLegacyAttachments(s)` | en tête de `normalizeAttachments` | détecte la présence résiduelle de `dailyItineraries` / `dailyBonsPlans` / `transitSpotOrder` ou d'une propriété `target` sur un item | `state.js:421-426` |
| `buildLegacyIndexes(s)` | idem | indexe les trois tables v1 en `itemId → [{ref: cid, seq}]` (`431-440`) et copie les ordres de jambe (`443-445`) — **seul endroit du projet qui lit encore ces tables** | `state.js:429-448` |
| `resolveDayCollision` / `buildSyntheticAttach` | idem | arbitre les doubles affectations (la jambe l'emporte sur la journée) et fabrique l'`attach` synthétique ; renvoie `{attach, ambiguous, orphan, hits}` | `state.js:450-470`, `472-503` |
| **`normalizeAttachments(s)`** | à chaque `normalizeState` (`632`), donc au chargement, à l'import et au reset | **valide** un `attach` existant (`ref` de trajet inconnue ⇒ `attach.orphan = true`, `536-539`) ou le **construit** depuis les tables v1 (`545-565`) ; **supprime** `target` (`570`) et les trois tables (`573-575`) ; **re-séquence** tous les conteneurs peuplés (`577`) ; renvoie `{built, ambiguous, orphan, free, details}` | `state.js:523-579` |
| `summarizeMigrationReport(report)` | affichage du rapport | met le rapport en une phrase : « n rattachement(s) converti(s) · n double(s) affectation(s) résolue(s) au profit du trajet · n orphelin(s) à réparer · n point(s) libre(s) » | `state.js:582-589` |
| `migrateStateV1ToV2(raw)` | `loadFromLocalStorage` (`state.js:109`) et import (`modals.js:1745`) | deep-copy du paquet, **photographie les tables v1** dans `migration.legacy` (`594-600`), normalise (`602`), horodate + mémorise la clé de sauvegarde `mainState.v1.bak` (`603-609`), puis normalise une seconde fois **sans** re-migrer (`610`) | `state.js:592-611` |
| `legPositionsSnapshot(s)` | juste **avant** une mutation de l'ordre des secteurs | carte `transitId → getLegPosition` : la position est structurelle (`pos:<i>`), donc robuste à la recréation des `customTransits` | `state.js:739-744` |
| **`remapAttachmentsByLegPosition(previous, s)`** | juste **après** la même mutation | pour chaque item attaché à une jambe (`765`) : résout la position (`767-772`), la reporte sur le trajet qui l'occupe désormais (`774`, `785-790`) ; position non transportable ou disparue ⇒ `attach.orphan = true` + `attach.leg` conservée pour la réparation (`776-783`) ; re-séquence tout (`793`) ; renvoie `{kept, moved, orphans[]}` | `state.js:752-795` |
| `cleanOrphanTransitsAndTargets(state)` | rappelée après un changement de coordonnées de zone (`map.js:124`, `map.js:134`) | **n'est plus qu'un alias** : `return remapAttachmentsByLegPosition(null, state)` — l'ancienne politique de purge des orphelins a disparu | `state.js:1690-1692` |

- Trois points déclenchent le snapshot/remap : le réordonnancement manuel (`ui.js:392` puis
  `ui.js:396`), l'insertion et la suppression de secteur (`modals.js:407`→`430`, `modals.js:439`→`442`) ;
  le compte-rendu est affiché par `reportLegRemap()` (`state.js:880-893`) : orphelins → bandeau ambre
  « réparation proposée dans l'analyse de cohérence », sinon nombre de rattachements ayant suivi leur jambe.
- **Il n'existe plus ni `isAttachMigrated`, ni `orphanAttachments`, ni marqueur `stale`** dans le code :
  le seul signe d'un lien brisé est la propriété booléenne `attach.orphan` (`state.js:537`, `563`, `778`),
  effacée dès que le lien est revalidé (`state.js:541`, `789`). La double écriture v1 n'est plus un
  risque : `dailyItineraries` / `dailyBonsPlans` / `transitSpotOrder` ne sont **lues que** par
  `buildLegacyIndexes` et **supprimées** par `normalizeAttachments` (`state.js:573-575`).
- La migration est **consommée une seule fois** : `LAST_MIGRATION.report` (`state.js:70`) rempli au
  chargement (`state.js:111`), lu par `consumeMigrationReport()` (`state.js:896-900`), affiché dans le
  bandeau de démarrage (`ui.js:198-206`) ; la banque elle-même n'affiche **aucun** compteur d'orphelins.
- ⚠️ Le bloc de tolérance de schéma sur `customTransits` (tableau **ou** objet) est recopié à trois
  endroits : `state.js:625` (`normalizeState`), `state.js:1027-1050` (`getNearestZoneInfo`) et
  `state.js:1393-1461` (`getZoneComputedDates`) — au lieu d'un seul accesseur.

### 7.10 Cohérence : deux moteurs, les deux branchés à l'écran (depuis v3)

| Moteur | Règles | Sortie | Branché ? |
|---|---|---|---|
| **`scanCoherenceIssues(s)`** (`state.js:815-850`) | 4 classes : `free` = items sans `attach` (simple compteur, `823`) ; `outOfRange` = journée ≥ `getTotalDays()` (`827-831`) ; `orphans` = `ref` qui ne désigne aucun trajet sorti de `getTransits` (`834-838`) ; `offTrack` = distance au tracé > `COHERENCE.LEG_OFF_TRACK_KM` = 60 km (`813`, `840-846`) | objet `{orphans[], offTrack[], outOfRange[], free}`, lignes `{itemType, id, name, cid, distanceKm?}` | ✅ **branché en v3** par `coherenceEngineAlerts` (`ui.js:1735-1788`, appel unique `ui.js:1736`) ; consommé aussi par `tests/test_v26_state.js:142`, `273`, `287`, `291`, `318`, `327` |
| **`coherenceAlerts()`** (`ui.js:1666-1728`) | 3 règles historiques : zone sans hébergement et non couverte par une nuit de transit (`1675-1683`, `danger`) ; spot du jour hors du rayon de confort de l'hôtel, via `getDayTour(d)` filtré `kind === day` (`1689-1703`, `warning`) ; journée vide sans nuit de transit (`1707-1724`, `info`) — puis appel du moteur v3 (`1726`) | tableau `{type, key, text, actions[{key, label, run}]}` : le calcul ne touche plus le DOM | ✅ source unique du badge et de la liste |
| **`checkCoherence()`** (`ui.js:1805-1851`) | rendu pur, ne décide rien | compteur `#alertBadge` (`1808-1812`) + liste `#coherenceList` (`1814-1851`) construite en `createElement` / `innerText` (`1830`) / `addEventListener`, boutons identifiés `coherence-<anomalie>-<action>` (`1840`) | ✅ bouton alerte → `openCoherenceModal()` (`ui.js:117`) ; `checkCoherence()` appelé par `renderApp()` **dans les deux modes** (`ui.js:380`) |

- Depuis v3 les deux moteurs voient **la même chose** à l'écran : `orphans`, `outOfRange` et `offTrack`
  sont affichés (§14), chacun avec **au moins une** action corrective (EF-Q-04) —
  `orphans` (`ui.js:1696-1712`) : si `nearestLegForItem` renvoie une jambe, « Rattacher au trajet le plus
  proche » **et** « Choisir un trajet » ; sinon un seul « Choisir un conteneur » (`ui.js:1703`) — et, dans
  les deux cas, « Voir le point » (`ui.js:1704`). Le geste appelé est `attachRepairNearest`
  (`modals.js:1547-1556`) ;
  `outOfRange` (`ui.js:1714-1726`) : « Ramener au jour J+(totalDays-1) » via `applyAttachment(…, dayCid(lastDay), …)`
  ou « Rendre libre » via `attachDetach` ;
  `offTrack` (`ui.js:1728-1745`) : réparation proposée **seulement si** la jambe la plus proche diffère de
  `o.cid` (`ui.js:1732`), plus le sélecteur et la localisation. Les libellés passent par
  `getContainerLabel` : aucun `cid` brut n'est montré (RG-25). Constat **A24 clos**.
- `issues.free` **ne produit volontairement aucune ligne** : un point non rattaché est un état voulu
  (§7.5-2), pas une anomalie ; le compteur de la banque continue de l'afficher (`state.js:791`).
- Les trois règles historiques ont aussi reçu leur action (EF-Q-04 « 100 % des types d'anomalie ») :
  ouvrir le secteur (`ui.js:1639`), choisir un autre conteneur (`ui.js:1656-1657`), ouvrir le jour
  concerné (`ui.js:1678-1679`).
- Coût : `coherenceAlerts` rappelle `getDayTour(d)` pour chaque jour de chaque zone (`ui.js:1648`) dans
  une double boucle, puis boucle encore sur tous les jours (`ui.js:1667`), et `scanCoherenceIssues` ajoute
  un `getTransits()` + un tri de séquence par item attaché (`ui.js:1694`) ; comme `getDayTour` reconstruit
  `getTransits` et trie les séquences à chaque appel, l'analyse tourne en `O(jours² × items)` environ —
  constat **A25** (même famille que `getNearestZoneInfo`, `state.js:1027-1050`).
- Sémantique affinée en v2.6 : une journée est « occupée » dès qu'une étape y passe, **jambe ou journée**
  (`ui.js:1668-1670`, commentaire `ui.js:1668`) : les faux « journées libres » de v2.4 disparaissent, au prix de
  signaler un jour de transport comme vide si sa nuit n'est pas marquée `isNightTransit`.

## 8. Services externes et latence

| Service | Points d'appel | Paramètres | Robustesse |
|---|---|---|---|
| **OSRM** `router.project-osrm.org` | un seul point d'appel : `fetchOsrmRoute()` (`state.js:1699-1740`), alimenté par `enrichTripWithOsrmRoutes()` (`ui.js:1808-1850`) | `route/v1/{car\|bicycle}/lng,lat;…?overview=false&alternatives=true&steps=false` (`state.js:1708`) ; profil choisi par `getOsrmProfile` (`1694-1697`) ; **timeout 4 000 ms** (`AbortController`, `1711-1712`) ; modes `Avion`/`Bateau`/`À pied` court-circuités avant requête (`1702-1704`) | échec → `null` + repli Haversine **silencieux** ; aucun retry ; requêtes **séquentielles** (1 par jambe + 1 par jour : un voyage de 30 jours ≈ 45 requêtes au démarrage) |
| **Nominatim** `…/search` | **9 URL construites** : `map.js:160, 183, 206, 229, 252` · `modals.js:980, 1053, 1126, 1199`. Les 4 premières sont **mortes par écrasement** : `searchEndpointAddress`/`searchSpotAddress`/`searchHotelAddress`/`searchBpAddress` existent dans `map.js` (`157, 180, 203, 226`) puis dans `modals.js` (`967, 1040, 1113, 1186`), chargé **après** (`pvi.html:744` puis `747`) → les versions `modals.js` gagnent (constat A15). Il ne reste en pratique que `searchLocation` (`map.js:249`) + les 4 `modals.js` | `format=json&q=…` uniquement : **ni `limit`, ni `accept-language`, ni `email=`, ni throttle, ni cache** ; 5 résultats affichés (`slice(0,5)` : `map.js:166, 189, 212, 235, 258` · `modals.js:988, 1061, 1134, 1207`) | `try/catch` **seulement** dans les versions `modals.js` (`979`, `1052`, `1125`, `1197`) ; `map.js` n'en contient **aucun** (`searchLocation` peut lever) ; déclenchées **au clic** sur « Rechercher », pas à la frappe ; aucune limitation de débit → 429 possible (usage non conforme aux CGU Nominatim : pas d'identifiant) |
| **Tuiles OSM** `{s}.tile.openstreetmap.org/{z}/{x}/{y}.png` | `ui.js:150-152`, créée dans `window.onload` (`ui.js:119-154`) | une seule couche, attribution `© OpenStreetMap`, pas de `maxZoom` explicite | jamais changée au thème sombre : `updateMapTileLayer` est appelée **défensivement** (`ui.js:81-83`, garde `typeof`) mais **n'est définie nulle part** → tuiles claires en mode sombre |
| **CDN** Tailwind Play / Leaflet 1.9.4 / Font Awesome / exif-js / JSZip | `pvi.html:15` (Tailwind), `40` (Leaflet), `46` (exif-js), `49` (JSZip) + CSS en `16-30` | versions épinglées sauf Tailwind (`cdn.tailwindcss.com` = build à la volée, non reproductible) | copies locales présentes dans le dossier mais **non référencées** (§2.4) |

Conséquences de conception :

1. L'application **fonctionne sans réseau** pour tout ce qui est saisie, calendrier, distance à vol
   d'oiseau, carte (si tuiles déjà en cache) ; seules les durées de trajet et l'adressage dépendent
   d'Internet — l'architecture du repli est donc correcte, c'est sa **visibilité** qui manque
   (aucun badge « distance estimée » n'explique l'origine du chiffre) (?).
2. Aucun budget de requêtes n'est partagé : `enrichTripWithOsrmRoutes()` est invoqué **au chargement**
   (`ui.js:208`), **par le bouton de recalcul** (`ui.js:187` → `recalculateOsrmRoutes()`, `ui.js:9-34`)
   et **à chaque ouverture du roadbook** (`generateRoadbookContent`, `ui.js:1853`) ; comme
   `invalidateRouteCache()` vide tout (26 sites d'appel), chaque retouche de date, de mode ou de
   coordonnées déclenche une nouvelle salve complète au prochain rendu.
3. Aucune clé API, aucun service auto-hébergé : la disponibilité du planificateur est donc indexée
   sur celle des démos publiques OSRM/Nominatim.

## 9. Rendu, performance et complexité

### 9.1 Carte des zones de rendu

| Conteneur DOM | Producteur | Réf. | Contenu |
|---|---|---|---|
| `#timelineHeader` | `renderTimelineHeader` | `ui.js:309-365` | pastilles J+0…J+n, couleur de la zone couvrant le jour, libellé `J+n (date)` en conception / `date (J+n)` en consultation |
| `#tabContentStructure` | `renderStructureUI` | `ui.js:649-1201` | extrémités, zones + hôtels, transits inter-zones, récap distance/temps |
| `#tabContentPlanning` | `renderPlanningUI` | `ui.js:1302-1444` (+ `transitBannerEl` `1211-1243`, `tourRowEl` `1244-1300`) | jour sélectionné, étapes du jour, spots posés sur le transit, bons plans du jour |
| `#tabContentAllSpots` | `renderAllSpotsUI` | `ui.js:1465-1609` | inventaire affectés / non affectés, actions rapides |
| `#travelerView` | `renderTravelerUI` | `ui.js:415-638` | fiche du jour (programme, soleil, hébergement, itinéraire) |
| `#map` | `renderMapMarkers` | `map.js:6-106` | marqueurs extrémités/hôtels/spots/bons plans posés par `addTripMarker` (`map.js:466-479`), disques de rayon, polyligne globale |
| `#coherenceList` + `#alertBadge` | `checkCoherence` (rendu) ← `coherenceAlerts` + `coherenceEngineAlerts` | `ui.js:1624-1809` | alertes, compteur **et boutons d'action** (v3) |
| `#roadbookPrintArea` | `generateRoadbookContent` | `ui.js:1855-2086` | carnet imprimable |

Orchestration : `renderApp()` (`ui.js:367-385`) = bornage du jour sélectionné → mise à jour du badge
de durée → `renderTimelineHeader()` → **soit** la chaîne consultation (`renderTravelerUI`), **soit**
les cinq renderers conception (`renderStructureUI`, `renderPlanningUI`, `renderAllSpotsUI`,
`renderMapMarkers`, `checkCoherence`), puis `saveToLocalStorage()`. `renderApp()` ne touche **jamais** le
fond de carte : la couche de tuiles est créée une seule fois dans `window.onload` (`ui.js:150-152`), et
l'appel censé l'ajuster au thème, `updateMapTileLayer()` (`ui.js:81-83`, `pvi.html:732-733`), ne pointe
sur aucune définition (constat A13).

### 9.2 Complexité constatée

| Opération | Coût réel | Origine |
|---|---|---|
| `renderApp()` | O(totalDays × étapes/jour) | `calculateDayRoute` est rappelé pour **chaque** jour par `renderMapMarkers` (`map.js:64-66`) et par les totaux ; chacun de ces appels reconstruit `getTransits()` **et** la tournée du jour (`getDayTour`, `state.js:379-390`, rappelé en `state.js:1604`) |
| `calculateTotalTripDistance()` | O(totalDays × étapes) | `state.js:1677-1682` (une boucle de `calculateDayRoute`), appelé par l'en-tête, la carte et le roadbook |
| `calculateZoneTotalDistance(zone)` | O(nuits × étapes) **par zone** | `state.js:1666-1675` |
| `getTransits()` / `getZoneComputedDates()` | O(zones²) | `find` linéaire dans les boucles de zones (`state.js:1484-1540`, `1393-1461`) ; `getTransits` est rappelé **par jour** et **par tournée** |
| `getNearestZoneInfo()` | O(zones × items) par appel | rappelle `getZoneAnchorPoint` pour chaque zone (`state.js:1027-1050`) |
| `runClusteringAlgorithm()` | O(spots²) | double boucle imbriquée (`modals.js:725-737`) |
| `renderMapMarkers()` | O(hôtels + spots + bons plans) créations Leaflet | pas de `LayerGroup`, pas d'agrégation (`map.js:6-96`) |

**Aucun mémoïsage** : le même calcul de calendrier est refait jusqu'à 5 fois par rendu 🟡
(⚠️ non mesuré) ; avec ~20 jours et ~300 points, le goulot reste le réseau (OSRM séquentiel).

### 9.3 Conséquences pratiques

1. `renderApp()` **recrée tout le HTML** : perte du focus des champs, listes réinitialisées, flicker ;
   la surbrillance de localisation (`ring-4`, `ui.js:1985-1987`) est effacée par un re-render déclenché
   pendant ses 2 000 ms.
2. Le re-render complet est déclenché par des actions minimes (déplacer un spot d'une position,
   `attachMove`, `modals.js:1520-1529`, déclenché par les flèches de `tourRowEl`, `ui.js:1289-1290`),
   qui invalident en cascade tout le cache OSRM (`modals.js:1526`).
3. Les timeouts « magiques » (`150`, `200`, `300` ms autour de `map.invalidateSize()` — `ui.js:113`,
   `216`, `267`, `289`, `295`) sont des correctifs de dimensionnement Leaflet : nécessaires en
   l'absence de `ResizeObserver`, donc fragiles.

## 10. Machines à états de l'interface

### 10.1 Mode applicatif — `appState.viewMode` (`ui.js:246-271`)

| Transition | Effet DOM | Effet métier |
|---|---|---|
| `designer → traveler` | masque `#designerView`, affiche `#travelerView`, ajoute `hidden` à **tous** les `.designer-only` | `renderTravelerUI()` ; les renderers conception ne tournent plus, **sauf `checkCoherence()`** depuis v3 (`ui.js:383-385`) : le badge reste compté dans les deux modes, seul l'accès aux boutons d'action change d'écran |
| `traveler → designer` | inverse + `map.invalidateSize()` différé 200 ms | re-render conception complet |
| toute transition | — | `renderTimelineHeader()` + sauvegarde ; la frise change de libellé selon le mode |

### 10.2 Onglet gauche — `appState.activeTab` (`ui.js:87-115`)

`structure` ⇄ `planning` ⇄ `allspots` : les trois panneaux reçoivent `hidden`, le bouton actif est
**re-stylé par réassignation complète de `className`** (les classes utilitaires sont recopiées en dur,
trois fois), le renderer correspondant est appelé, puis `map.invalidateSize()` + `renderMapMarkers()`
après 150 ms, puis `renderTimelineHeader()`.

### 10.3 Focus carte — `appState.mapFocusMode` (`ui.js:273-290`)

Bascule la colonne de droite en `col-span-12 h-[85vh]` et masque la colonne de gauche ; icône
`fa-expand` ⇄ `fa-compress`. L'état est persisté et **réappliqué au chargement** (`ui.js:192-196`) en
remettant le flag à `false` puis en appelant `toggleMapFocus()` (double bascule détournée : le
résultat est correct mais le mécanisme est fragile).

### 10.4 Pointage carte — variable globale `mapPickMode` (`map.js:100-155`)

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> picking: startMapPick(type) ou startMapPickEndpoint()
    picking --> picking: bandeau de consigne visible, modales fermées
    picking --> idle: clic carte, onMapClick ecrit la coordonnee et rouvre la modale
    picking --> idle: cancelMapPick()
```

Valeurs : `endpoint_departure`, `endpoint_arrival`, `spot`, `hotel`, `bonplan` (`map.js:121-151`).
L'entrée en mode écrit la consigne en dur : `mapPickMode = type` puis
`document.getElementById('mapPickingNotice').classList.remove('hidden')` (`map.js:101`, `107`).
Particularités : (a) coordonnées arrondies à **6 décimales** (`toFixed(6)`) ; (b) un clic sur une
extrémité appelle `cleanOrphanTransitsAndTargets()` puis invalide le cache (`map.js:121-138`, `state.js:1690-1693`) ;
(c) **aucun échappement clavier**, seul le bouton « Annuler » (`cancelMapPick`, `map.js:112-115`) sort
du mode ; (d) le mode survit à un changement d'onglet ou de mode ; (e) le pointage d'un spot/hôtel/bon
plan **ne sauvegarde pas** : il remplit le champ puis rouvre la modale, l'utilisateur doit valider.

### 10.5 Cycle de vie des modales

`openModal(id)` / `closeModal(id)` = `classList.remove/add('hidden')` (`modals.js:10-22`) ; le fond
(`bg-slate-900/60`, ex. `pvi.html:287`) ne porte **aucun** gestionnaire de clic, seuls les boutons
« Annuler »/« Fermer » (`pvi.html:304`, `340`, `403`, `477`, `539`, `603`, `624`)
ferment réellement. Ni verrouillage du scroll, ni piège à focus, ni gestion de la touche Échap, ni
`aria-modal` (0 occurrence dans tout le projet — A20). Chaque ouverture **repose** les champs depuis
`appState` (`openSpotModal` `modals.js:28-79` : remise à zéro du formulaire puis pré-remplissage) : une saisie non
enregistrée est perdue sans alerte si la modale est rouverte ou si `renderApp()` passe par là.

## 11. Registre des modales et des formulaires

| Modale | Déclarée | Ouverture | Sauvegarde | Champs | Validation |
|---|---|---|---|---|---|
| `zoneModal` | `pvi.html:287` | `openZoneModal` `modals.js:309-330` | `saveZone` `modals.js:397-436` | `zoneId`, `zoneName`, `zoneDesc`, `zoneColor` (+ `applyZonePalette` `modals.js:342-392`, `quickZoneColor` `331-340`) | aucune ; le réordonnancement passe par `moveZoneOrder` (`ui.js:387-401`) et déclenche le remap des rattachements (§7.9) |
| `endpointModal` | `pvi.html:310` | `openEndpointModal` `modals.js:564-577` | `saveEndpoint` `modals.js:578-599` | `endpointType`, `endpointName`, `endpointLat/Lng`, `endpointSearchQuery` (+ bouton « Rechercher » `pvi.html:322`, pointage carte `startMapPickEndpoint` `map.js:100-105`) | aucune |
| `transitModal` | `pvi.html:346` | `editTransitModal` `modals.js:600-638` (+ `toggleNightTransitFields` `639-650`) | `saveTransit` `modals.js:651-703` | `transitId`, `transitName`, `transitMode`, `transitDesc`, `transitIsNightTransit`, `transitNightCount`, `transitFrom*`, `transitTo*` | aucune ; `nightCount` défaut 1 |
| `spotModal` | `pvi.html:409` | `openSpotModal` `modals.js:28-79` (+ `editSpot` `80-83`, `createSubSpot` `84-92`) | `saveSpot` `modals.js:93-146` | `spotId`, `spotName`, `spotLat/Lng`, `spotDesc`, `spotUrl`, `spotParentId`+`spotParentSearch`, `spotImgThumb` (photo `pvi.html:468`) ; le rattachement n'a plus de champ : il passe par `renderModalAttachment` (`modals.js:1271-1288`) puis `openAttachPicker` | aucune |
| `hotelModal` | `pvi.html:483` | `openHotelModal` `modals.js:193-229` | `saveHotel` `modals.js:234-286` | `hotelId`, `hotelName`, `hotelLat/Lng`, `hotelNights`, `hotelZoneSelect`, `hotelDesc`, `hotelUrl`, `hotelRadiusKm` | **zone obligatoire** (`modals.js:246-249`) |
| `bonPlanModal` | `pvi.html:545` | `openBonPlanModal` `modals.js:457-482` | `saveBonPlan` `modals.js:487-532` | `bonPlanId`, `bonPlanTitle`, `bonPlanLat/Lng`, `bonPlanCategory`, `bonPlanDesc`, `bonPlanUrl` (+ `bonPlanTargetSearch` disparu : rattachement par sélecteur) | aucune |
| `clusteringModal` | `pvi.html:609` | `openClusteringModal` `modals.js:704-706` | `runClusteringAlgorithm` `modals.js:708-784` | `clusterRadiusInput` (défaut 25, `pvi.html:616`), `clusterMinSpotsInput` (défaut 2, `pvi.html:620`) | défauts numériques uniquement (`modals.js:709-710`) |
| `attachPickerModal` | `pvi.html:631` | `openAttachPicker` `modals.js:1295-1327` (+ `closeAttachPicker` `1329`, `attachPickerFilter` `1330`) | `attachPickerPick` `modals.js:1459-1468` → `applyAttachment` `1471-1496` | `attachPickerSearch` (`pvi.html:641`), liste `attachPickerList` (`pvi.html:643`) fabriquée par `renderAttachPicker` (`modals.js:1357-1456`) | aucune : les valeurs sont encodées `'type|id'` et décodées en `1459-1468` |
| `coherenceModal` | `pvi.html:655` | `openCoherenceModal` `ui.js:117` | — | `coherenceList` (`pvi.html:658`) | — |
| `roadbookModal` | `pvi.html:665` | bouton `openPrintRoadbookBtn` (`ui.js:162-172`, handler **async**) | `window.print()` (`ui.js:181`) | `roadbookPrintArea` (`pvi.html:681`) | — |
| `helpModal` | `pvi.html:685` | `openHelpModal` `modals.js:786-807` | — | `helpModalContent` (`pvi.html:699`), rendu par `formatMarkdownToHtml` (`modals.js:808-822`) | message de repli si le `fetch` échoue |

### 11.1 Motif commun et angles morts

1. Pipeline d'enregistrement identique partout : lire les champs → construire/muter l'objet →
   `invalidateRouteCache()` → `closeModal` → `renderApp()` → `saveToLocalStorage()`.
2. **Écriture partielle volontaire** : éditer un spot réécrit `name, lat, lng, desc, url, parentId,
   imageBase64` mais **jamais** `attach` (`modals.js:114-120` ; la création démarre à `attach: null`,
   `modals.js:132`) ; l'affectation reste traitée à part (`modals.js:137`, puis `universalAssignSpot` /
   `unassignSpot` `171-181` et le sélecteur §7.7) — c'est ce qui garantit l'invariant du §4.3.
3. **Aucun contrôle de coordonnée** : `parseFloat('') → NaN` est accepté, persisté, puis propagé à
   Haversine (résultat `NaN`) ; le marqueur Leaflet correspondant ne s'affiche pas, sans message.
4. Un seul champ obligatoire dans toute l'application (`hotelZoneSelect`).
5. Deux mécanismes d'aide à la saisie **distincts** :
   - les autocomplétions **locales** : ne sont réellement branchées que `filterSpotParentOptions`
     (`modals.js:823-858`, sur `onfocus`/`oninput` de `spotParentSearch`, `pvi.html:430`) et le filtre du
     sélecteur de rattachement (`attachPickerFilter` `modals.js:1330`, `oninput` de `pvi.html:641`) ;
     `filterSpotTargetOptions` (`modals.js:865-868`) et `filterBpTargetOptions` (`916-919`) ne sont plus
     appelées par aucun écran, pas davantage leurs auxiliaires `_v24PeigneSpotSansAppel` (`869-908`) et
     `_v24PeigneBpSansAppel` (`920-959`) : **~90 lignes mortes** (constat A28). Les listes sont
     reconstruites par `innerHTML` à chaque frappe (pas de debounce, 🟡 sans coût réseau) ;
   - la recherche d'adresse **réseau** ne part qu'au clic sur un bouton « Rechercher »
     (`pvi.html:189`, `322`, `422`, `495`, `557`) : une requête Nominatim par clic, sans throttle ni
     cache (§8).

## 12. Pipeline photo & EXIF

| Étape | Implémentation | Réf. | Limite documentée |
|---|---|---|---|
| Sélection | `<input type="file" accept="image/*">` de la modale spot, `onchange="handlePhotoUpload(event, 'spot')"` | `pvi.html:468` → `modals.js:1476-1527` | un seul fichier (`modals.js:1477`), aucun contrôle de type/taille |
| Lecture EXIF | `EXIF.getData(file)` puis tags `GPSLatitude(-Ref)`, `GPSLongitude(-Ref)` | `modals.js:1480-1484` | le paramètre `type` ne vaut jamais autre chose que `'spot'` (`pvi.html:468` est le seul appel) : le garde `type === 'spot'` (`modals.js:1489-1492`) est donc **le seul chemin possible**, et l'absence de champ photo pour un hôtel ou un bon plan rend le géotagage impossible ailleurs que sur un spot |
| Conversion DMS→décimal | `convertDMSToDD(d,m,s,dir)`, signe inversé pour `S`/`W` | `modals.js:1529-1535` | suppose des tableaux `[deg,min,sec]` ; EXIF renvoie parfois des rationnels → 🟡 ⚠️ à confirmer sur JPEG réels |
| Redimensionnement | `FileReader` → `Image` → `canvas`, côté max **800 px** (`modals.js:1503`), `toDataURL('image/jpeg', 0.7)` (`1515`) | `modals.js:1496-1526` | JPEG forcé (perte transparence) ; **orientation EXIF non lue** (aucun `getTag('Orientation')`) → photos pivotées possibles 🟡 |
| Stockage | base64 dans `spot.imageBase64`, donc dans l'enregistrement IndexedDB | lu de la vignette visible `modals.js:103-108`, écrit en `120` / `131`, re-prévisualisé en `65-67` | ~100-200 ko/image, réécrits par l'auto-save 5 s |
| Retrait | `removeSpotImage` (`modals.js:182-192`) ; `saveSpot` relit la vignette visible | `modals.js:103-108` | si la prévisualisation est masquée au moment de l'enregistrement, `imageBase64` est **écrasé à `null`** (`modals.js:105`, `120`) |
| Export | base64 extraite dans `images/spot_<id>.jpg`, remplacée par `imagePath` | `modals.js:1627-1632` (dans `exportZIP`, `1610-1652`) | allège le `.pvi` (et supprime `routeCache`) ; l'import les réinjecte (`modals.js:1785-1792`) |
| Import | relecture de chaque `imagePath` du ZIP en `data:image/jpeg;base64,…` | `modals.js:1785-1792` | bloc conditionné à la présence d'un ZIP (`1784`) et à `prepared.state.spots || []` (`1785`) : plus de `TypeError` sur paquet sans tableau `spots` (constat A22 clos) ; un média absent ou illisible est seulement compté (`missingMedia`, `1789`, `1791`) et signalé en fin d'import (`1829`) — il n'annule plus le voyage. Le MIME est **toujours** `image/jpeg`, quelle que soit l'extension du fichier relu (`1790`) 🟡 |

## 13. Algorithmes remarquables

### 13.1 Clustering « zones suggérées » (`runClusteringAlgorithm`, `modals.js:708-784`)

1. Paramètres lus avec défauts : rayon **25 km** (`modals.js:709`), minimum **2 spots** (`710`).
2. **Périmètre** : les seuls spots sans rattachement — `appState.spots.filter(s => !isItemAttached(s))`
   (`modals.js:714`, prédicat `state.js:237`) : le contrat `attach` a supprimé la sonde des tables
   journalières v1. Si aucun : `alert('Tous les spots sont déjà rattachés…')`, fermeture de la modale et
   sortie (`modals.js:716-720`).
3. Regroupement glouton : pour chaque spot non visité, on agrège **tous** les spots à distance
   Haversine ≤ rayon, puis on les marque visités (`modals.js:725-742`, boucle imbriquée `730-737`).
   O(n²). **Ce n'est pas DBSCAN** : aucune propagation (pas de transitivité), et le résultat dépend de
   l'ordre de `appState.spots`.
4. Les groupes plus petits que le minimum sont **abandonnés en silence** (`modals.js:739-741`) : ni
   message ni trace — les spots correspondants restent simplement libres (donc ré-éligibles).
5. Par cluster retenu : création d'une `Zone` « Cluster k (n spots) » avec couleur **aléatoire**
   (`Math.random()`, `modals.js:748` — seul générateur de couleur hors palette du §13.2, constat A29) et
   d'un `Hotel` « Hôtel suggéré Cluster k » au **barycentre arithmétique** des spots, `nights = 1`,
   `radiusKm` = rayon saisi (`modals.js:757-771`).
6. **Les spots ne sont rattachés à rien** : aucun `attach` n'est écrit (`modals.js:747-772`). Le
   clustering crée des secteurs que le seul mécanisme de proximité (§7.3) reliera après coup.
7. Aucun « annuler » : `invalidateRouteCache()` (`modals.js:774-776`) puis `closeModal` + `renderApp()` +
   `saveToLocalStorage()` (`modals.js:781-783`) persiste immédiatement ; la suppression se fait ensuite
   zone par zone.

### 13.2 Palette de couleurs des zones (détail dans `DOC_REVERSE.md`)

- `buildZoneColorPool` (`state.js:1145-1177`) : grille HSL 360/5 × `SATS [58,70,82]` ×
  `LIGHTS [42,49,56]` (`1151-1153`), filtrée sur le contraste WCAG avec le blanc **et** avec `#0f172a`
  (`MIN_CONTRAST = 3.0`, `1155-1156`), dédoublonnée à ΔE < 3 (`1162-1168`), triée par éloignement de la
  teinte graine (`SEED_HUE = 245`, `1170-1174`).
- `computeZoneNeighborMatrix` (`state.js:1179-1196`) : matrice binaire « distances Haversine <
  `NEIGHBOR_RADIUS_KM` (100 km) » sur les ancres de zone, ancres invalides traitées « non voisines »
  (`1190`).
- `buildDistinctPalette` (`state.js:1198-1239`) : glouton *farthest-point* en CIE Lab ; le ΔE à un
  voisin géographique est **pondéré par `NEIGHBOR_WEIGHT = 1.55`** dans le score `min` (`1223`) ; si le pool est
  plus petit que le nombre de zones, les seuils de contraste sont **relâchés 3.0 → 2.0 → 1.0**
  (`state.js:1202-1204`) ; `SOFT_WARN_ZONE_COUNT = 12` (`state.js:1065`) déclenche l'avertissement de
  saturation dans la modale de zone (`modals.js:353-354`), et `NEIGHBOR_RADIUS_KM` sert aussi au
  message d'aide de la modale de zone (`modals.js:389`).
- ⚠️ Le **seul** endroit produisant une couleur hors palette est le clustering (`modals.js:748`).
- 🟡 `ZONE_PALETTE.MIN_DELTA_E` (`18`, `state.js:1062`) est **déclaré mais jamais lu** : le
  dédoublonnage du pool utilise un seuil `3` écrit en dur (`state.js:1165`). Modifier `MIN_DELTA_E`
  n'a donc aucun effet (constat A23).

## 14. Contrôle de cohérence (`coherenceAlerts` + `checkCoherence`, `ui.js:1624-1809`)

Exécuté à chaque `renderApp()` **dans les deux modes** (`ui.js:383-385`, constat A16 clos en v3) : le badge
ne peut plus rester périmé en consultation. Les règles détaillées et leur moteur parallèle sont analysées
en §7.10 ; on n'en rappelle ici que la surface et les angles morts.

| # | Règle | Sévérité | Réf. / action corrective |
|---|---|---|---|
| 1 | Zone sans hébergement **et** non couverte par un transit de nuit (`comp.nightTransitConsumed > 0`, `ui.js:1631`) | `danger` (rouge) | `ui.js:1633-1641` · « Ouvrir le secteur » → `openZoneModal(zone.id)` (`1639`) |
| 2 | Spot d'une journée du séjour (`checkinDay ≤ d < checkinDay + nights`) distant de plus de `hotel.radiusKm` (défaut 50, `ui.js:1644`) de **`zoneHotels[0]`** (`ui.js:1643`) | `warning` (ambre) | `ui.js:1647-1661` · « Choisir un autre conteneur » → `openAttachPicker(dayCid(d), …)` (`1656-1657`) |
| 3 | Journée dont la **tournée** est vide (`getDayTour(d).length === 0`, jambe comprise) et sans transit de nuit | `info` (bleu ciel) | `ui.js:1667-1682` · « Ouvrir ce jour » → `currentSelectedDay` + `renderApp()` (`1678-1679`) |
| 4 | **(v3)** Les trois classes du moteur `scanCoherenceIssues` : `orphans`, `outOfRange`, `offTrack` (§7.10) | `danger`, `danger`, `warning` | `ui.js:1696-1712`, `1714-1726`, `1728-1745` · réparation `attachRepairNearest`, ramener au dernier jour / rendre libre, sélecteur, « Voir le point » |

Restitution : compteur sur `#alertBadge` (masqué si 0 — `ui.js:1766-1770`) puis liste `#coherenceList`
(`ui.js:1772-1809`) : une ligne = un `<div>` au style calculé par `coherenceRowClass` (`ui.js:1748-1756`),
un `<p>` posé en `innerText` (`ui.js:1788`) et les boutons d'action créés en `createElement` /
`addEventListener` (`ui.js:1791-1805`), identifiés `coherence-<clé d'anomalie>-<clé d'action>`
(`ui.js:1798`). Le conteneur est vidé par `innerHTML = ''` (`ui.js:1774`) qui ne reçoit jamais de donnée :
pas d'exécution HTML possible de ce côté. Message
« ✅ Aucune anomalie détectée ! » quand la liste est vide (`ui.js:1777-1780`).

Angles morts :

- la règle 2 n'examine **que le premier hôtel** de la zone (`ui.js:1643`) ;
- les **bons plans** ne sont jamais testés en distance (filtre `itemType === SPOT`, `ui.js:1648`) ; la
  règle 1 du moteur, elle, couvre spots **et** bons plans (`state.js:828-853`) ;
- les trois classes du moteur sont affichées depuis v3, mais **la promesse texte reste plus large que
  l'écran** : `reportLegRemap` (« réparation proposée dans l'analyse de cohérence », `state.js:883-885`)
  ne tient que s'il reste au moins une jambe — sans trajet, l'orphelin n'offre que le sélecteur ou la
  localisation (`ui.js:1703`) ;
- la réparation « Rattacher au trajet le plus proche » est **géométrique, pas intentionnelle** :
  `nearestLegForItem` choisit la jambe la plus courte (`state.js:798-808`), pas celle que l'utilisateur
  visait, et ne tient compte ni de la chronologie ni du rayon de confort de l'hôtel ;
- aucune règle sur les coordonnées `NaN`, les `hotel.zoneId` orphelins, l'ordre chronologique
  géographiquement incohérent, les nuits d'hôtel sans point, les modes non routables ;
- les alertes ne sont ni persistées, ni horodatées, ni exportables. Elles sont en revanche recalculées
  dans les **deux** modes depuis v3 (`ui.js:383-385`) : l'angle mort du badge périmé (A16) est fermé.

## 15. Génération du roadbook (`generateRoadbookContent`, `ui.js:1855-2086`)

1. **En-tête** (`ui.js:1855-1887`) : la fonction est `async` et commence par `await enrichTripWithOsrmRoutes()`
   (`ui.js:1856`) — **ouvrir le roadbook déclenche donc une salve de requêtes OSRM** avant la sérialisation
   HTML ; puis nom du voyage, date pivot, durée et distances totales (`calculateTotalTripDistance`, `1860`).
   Le gabarit entier est ouvert par trois lignes de convention (`1864-1866`) : aucune donnée de l'état
   n'atteint `innerHTML` sans passer par une primitive de lavage.
2. **Synthèse par zone** (`ui.js:1889-1922`) : pour chaque zone, `calculateZoneTotalDistance` + résumé
   des nuits, liste des hôtels (`1913`, noms et descriptions passés par `esc`), liens `h.url` rendus par
   `roadbookUrlLine` (`1914`) ; couleur de la bordure gauche via `safeColor(zone.color, '#6366f1')` (`1896`).
3. **Déroulé jour par jour** (`ui.js:1925-2038`) : pour chaque jour, `calculateDayRoute(day)` puis :
   - bandeau du jour (`1946-1961`) : date longue, total jour via `getEffectiveDistanceAndDuration("day_"+day, …)`
     préfixé `🚗` quand la valeur vient d'OSRM, nu en km « à la volée » sinon (`1956`), badge zone
     (`1958`) — la couleur de fond et la couleur de texte viennent **de la même valeur lavée**
     (`dayZoneColor` `1944`, `dayZoneText` `1945`), ce qui supprime le texte blanc-sur-blanc qu'un
     `zone.color` invalide pouvait produire ;
   - encart transit (`1963-1980`) : **seul `dayRoute.transits[0]` est affiché** (`1964`) — un jour avec
     deux jambes n'en montre qu'une (même limite qu'à l'écran, §7.4) ;
   - encart hébergement actif (`1983-1985`, avec `activeHotel.radiusKm || 50`) ;
   - **« Tournée du jour » (`1987-2021`) : depuis v2.6 le roadbook lit `dayRoute.tour`
     (`ui.js:1936-1939`, commentaire « le roadbook suit la même tournée fusionnée que l'onglet Planning »)
     — les spots d'étape de jambe et les spots du jour ne sont plus listés deux fois comme en v2.4 ;
     chaque ligne est numérotée `idx + 1` sur l'index **dans la tournée** (`2011`), marquée
     « (étape de jambe) » en ambre quand `row.kind === ATTACH_KIND.TRANSIT` (`1995`, `2011`), et
     distance par segment via `dayRoute.segmentsDistances[idx]` + `getSegmentOsrmData("day_<n>", idx, …)`
     (`1996`, `2001`) ; **les bons plans rattachés à une jambe sont donc comptés dans les index mais
     filtrés de l'affichage** (`if (row.itemType !== ITEM_TYPE.SPOT) return;`, `1993`) ;
   - encart « Bons Plans du jour » (`2026-2040`) issus du même `tour`.
4. **Répertoire global** (`ui.js:2044-2084`) : tous les spots puis tous les bons plans, sans filtre.
5. Le résultat est écrit d'un bloc dans `#roadbookPrintArea` (`ui.js:2085`) ; les sauts de page sont
   pilotés par les classes `.page-break` / `.avoid-break` définies **deux fois** dans `pvi.css`
   (`pvi.css:127-136` puis `196-223`, deux blocs `@media print` redondants 🟡).

Observations :

- la fonction construit **un unique chaînage de HTML** (`let html = \``, `ui.js:1867`) avec images base64
  embarquées : l'ouverture du roadbook reste le point le plus coûteux de l'application en mémoire et en
  temps, sans pagination paresseuse (`getTotalDays()` bouclé en entier, `ui.js:1925`) ;
- **toute donnée issue de l'état est lavée** depuis la vague 1 de A1 : textes via `esc()`, couleurs via
  `safeColor()`, URL via `roadbookUrlLine` (`ui.js:2157-2167`, protocole refusé → mention
  « lien masqué (protocole non autorisé) » et plus `href="javascript:…"`), images via `roadbookImageBlock`
  (`ui.js:2170-2178`, seul un `data:image/…;base64,` s'affiche, sinon mention explicite), et les liens
  gagnent `rel="noopener noreferrer"`. Le gabarit reste une chaîne — c'est le seul rendu du projet qui
  doive l'être, parce qu'il est copié tel quel dans la fenêtre d'impression ;
- le proof du harnais : rubrique `E2` (`tests/test_v26_ui.js:709`), qui injecte
  `<img src=x onerror=alert(1)>`, une URL `javascript:`, une couleur `red; background:url(javascript:…)`
  et une image `data:text/html`, puis vérifie que rien de tout cela n'atteint `innerHTML` du gabarit.
- avant la vague 1, `formatMarkdownToHtml` (`modals.js:816-832`) était le seul autre gabarit à chaîne
  échappé **après coup** : il l'est désormais **avant** la conversion (constat A21, §17).

## 16. Qualité, tests, conventions

| Aspect | Constat |
|---|---|
| Tests automatisés | **Deux harnais maison** dans `tests/`, sans framework, sans `package.json`, sans CI : `test_v26_state.js` (**489** lignes, 5 rubriques — `A. Schema + conversion v1 -> v2`, `B. Ecriture unique + tournee du jour`, `C. Remap par position de jambe`, `D. Cohérence et libellés` (+ gardes d'import A3), `E. Calendrier J+n : trains de nuit` — **36 assertions**) et `test_v26_ui.js` (**1 455** lignes — `A. Rendus`, `E. Roadbook`, `E2. Roadbook lavé` `:709`, **`F. Persistance + import confirmé` `:740`**, `G. Contrats DOM` `:879`, **`Purge` `:904`**, **`Handlers inline pvi.html` `:951`**, **`Handlers de gabarit JS` `:981`**, `G2. Cohérence branchée` `:1154`, `H. Non-régression complète` `:1215`, `I. Carte` `:1229`, `J. Rendus hostiles` `:1380` — **53 validations** à l'exécution, **89/89** verts avec le harnais d'état). Les ancres `:ligne` de cette ligne sont les seules tenues à jour ; les autres rubriques se retrouvent au titre. Lancement manuel : `node tests/test_v26_state.js` puis `node tests/test_v26_ui.js` ; aucun runner, aucun rapport, aucun seuil. |
| Mécanique des harnais | Les sources sont lus **tels que sur disque** et évalués dans un contexte `vm` : `state.js` seul, sans DOM ni IndexedDB (`tests/test_v26_state.js:21-38` exporte 39 noms — les trois gardes d'import A3 y figurent depuis le 2026-12-10) ; puis `state.js` + `modals.js` + `ui.js` sur faux DOM, `map.js` écarté au démarrage car Leaflet réel est impossible (`tests/test_v26_ui.js:2-10`) — la rubrique `I` l'évalue **en fin de parcours** dans le même contexte, avec un stub Leaflet qui enregistre les popups et les chaînes `divIcon` (`tests/test_v26_ui.js:268-288`, `:314-315`) ; le faux DOM marque le HTML provenant de `textContent` (`_fromText`, `:70`, `:89`) pour que la rubrique `J` ne compare que de vrais `innerHTML`, et il retient **chaque** nœud créé (`allEls`, `:41-43`, `:55`) — sans quoi les gabarits `createElement` dépourvus d'`id` échapperaient au contrôle. Assertion maison `ok(label, fn)` qui compte `pass`/`fail` et affiche les deux premières lignes de pile (`test_v26_ui.js:29-36`). ⚠️ `assert.deepStrictEqual` est **réassigné** en `assert.deepEqual` pour absorber la différence de prototypes entre contextes (`test_v26_state.js:10-12`, `test_v26_ui.js:26`) : les comparaisons ne sont plus strictes. ⚠️ Le stub IndexedDB du harnais UI ne résout ses requêtes **que** quand le pompage de timers tourne (`settle`, `:646`) : un `await` direct sur `saveToLocalStorage()` y suspendrait le test sans erreur — c'est ce qu'a coûté le premier câblage du cas A3, et ce que contourne `runImport()` (`:827-832`). Rien ne vérifie le rendu visuel, les styles, le vrai IndexedDB ni les requêtes réseau. |
| Lavage côté harnais | La rubrique `J` (`tests/test_v26_ui.js:1380`) rejoue **tous** les rendus avec un état hostile — `<img src=x onerror=alert(1)>` dans les noms, `javascript:` dans les URL, `data:text/html` dans les images, coordonnées écrites en texte, identifiants contenant `'`, et un `currentSelectedDay` qui tente de fermer le `onclick` (`:1412-1413`) — puis refuse toute balise dans le HTML produit (`:1424-1428`, la portion fautive est citée dans le message d'échec), tout `href="javascript:`, toute couleur non lavée dans un `style`, tout argument non numérique dans un `centerMapOnCoords` ou un `dayCid` (`:1429-1446`). La rubrique `I` (`:1229`) fait la même chose pour la carte, popup comprise (`:1320-1338`). C'est ce vidage élargi à tous les nœuds qui a révélé le dernier libellé échappé tardivement (`ui.js:1227`). |
| Outillage | Aucun bundler, aucun formateur, aucun lint, aucune CI ; `pvi.html` charge les scripts directement, dans l'ordre (§2.4) ; `ui.planning.js` (379 lignes, `renderPlanningByDay`, `detachSpotFromDay`…) n'est référencé par **aucune** balise `<script>` → troisième copie morte de l'onglet Planning, déclarée HORS SERVICE en tête de fichier depuis la purge (constat A10) |
| Types | JavaScript `var`/`let` non typé, aucune JSDoc de type ; `parseFloat`/`parseInt` sans contrôle de `NaN` à l'écriture (`modals.js:97-98` spot, `238-244` hôtel, `491-492` bon plan, `582-583` extrémité, `661-666` transit, `709` clustering), mais complétions défensives à la lecture dans `normalizeState` (`state.js:614-635`) ; le contrat `attach` est validé par `normalizeAttachments` (`state.js:523-…`) plutôt que par le type |
| Conventions de nommage | anglophone pour la structure (`zones`, `hotels`, `dailyItineraries`), **francophone pour le métier** (`bonsPlans`, `transit_dep_first`, `modeValues` en français) ; identifiants DOM en camelCase préfixés par l'entité (`spotLat`, `hotelNights`) ; les helpers v2.4 marqués `_v24…` ont **disparu du code chargé** avec le peigne (purge 2026-12-10) et les homonymes entre code chargé et code mort ne survivent plus que dans `ui.planning.js` (`getZoneForDay` : `state.js` **et** `ui.planning.js:300`) |
| Commentaires | en français, denses dans `state.js` (règles métier, leçons numérotées type « leçon de ARC-19 », `state.js:1688`) ; les quatre fichiers chargés portent bien un en-tête de bloc, mais **figé sur l'intention d'origine** : « Version finale avec gestion complète du Night Transit » (`state.js:3`), « Version mise à jour avec prise en charge des transits de nuit » (`modals.js:3`, `map.js:3`) — **aucune mention du schéma v2.6 ni du contrat `attach`** ; seul `modals.js` est découpé en sections numérotées (`// 1. GESTION DES MODALES`, `modals.js:6-8`) |
| Journalisation | 89 appels `console.*` dans les quatre fichiers chargés, sans niveau ni commutateur ; le chemin chaud carte est bavard (`quickAdd`, `map.js:321-365`) et **chaque vidange du cache écrit une ligne** (`state.js:1756`) — donc 20 à 30 lignes par session ; aucun préfixe de module, le log de production et celui des harnais se ressemblent |
| Gestion d'erreur | `try/catch` concentrés dans `state.js` (9 blocs : service worker `8`, IndexedDB `85`, `116`, `133-163`, lecture `194`, OSRM `1726`) et dans `modals.js` (15 blocs : lecture photo `813`, clustering `935`, autocomplétion d'adresses `1008`, `1081`, `1154`, export `1575`, import `.pvi` segmenté par étapes avec message causal — `fail` + `PVI_IMPORT_CAUSES`, `modals.js:1688-1703`, images `1731-1735` — et rollback si `renderApp()` lève, `modals.js:1761-1767`, le refus du gate A3 court-circuitant tout cela en `1719-1723`) ; **zéro** `try` dans `map.js` (les cinq `fetch` Nominatim de `map.js:160-252` peuvent lever) et **un seul** `catch` dans `ui.js` (recalcul OSRM, `ui.js:24`). Réponses utilisateur : 14 `alert(` bloquantes / 7 `confirm(` dans le code chargé, plus un bandeau non bloquant `showAppFeedback` (`state.js:857-865`) appelé à **12 reprises** — démarrage (`ui.js:196`), rattachements (`state.js:877-884`, `modals.js:1402`, `1413`, `1429`, `1440`, `1450`, `1463`), import (`modals.js:1721` annulé, `1780` migré) : deux régimes d'information coexistent pour un même événement, l'un modal et bloquant, l'autre éphémère — et l'import `.pvi` combine les deux (`showAppFeedback` **puis** `alert`, `1780` puis `1783`/`1790`) |
| Accessibilité | contraste des couleurs de zone calculé pour le texte (§13.2), thème sombre ; mais **0 `aria-*`, 0 `role`, 0 `alt`, 0 `tabindex`** dans `pvi.html` et les quatre fichiers applicatifs (comptage outillé), **43 `<label>` dont aucun avec `for`**, **aucune écoute `keydown`/`Escape` nulle part** (les modales sont insensibles à Échap et ne se ferment pas au clic sur le fond), `openModal`/`closeModal` = simple `classList.add/remove('hidden')` sans piège à focus ni restitution du focus à la fermeture (`modals.js:10-22`) 🟠 |
| Performance | Aucune mémoïsation. `renderApp()` rejoue **tout** l'arbre à chaque opération : garde de jour + `renderTimelineHeader`, puis soit la vue voyageur (`renderTravelerUI`, qui calcule **tous** les jours et `getDayContextDescription` pour chacun), soit les cinq rendus du mode concepteur (`renderStructureUI` + `renderPlanningUI` + `renderAllSpotsUI` + `renderMapMarkers`), puis `checkCoherence()` **dans les deux modes** depuis v3, puis `saveToLocalStorage()` — le tout en synchrone (`ui.js:367-387`) ; sauvegarder une modale déclenche `renderApp()` (**18 sites** dans `modals.js`, de `144` à `1748`). Les chemins chauds sont recalculés à chaque appel : `getZoneAnchorPoint` / `getNearestZoneInfo` (`state.js:980-1025`, `1027-1050`) sont invoqués à **chaque clic carte** (`map.js:104`, `145`) sans cache de l'ancre ni de la matrice de distances ; `coherenceAlerts` rappelle `getDayTour` par jour dans une double boucle (`ui.js:1645`, `1666`), puis `scanCoherenceIssues` balaye toute la banque (`ui.js:1691`). Les tracés OSRM partent **en boucle `await` séquentielle**, une jambe par jambe puis un jour par jour (`ui.js:1813-1828`, `1830-1849`), sans `Promise.all`. L'écriture IndexedDB est elle aussi **full-state** (`state.js:125-134`, `154-163`) 🟡 (constat A25) |
| Frictions UX | `prompt()`/`alert()`/`confirm()` natives pour les flux structurants (cf. ligne « Gestion d'erreur ») ; chiffrage des km affiché comme un chiffre exact alors qu'il s'agit d'un ordre de grandeur routier (§7.6) ; **plus aucune limite** de points par jour ni par zone : `dayMaxSpots` a disparu du schéma v2.6 (0 occurrence dans le projet, modale de zone incluse) et `dayTypes.spotsCount` n'est qu'un **budget indicatif** affiché en badge (§10.1) ; la règle « un seul trajet par jour » n'est **jamais vérifiée à l'écriture** — elle n'existe qu'en lecture, par `transits.filter(…)[0]` (`state.js:1545-1546`, `ui.js:445-446`, `626-627`, `1924-1925`, `1953`), alors que le calcul de tournée sait gérer une liste (`state.js:1606-1608`, `ui.js:784-786`) : un 2ᵉ trajet posé le même jour est donc compté mais invisible (constat A26) ; `saveToLocalStorage()` jamais attendue (A4) ; 5 `required` seulement dans tout le HTML (§11.1) ; aucun `Ctrl+Z` ni historique (une suppression de zone est définitive) |

## 17. Registre des constats (priorisés)

31 constats, dont **8 clos** (A2 et A22 en v2.6 par la refonte de l'import, A31 par le correctif de
calendrier, A16 et A24 par la passe v3, **A23 et A28 par la purge du 2026-12-10** — constante et bloc
morts supprimés plutôt que raccords, **A3 par le gate de confirmation du 2026-12-10**) et **A1 fermé
sur tout le code chargé** par la vague 1 de lavage
(primitives `state.js` en fin de fichier, §15), d'une passe d'audit, puis de la suppression du dernier
vecteur mort du build (peigne v1, doublons de `map.js`). Reste hors champ : `help.html` (A21) et
`ui.planning.js` (A10, **non chargé**). Il ne demeure **aucun 🔴 P1 ouvert** — le dernier, A3, est clos
depuis le 2026-12-10 — mais **2 🟠 P1** restent là (A4, A5 — persistance et coordonnées écrites sans
contrôle ; A5 n'est corrigé **que** sur le chemin des
bornes) et un socle 🟠/🟡 de P2-P3.
Ordre de traitement conseillé : **A4 → A5** (frontière d'écriture et données écrites, en étendant à
spot / hôtel / bon plan la validation déjà posée sur `saveEndpoint`), puis A10 (dernier fichier mort),
puis A6/A7 (cache, services), le reste en fonction des irritants utilisateurs. L'écriture confirmée
qu'A3 a ajoutée à l'import **ne dispense pas** de A4 : elle garantit que l'utilisateur n'est pas
surdé, pas que le disque a accepté.

| # | Constat | Impact utilisateur | Sév. | Preuve |
|---|---|---|---|---|
| A1 | 🟢 **fermé en vague 1 sur tout le code chargé** — plus aucune donnée de l'état n'est interpolée brute dans `innerHTML`, un `href`, un `src`, un `style` ou un gestionnaire en ligne. Les popups de carte sont des nœuds `createElement` (`map.js:421-462`) et l'unique chaîne Leaflet (`L.divIcon`) ne reçoit que des constantes internes + `coordArg` (`map.js:395-415`) | un `.pvi` tiers ne peut plus exécuter de HTML/JS à l'ouverture ; les **44** gestionnaires de gabarit restants prennent leurs arguments via `jsArg()` | 🟢 P1 → 🟢 **clos sur le build** (reste : `help.html`) | primitives en fin de `state.js` ; fabricants de marqueurs dans `map.js` (rubrique `I` du harnais) ; roadbook et rendus automatiques de `ui.js` (`esc`, `safeColor`, `jsArg`, `dayIndex`) — **les numéros de ligne de cette preuve sont périmés, cf. règle d'ancres en tête** ; preuves `tests/test_v26_ui.js:1156` (rubrique `I`), `:711` (`E2`), `:1312` (`J` — le vidage parcourt désormais **tout** nœud créé, pas seulement ceux porteurs d'un `id`), `:900` (chaque `onclick` de gabarit pointe sur une fonction définie). **Non couvert** : il ne reste que `ui.planning.js` (A10, **non chargé**, schémas pré-A1 intacts) et l'injection du fichier `help.html` (A21) — le peigne v1, dernier vecteur mort du build, a été supprimé (A28) |
| A2 | ✅ **clos en v2.6** — `accept=".pvi,.zip,.json"` : le format est désormais déterminé par **signature binaire** (`PK\x03\x04`, `modals.js:1620-1622`), un fichier plat est décodé comme JSON (`1624-1626`), et le ZIP tolère `voyage.json` / `data.json` / `state.json` ou **un unique `.json` à la racine** (`PVI_ENTRY_CANDIDATES` `1607`, `1634-1647`) | plus de message trompeur sur `voyage.json` | ✅ clos | `modals.js:1613-1654` vs `pvi.html:140` |
| A3 | ✅ **clos le 2026-12-10** — l'écrasement est **demandé avant d'être commis** : le gate arrive après lecture et validation du paquet (donc avec le vrai nom du voyage entrant), ne sonne que si le voyage affiché porte des saisies (`tripHasData`), dénombre ce qui est perdu (`describeTripContents`), et un refus laisse tout en place + vide le champ fichier. Le rollback mémoire sur échec de `renderApp()` reste en dessous | plus de voyage perdu par un `.pvi` valide mais faux ; reste que la copie de secours **persistante** n'existe pas (cf. A4 pour l'écriture) | 🔴 P1 → ✅ clos | `modals.js:1709-1724` (gate), `1740`/`1764` (`previous` + restauration), `1769` (`saveToLocalStorage()` attendue) ; gardes `state.js:903-932` ; preuves `tests/test_v26_state.js` rubrique `D` (3 cas) et `tests/test_v26_ui.js:798-877` (parcours complet refus → confirmation → voyage vide) |
| A4 | `saveToLocalStorage()` jamais attendue ni catchée | perte silencieuse si quota (photos base64) | 🟠 P1 — **prochaine cible de la roadmap** | définition `state.js:127-147` (`resolve()` inconditionnel, `130-136`), appel nu `ui.js:380` ; 27 des 28 sites ignorent la promesse (§6.2) |
| A5 | `parseFloat` non validé sur les coordonnées | `NaN` persisté, marqueurs et distances cassés | 🟠 P1 — **corrigé sur les bornes** (name + `±90`/`±180` + champ vide refusé, `modals.js:571-608`), reste ouvert sur spot / hôtel / bon plan | `modals.js:97-98` (spot), `238-239` + `244` (hôtel), `491-492` (bon plan) ; l'extrémité ne passe plus par `parseFloat` nu (preuves `tests/test_v26_ui.js:1026`, `:1262`) ; repli d'affichage `coordPair` (`state.js` fin de fichier) |
| A6 | `invalidateRouteCache()` vide **tout** le cache et est appelée sur toute micro-modification | N+M requêtes OSRM séquentielles à chaque édition | 🟠 P2 | définition `state.js:1743-1748` + **22 sites d'appel** (17 `modals.js`, 3 `ui.js` `18`/`131`/`393`, 1 `map.js` `148`, 1 `state.js` `953`), dont 14 sous garde `typeof … === 'function'` |
| A7 | `isCacheStale` écrit 6 fois, lu 0 fois (sauf normalisation à l'import) | aucune alerte « durées périmées » alors que le drapeau existe pour ça | 🟠 P2 | `state.js:53`, `623`, `1745` ; `ui.js:22`, `203` ; `modals.js:1748` |
| A8 | Identifiants `préfixe_<Date.now()>` | collision possible (créations en série dans la même milliseconde) | 🟡 P2 | `modals.js:124` (spot), `265` (hôtel), `418` (zone), `510` (bon plan) ; seuls les clusters ajoutent un suffixe (`750`, `763`) |
| A9 | Nuits lues uniquement sur le **premier** hôtel de la zone | nuits d'un 2ᵉ hôtel ignorées du calendrier, donc des dates de zone et de l'alerte de cohérence | 🟡 P2 | `state.js:1403-1404` (`hotels.find(… zoneId)`), répliqué `ui.js:1629-1644` |
| A10 | `ui.planning.js` (**379** lignes, dernière mouture du vieil onglet) n'est chargé par **aucune** balise `<script>` de `pvi.html`, alors qu'il redéclare `getZoneForDay`, `getDaySpots`, `getTransits`-like et `detachSpotFromDay` ; depuis la purge, il appelle en outre **deux fonctions qui n'existent plus** (`unassignSpot`, `unassignBonPlan`) — réinclure le fichier lèverait une `ReferenceError` | risque de corriger le mauvais fichier ; ~380 lignes de dette à purger | 🟡 P2 — **en-tête « HORS SERVICE » posé** (`ui.planning.js:1-11`), fichier conservé pour l'historique | `ui.planning.js:196`, `300`, `323` ; liste des scripts vérifiée par `tests/test_v26_ui.js:823` (rubrique « Purge », point 6) |
| A11 | Fuseau déduit de la longitude (`Math.round((lon + 7.5) / 15)`, `state.js:1369`), DST calée sur le mois uniquement et désactivée sous l'équateur (`1376-1382`) | heures de lever/coucher de soleil fausses de ±1 h hors Europe, davantage en Amérique du Sud / Asie du Sud-Est | 🟡 P2 | `state.js:1368-1382`, consommé par `getSunTimes` (`state.js:1280-1345`) |
| A12 | `manifest.json` / `sw.js` référencés mais absents | installation et offline réel impossibles, 404 en console | 🟡 P2 | §2.3 |
| A13 | Tuiles jamais adaptées au thème sombre : la couche est créée **une seule fois** (`ui.js:144`) et rien ne la remplace à la bascule. L'appel fantôme à `updateMapTileLayer` a été **supprimé** de `ui.js` et du `<script>` inline de `pvi.html` (2026-12-10) : il ne reste pas de fonction à écrire par-dessus, mais un vrai manque | carte éblouissante de nuit, bascule de thème sans effet sur la carte | 🟡 P3 (inchangé — le symptôme demeure, l'illusion de correctif a disparu) | `ui.js:76` (commentaire de purge), `ui.js:144` (`L.tileLayer`) ; `toggleTheme` / `updateThemeUI` désormais définis **une seule fois**, en `ui.js` |
| A14 | Re-render intégral à chaque action : `renderApp()` rejoue toute l'application, y compris l'onglet non affiché | perte de focus dans un champ en cours de saisie, flicker, passage à l'échelle limité | 🟡 P3 | `ui.js:361-381` ; **18 appels** depuis `modals.js` (`144`, `166`, `279`, `291`, `334`, `369`, `429`, `444`, `525`, `540`, `606`, `707`, `792`, `1420`, `1432`, `1454`, et les deux de l'import — validation `1762`, restauration `1765`) |
| A15 | Doublon `searchSpotAddress`/`searchHotelAddress`/`searchBpAddress`/`searchEndpointAddress` : **supprimé le 2026-12-10** — les quatre copies de `map.js` (jamais exécutées, masquées par `modals.js` chargé après lui) sont parties, il ne reste qu'un exemplaire par fonction. Subsiste : Nominatim est appelé sans `limit` / `accept-language` / `email=` / throttle / cache | modifier la recherche d'adresse dans `map.js` n'a plus d'effet de masque ; résultats non localisés, 429 possibles | 🟡 P3 (doublon **clos**, paramètres restants) | un seul `function search*Address` par nom, vérifié par `tests/test_v26_ui.js:823` (rubrique « Purge », point 3) ; `modals.js` §« recherche d'adresse » |
| A16 | ✅ **clos en v3** — `checkCoherence` était suspendu en mode consultation | le badge d'alerte restait affiché mais périmé dès que l'on passait en consultation après une édition (contradiction avec EF-Q-02 / EF-Q-08) | ✅ clos | `checkCoherence()` sorti de la branche `else` de `renderApp` (`ui.js:379`, commentaire de justification `377-378`) ; preuve `tests/test_v26_ui.js:966` (rubrique G2 : même jeu d'anomalies dans les deux modes) |
| A17 | `imageBase64` remis à `null` si la prévisualisation est masquée à l'enregistrement | perte de photo | 🟡 P3 | `modals.js:103-108`, écriture `120` |
| A18 | Somme des km d'une zone sur `]checkin, checkout[` : journée d'arrivée **et** journée de transit exclues | la somme des distances sectorielles est inférieure à la distance totale du voyage, sans explication à l'écran | 🟡 P3 | `state.js:1666-1675` (boucle `1671`), §7.8 |
| A19 | Roadbook : seul `dayRoute.transits[0]` est publié, et les items de tournée non-`spot` sont filtrés de la liste | jour à deux jambes amputé ; bons plans d'étape absents du carnet alors qu'ils pèsent dans les index | 🟡 P3 | `ui.js:2005-2006` (`transits[0]` du roadbook), `ui.js:1367-1368` (même lecture dans le planning) (+ §7.4, §15) |
| A20 | Accessibilité absente : 0 `aria-*` / `role` / `alt` / `tabindex`, pas d'Échap, pas de piège à focus, `label` sans `for` | navigation clavier et lecteurs d'écran inutilisables | 🟡 P3 | comptage global ; `modals.js:10-22` |
| A21 | 🟡 **partiellement clos en vague 1** — `formatMarkdownToHtml` (`modals.js:816-832`) échappe désormais le texte **avant** ses remplacements Markdown : une balise présente dans la source ne peut plus survivre à la conversion. `openHelpModal` (`modals.js:786-807`) continue d'insérer `help.html` **tel quel** quand le fichier commence par `<` (`807`) — choix assumé : `help.html` est un fichier livré au même titre que `pvi.html`, pas une donnée importée | un fichier d'aide remplacé dans le dossier n'est plus exécuté que dans la branche « HTML cru » ; la branche Markdown est saine | 🟡 P3 | `modals.js:794`, `799`, `807`, `816-832` |
| A22 | ✅ **clos en v2.6** — l'import n'itère plus sur l'état brut : `prepareImportedState` valide la structure (`modals.js:1751-1752`), **refuse un schéma plus récent** (`1755-1758`), migre ou normalise **avant** tout usage (`1759-1763`) ; les images sont lues sur `prepared.state.spots` (`1800`) et l'échec de rendu ramène l'état précédent (`1832-1838`) | le message d'échec nomme l'étape fautive (`PVI_IMPORT_CAUSES`, `1678-1685`) au lieu d'un `TypeError` générique | ✅ clos | `modals.js:1750-1764`, `1777-1795`, `1832-1838` |
| A23 | ✅ **clos le 2026-12-10, par suppression** — `ZONE_PALETTE.MIN_DELTA_E` était mort (la séparation des couleurs est fixée par un `3` en dur) ; la clé a été retirée du schéma plutôt que raccordée | plus de réglage fantôme : la seule valeur qui compte est celle du code | ✅ clos | `ZONE_PALETTE` (`state.js`, section palette) ; nom interdit par `tests/test_v26_ui.js:823` |
| A24 | ✅ **clos en v3** — réparation automatique **prévue puis branchée** : `nearestLegForItem` (choix de la jambe la plus proche) et `attachRepairNearest` sont appelés par la modale de cohérence, qui affiche désormais `orphans` / `outOfRange` / `offTrack` | l'annonce d'une réparation non déclenchable est devenue réalité : chaque anomalie du moteur a son bouton (EF-Q-03, EF-Q-04) | ✅ clos | moteur `scanCoherenceIssues` (`state.js:815`), choix de jambe `nearestLegForItem` (`state.js:792`) ; mapping + actions `ui.js:1735-1799` (`attachRepairNearest` en `1743` et `1776`), renderer `checkCoherence` `ui.js:1805-1851` ; preuves `tests/test_v26_ui.js:926`, `937`, `945`, `947` + `tests/test_v26_state.js:318`, `327` ; libellé d'import `modals.js:1782` désormais exact |
| A25 | Chemins chauds non mémoïsés : `getZoneAnchorPoint` / `getNearestZoneInfo` reconstruits à chaque appel, `getDayTour` rappelé jour par jour dans la double boucle de `coherenceAlerts`, écriture IndexedDB **full-state** ; la v3 ajoute un `scanCoherenceIssues` complet par rendu (garde de coût : `nearestLegForItem` n'est calculé que pour les lignes orphelines ou hors jambe, jamais pour toute la banque) | latence de saisie à chaque pointage carte, analyse de cohérence en O(jours² × items), trame complète sérialisée à chaque sauvegarde | 🟡 P3 | `state.js:972-1017` (`getZoneAnchorPoint`), `state.js:1019-1042` (`getNearestZoneInfo`), `ui.js:1660`/`1736` (scan appelé à chaque rendu), `state.js:127-147` (sérialisation d'`appState` entier) |
| A26 | **Un seul trajet par jour** est réellement pris en compte : le second posé le même jour entre dans les distances mais n'est **jamais affiché ni routé** ; aucune règle d'écriture ne l'empêche (la limite par zone/jour `dayMaxSpots` a d'ailleurs disparu du schéma v2.6) | deux trajets coexistent, l'un est invisible ; l'écart est d'autant plus difficile à comprendre que le chiffre, lui, est compté | 🟡 P2 | `state.js:1536-1537` puis `1597-1598` (`transits[0]` retenu, le reste ignoré), `ui.js:442` (même lecture en vue voyageur), `ui.js:1367-1368` et `2005-2006` (planning, roadbook) |
| A27 | Chimères d'API : la première citée, `updateMapTileLayer` appelée **sans être définie nulle part**, a été **purgée le 2026-12-10** (symbole interdit par le harnais) ; il reste 31 garde-fous `typeof fn === 'function'` qui masquent ce genre d'erreur au lieu de la révéler, 43 `<label>` sans `for`, 5 `required` dans tout le HTML, 0 `aria-*` | comportement attendu absent sans signal ni message à l'écran ; formulaire incohérent | 🟡 P3 (réduit) | garde-fous `typeof fn === 'function'` (31 occurrences, §1) ; `tests/test_v26_ui.js:823` interdit le symbole disparu et vérifie la liste des scripts chargés ; comptage `pvi.html` |
| A28 | ✅ **clos le 2026-12-10** — les ~90 lignes mortes d'autocomplétion d'après contrat `attach` (`filterSpotTargetOptions` + `_v24PeigneSpotSansAppel`, `filterBpTargetOptions` + `_v24PeigneBpSansAppel`, `selectSpotTarget`, `selectBpTarget`) sont **supprimées**, et avec elles les huit ids `spot/bpTarget*` qui ne correspondaient à aucun nœud | le rattachement n'a plus qu'un seul chemin d'écriture (`openAttachPicker` → `applyAttachment`) ; la revue de code ne peut plus croire la recherche de conteneurs implémentée deux fois | ✅ clos | absence vérifiée sur les cinq fichiers du build par `tests/test_v26_ui.js:823` (rubrique « Purge », points 1-2) |
| A29 | Couleur de zone générée par `Math.random()` dans le clustering : seule rupture du contrat de palette contrastée, alors que la palette existe pour éviter l'aléa | deux zones voisines peuvent sortir du pool ; aucun contrôle de contraste sur cette couleur | 🟡 P3 | `modals.js:748` vs `state.js:1145-1239` |
| A30 | OSRM : le trajet d'une **journée** est toujours demandé en profil `Voiture` (`ui.js:1889`) alors que les **jambes** respectent le mode (`ui.js:1868`) ; sans `legs` renvoyés, la distance est repartie **au prorata** des Haversine et `isOsrm` reste vrai (`state.js:1785-1792`) | durées et km journaliers surévalués à vélo ; l'UI ne peut pas distinguer une mesure réelle d'un prorata | 🟡 P3 | `ui.js:1853-1900` (`enrichTripWithOsrmRoutes`), `state.js:1693-1695` (modes court-circuités), `state.js:1772-1800` (`getSegmentOsrmData`, prorata en `1785-1792`) |
| A31 | ✅ **clos** — le calendrier comptait **deux fois** la nuit d'un train de nuit inter-zones : `nightTransitDeparture` avançait déjà `currentDay` (`state.js:1458`) et `nightTransitArrival` décalait encore le checkin de la zone atteinte (`state.js:1441`, avant correctif) | une journée entière sautait à chaque transit de nuit (secteur atteint en J+8 au lieu de J+7), le jour sauté s'affichait « hors secteur » et `getTotalDays()` comptait `nightCount` jours de trop | ✅ clos | corrigé `state.js:1440-1441` (décalage réservé à `index === 0`), §7.1 règles 1-3 + 6 ; preuves : `tests/test_v26_state.js:362` (6 cas) et `.pvi` réel (Erevan J+8 → J+7, 16 → 15 journées) |

## 18. Ce que la rétro-conception révèle de l'intention

1. **Le modèle mental du produit est chronologique, pas géographique** : une *zone* n'est pas un lieu
   mais une **étape** (`zones[i]` → transit → `zones[i+1]`), et le rattachement spatial des points se
   déduit à la volée par proximité (§7.3). Ce choix unique explique à la fois la simplicité de la
   saisie (aucun périmètre à dessiner) et plusieurs limites (A9, A11, règle 2 du §14).
2. **Tout le calendrier est une fonction pure de `pivotDate`** : aucune date n'est stockée ailleurs,
   donc changer la date de départ reprogramme le voyage entier sans risque d'incohérence — intention
   délibérée et bien tenue ✅.
3. **Le réseau est partout traité comme une amélioration optionnelle** : Haversine sert de socle,
   OSRM/Nominatim de couche de confort. Le « offline-first » est donc réel pour les distances et les
   données, même si la PWA ne l'est pas (A12).
4. **La surcouche `customTransits` plutôt que l'édition en place** (transit calculé à la volée +
   dictionnaire d'exceptions, §7.4) est la décision la plus élégante du dépôt : les transits
   structurels ne peuvent pas être corrompus, tout en autorisant le forçage du jour, du mode, de la
   nuit et des coordonnées. Contrepartie : aucun nettoyage, un transit orphelin reste affiché.
5. **Le rendu est pensé comme un tout jetable** : ni composants, ni diff, tout est reconstruit
   (`renderApp`). C'est simple et garantit l'absence d'état désynchronisé, et c'est exactement ce qui
   coûte cher en performance et en ergonomie de saisie (A14).
6. **Deux publics sont supposés** (concepteur en amont, voyageur sur place) mais l'ergonomie n'est
   outillée que pour le premier : le mode consultation n'a ni recherche, ni mode hors-ligne réel, ni
   géolocalisation de l'utilisateur, alors que c'est le scénario « sur la route ».
7. **Le cahier des charges (`prompt.txt`) décrit un produit légèrement plus ambitieux que celui livré** :
   quatre règles annoncées ne sont pas appliquées — limite de points par jour et distance maximale entre
   zones (A26 : `dayMaxSpots` a purement disparu du dépôt, le seuil de 200 km n'est comparé à aucune
   constante), regroupement spatial des zones suggérées (A29), exécution d'expression dans le harnais
   (A9), fuseau « Europe/Paris » pour le calcul de soleil (A11). Pour chacune, le repreneur doit
   trancher : rétablir la règle, ou corriger le contrat (§5.3).

## 19. Index des points d'entrée à connaître

| Besoin | Fonction | Réf. |
|---|---|---|
| **Laver une donnée avant affichage** (le premier réflexe à avoir dans tout gabarit) | `esc` (texte/attribut), `jsArg` (chaîne d'un gestionnaire en ligne), `safeHref`, `safeDataImg`, `safeColor`, `coordArg` / `coordPair`, `centerClickAttr` / `rowRevealClickAttr`, `intValue` / `dayIndex`, `safeFileToken` | `state.js:1810-1960` (13 primitives, ~251 appels) |
| Comprendre l'amorçage | `window.onload` | `ui.js:119-244` |
| Changer une règle de calendrier | `getZoneComputedDates` | `state.js:1393-1461` |
| Changer la définition d'un transit | `getTransits` (surcouche + jambes + `leg`/`label`) | `state.js:1484-1540` |
| Changer la chaîne d'étapes d'un jour | `calculateDayRoute` | `state.js:1601-1664` |
| Changer le rattachement point → conteneur | `setAttachment` (seule écriture) / `getDayTour` (lecture unifiée) | `state.js:291-317` / `state.js:379-390` (avec `getLegsForDay` `370-373`) |
| Changer le sélecteur de rattachement (UI) | `openAttachPicker` + `renderAttachPicker` + `attachPickerPick` | `modals.js:1310-1343`, `1372-1473`, `1474-1485` |
| Changer le rattachement point → zone | `getZoneAnchorPoint` / `getNearestZoneInfo` | `state.js:980-1025` / `state.js:1027-1050` |
| Changer le routage OSRM | `getOsrmProfile` / `fetchOsrmRoute` / `enrichTripWithOsrmRoutes` | `state.js:1694-1697`, `state.js:1699-1739` / `ui.js:1811-1853` |
| Changer la lecture d'une distance (cache vs Haversine) | `getEffectiveDistanceAndDuration` / `getSegmentOsrmData` | `state.js:1759-1779` / `state.js:1781-1809` |
| Changer la conversion v1 → v2 | `migrateStateV1ToV2` / `normalizeAttachments` | `state.js:592-612` / `state.js:523-590` |
| Ajouter un champ à une entité | couple `open*Modal` / `save*` dans `modals.js` : spot `28`/`93`, hôtel `193`/`234`, zone `309`/`397`, bon plan `457`/`487`, extrémité `564`/`578`, trajet `600`/`651` |
| Ajouter une règle de validation | `coherenceAlerts` (règle) + `coherenceEngineAlerts` (moteur) + `checkCoherence` (rendu) | `ui.js:1624-1686` / `ui.js:1693-1746` / `ui.js:1763-1809` (badge `#alertBadge` `1766-1770`, liste `#coherenceList` `1772-1809`, identifiant de bouton `coherence-<anomalie>-<action>` `1798`) |
| Changer le format `.pvi` | `exportZIP` / `readPviPayload` + `prepareImportedState` + `importZIP` | `modals.js:1625-1686` / `1701-1738` / `1750-1764` / `1766-1863` |
| Changer le carnet imprimé | `generateRoadbookContent` + `@media print` | `ui.js:1855-2086` / `pvi.css` |
| Changer la palette de zones | `ZONE_PALETTE` + `buildZoneColorPool` / `computeZoneNeighborMatrix` / `buildDistinctPalette` | `state.js:1056-1066` + `state.js:1145-1177`, `1179-1196`, `1198-1239` |
| Changer le rendu carte | `renderMapMarkers` / `onMapClick` (+ `addTripMarker` / `buildMarkerPopup` / `buildMarkerIcon` depuis A1) | `map.js:6-106` / `map.js:127-165` / `map.js:395-479` |
| Cadrer automatiquement la carte | `shouldFitBoundsOnce` + `fitBounds` | `map.js:95-106` |
| Changer d'onglet gauche (structure / planning / spots) | `switchLeftTab` | `ui.js:87-115` |
| Basculer concepteur ↔ consultation | `switchViewMode` | `ui.js:246-271` |
| Mode « focus carte » (plein écran mobile) | `toggleMapFocus` | `ui.js:273-290` |
| Changer de thème (seule préférence hors `appState`) | `toggleTheme` / `updateThemeUI` | `ui.js:76-84` / `ui.js:68-74` |
| Déclencher un recalcul OSRM manuel | `recalculateOsrmRoutes` (bouton `#recalculateOsrmBtn`) | `ui.js:9-33`, branchement `ui.js:185-188`, `pvi.html:119` |

## 20. Constantes et valeurs « magiques »

| Valeur | Signification | Réf. |
|---|---|---|
| `4000` ms | timeout des requêtes OSRM | `state.js:1704` (dans `fetchOsrmRoute`, `state.js:1691-1731`) |
| `5000` ms | auto-save IndexedDB périodique — **en plus** de l'écriture à chaque `renderApp()` | `ui.js:222-231` |
| `150` / `200` / `300` ms | recalcul de taille Leaflet (`invalidateSize`) après changement d'onglet, de mode, de focus carte, et à l'amorçage | `ui.js:113`, `295` (150) ; `ui.js:267`, `289` (200) ; `ui.js:216-222` (300) |
| `2000` ms | durée de la surbrillance (`ring-4`) lors de la localisation d'un point | `ui.js:2116-2123` |
| `50` km | rayon de confort d'un hôtel : valeur proposée à l'ouverture **et** repli si la saisie est vide — mais le jeu de démo livre `radiusKm: 15` | `modals.js:217`, `244` ; `state.js:40` |
| `25` km / `2` spots | défauts du clustering, portés par les **attributs HTML** des champs, relus sans contrôle de borne à l'exécution | `pvi.html:616`, `620` ; lecture `modals.js:709-710` |
| `100` km / `1.55` / `3.0` / `12` | rayon de voisinage, poids de la matrice, contraste minimum, seuil d'alerte (`ZONE_PALETTE`) | `state.js:1048-1058` |
| `18` (`MIN_DELTA_E`) | **disparue en v2.6** : l'unique référence à cette constante jamais lue est supprimée — le vrai seuil reste codé en dur (voir A23) | `state.js:1048-1058` |
| `3` | écart ΔE en deçà duquel une couleur est dédoublonnée : le **vrai** seuil, en dur | `state.js:1157` |
| `72` / `49` | saturation et luminosité de la couleur « graine » de la palette | `state.js:1138` |
| `800` px / `0.7` | borne de redimensionnement et qualité JPEG des photos | `modals.js:1484`, branches `1486-1490`, écriture `1496` |
| `['voyage.json','data.json','state.json']` | noms d'entrée cherchés dans le `.pvi`, puis « unique `.json` à la racine » | `modals.js:1604`, `1631-1642` |
| `48.591 / 2.217` | Ollainville : point de départ par défaut, repli de `departurePoint` à la normalisation, **et** amorce de la vue carte si la première zone n'a pas d'ancre | `state.js:33`, `613`, `903` ; `ui.js:146-152` |
| `43.8333 / 5.7833` | Manosque : arrivée par défaut, coordonnées de l'hôtel de démo | `state.js:34`, `40`, `614` |
| `48.8566 / 2.3522` | **disparu en v2.6** : le repli « Paris » des extrémités à l'import cède la place au repli normalisé Ollainville / Manosque | — |
| `2025-11-22` | `pivotDate` par défaut (état initial et gabarit v1) | `state.js:30`, `911` |
| `new Date()` (UTC) | `pivotDate` de repli quand l'état importé n'en porte pas | `state.js:618` |
| `6371` km | rayon terrestre de la formule de Haversine | `state.js:967` |
| `90.833` ° | zénith solaire (réfraction atmosphérique) de la formule NOAA | `state.js:1305` |
| `23.45` / `9.87` / `7.53` / `1.5` / `720` | coefficients NOAA (déclinaison, équation du temps, midi solaire) | `state.js:1295`, `1298`, `1314` |
| `+7.5` puis `/15` | arrondi du fuseau déduit de la longitude (voir A11) | `state.js:1369` |
| `1440` | modulo de normalisation des minutes en heure locale | `state.js:1335` |
| `86400000` ms | calcul du jour de l'année (`dayOfYear`) | `state.js:1353` |
| `1` nuit | `nightCount` par défaut des trois transits construits (départ, inter-zones, retour) | `state.js:1496`, `1508`, `1527` |
| `60` km | seuil au-delà duquel une jambe est signalée « hors piste » (`COHERENCE`) | `state.js:819`, lu `849` |
| `6` décimales | arrondi des coordonnées lues au clic sur la carte (`toFixed(6)`) | `map.js:122-151` |
| `5` (résultats) | nombre de propositions Nominatim affichées (`slice(0, 5)`) | `map.js:166`, `189`, `212`, `235`, `258` ; `modals.js:988`, `1061`, `1134`, `1207` |
| **aucune** limite de photo | `handlePhotoUpload` ne teste que la présence du fichier : ni poids, ni type MIME avant la conversion base64 | `modals.js:1549-1551` (aggrave A4) |
| `2` / `1` | `STATE_SCHEMA_VERSION`, `DB_VERSION`, et les clés IndexedDB `mainState` / copie `mainState.v1.bak` | `state.js:24`, `64-68` |
| **disparue** | `dayMaxSpots` (« 10 spots / jour » du cahier) : plus aucun porteur dans le dépôt, modale de zone comprise ; seul `dayTypes.spotsCount` subsiste comme **budget indicatif** | 0 occurrence (recherche globale) ; §4.2, constat A26 |
| `200` km | distance max **annoncée** entre deux zones : aucune constante, aucun test, nulle part ; la seule borne exercée est `radiusKm` (confort hôtelier) | §7.3, constat A26 |

## 21. Liens avec les autres documents

| Document | Contenu | Complémentarité |
|---|---|---|
| `DOC_REVERSE.md` | historique des correctifs déjà appliqués (palette de zones §1-8, frise collante §9) et mesures d'efficacité (ΔE mini 29.6 → 64.5) | porte les **preuves d'exécution** des algorithmes décrits ici au §13.2 |
| `prompt.txt` | cahier des charges initial + contrat JSON documentaire | à confronter au §5.3 pour mesurer l'écart intention/implémentation |
| `help.html` | guide utilisateur, chargé à l'exécution par `fetch` ; `openHelpModal` (`modals.js:786-807`) détecte un fragment HTML (`/^\s*</`) et l'insère tel quel, sinon le passe à `formatMarkdownToHtml` (`modals.js:808-822`) | vocabulaire métier côté utilisateur, à confronter aux noms de code (§4) ; le HTML d'aide est injecté **sans échappement** (A1, A21) |
| `.clinerules` | contraintes de méthode de l'agent (pas de scripts pour éditer, blocs de 150-200 lignes, documentation externe) | origine du présent fichier (§0) |

## 22. Limites de cette analyse et vérifications restantes

Ce document est issu d'une **lecture statique** complétée, depuis, par l'exécution des deux harnais
(`tests/`) : rien n'est jamais exécuté **dans un navigateur**, donc les points suivants
restent à confirmer avant d'être traités comme des faits (marqués ⚠️ dans le texte) :

| À vérifier | Comment | Section concernée |
|---|---|---|
| Décalage d'un jour du calendrier selon le fuseau de la machine | ouvrir un voyage avec `pivotDate` proche d'un changement de DST sur une machine UTC-5 / UTC+8, comparer la frise | §7.1 |
| Fiabilité de `convertDMSToDD` sur des JPEG d'appareils photo réels (rationnels EXIF) | uploader 3-4 photos géolocalisées issues de téléphones différents | §12 |
| Orientation EXIF non appliquée | uploader une photo prise en mode portrait, vérifier le rendu de la vignette | §12 |
| Coût réel d'un `renderApp()` et d'un roadbook de 30 jours × 300 spots | profilage Performance + `console.time` temporaire | §9.2, §15 |
| Fréquence réelle des erreurs 429 Nominatim / timeouts OSRM | observation réseau (onglet Network) en enchaînant des recherches d'adresse et des rechargements | §8 |
| Nombre réel de requêtes OSRM émises au chargement (N transits + M jours) | comptage dans l'onglet Network après rechargement à froid | §8, A6 |

Limites méthodologiques assumées :

1. Les comptages (fonctions, handlers, `innerHTML`, `console.log`) sont issus de recherches textuelles
   `^function` / `onclick=` : les fonctions fléchées anonymes et les handlers attribués par
   `addEventListener` ne sont pas tous comptés.
2. Les lignes de référence correspondent à l'**état du dépôt à la date d'analyse** ; tout ajout
   décale les numéros. Les ancres sont données avec le nom de fonction pour retrouver la position.
3. **Inversé par la passe A1** : des *payloads* sont désormais injectés et rejoués à chaque exécution du
   harnais (`tests/test_v26_ui.js`, rubriques `E2` `:709`, `I` `:987`, `J` `:1103`) — A1 n'est plus un
   simple constat de code. Cela reste un test de **rendu** dans un faux DOM Node : ni navigateur réel, ni
   exécution JavaScript (le harnais vérifie les chaînes produites, pas le comportement d'un parser HTML
   complet), ni `.pvi` réel passé par la modale d'import.
4. `leaflet.js`, `jszip.min.js`, `exif-js.js`, `cdn.tailwindcss.com_3.4.17.js`, `all.min.css` et
   `ui.zip` sont traités comme des artéfacts tiers (§2.4) et ne sont pas analysés.
5. **Passe de re-vérification** : tous les compteurs du §1 (`222` fonctions déclarées dont `210` sur code
   chargé, `90` `innerHTML`, `12 alert` / `7 confirm`, `46 + 99 onclick`, `89 appels console.*`,
   `43 <label>` sans `for`, `0 aria-*`) — chiffres relevés **à cette passe**, §1 portant l'état courant —,
   les lignes du §6.2 (`31` appels à `saveToLocalStorage()`, `30` à `renderApp()`, `26` à
   `invalidateRouteCache()`), du §16 et du §20 ont été ré-exécutés par
   balayage regex sur l'état courant du dépôt ; les lignes invérifiables ont été **supprimées** du §20
   plutôt que conservées « à titre indicatif ».
6. **Passe v2.6** : les §9, §16, §17, §19 et §20 ont été repris ligne à ligne après l'import de la
   refonte. Ce qui en est sorti : le registre passe à **30 constats** (A2 et A22 clos, A13 et A16
   reformulés après vérification que `updateMapTileLayer` n'est définie nulle part et que la branche
   `traveler` de `renderApp` appelle bien `renderMapMarkers`), `dayMaxSpots` disparaît du document
   (**zéro** occurrence dans le dépôt), le repli « Paris » des extrémités est remplacé par Ollainville /
   Manosque (`state.js:622-623`), et trois affirmations d'inventaire ont été **infirmées** par la
   re-lecture : `showAppFeedback` est bien appelée (12 sites, dont `ui.js:202` et `modals.js:1475-1536`),
   `initMap` et `refreshTileLayer` n'existent pas (la carte se crée en ligne dans `window.onload`,
   `ui.js:149-152`), enfin `toggleTheme` est défini deux fois (`pvi.html:726-735`, `ui.js:76-84`) au
   profit de la seconde.
7. **Passe de clôture v2.6** (§5, §12-§15, §16, §19) : les ancres des flux import/export, du pipeline
   photo, du clustering, de la palette, du contrôle de cohérence et du roadbook ont été reprises au
   caractère près (fin réelle de `exportZIP` `modals.js:1652`, boucle d'images d'import `1785-1792`,
   rubriques du roadbook `ui.js:1759-1790` / `1794-1907` / `1909-1949`) ; les tailles des deux harnais
   sont corrigées (`tests/test_v26_state.js` **367** lignes, `tests/test_v26_ui.js` **879** lignes —
   re-exécutés le 2026-12-09 : **61/61 verts**) et `ui.planning.js` confirmé à **373** lignes. Un balayage
   final de la totalité des références `fichier:ligne` du document ne laisse **aucune** ancre hors bornes.
8. **Correctif de calendrier (A31, fermé)** : le double comptage des nuits d'un train de nuit inter-zones
   (§7.1, règles 1 et 3) faisait sauter une journée à chaque transit de nuit. `state.js:1440-1441` ne décale
   plus le `checkinDay` que de la **première** zone ; la nuit reste consommée une seule fois par
   `state.js:1458`. Le fichier garde sa mensuration d'avant correctif — **1 809 lignes**, toutes les ancres
   `state.js:ligne` du document restent exactes au caractère près. Le harnais d'état passe de 27 à **33** cas
   (rubrique `E. Calendrier J+n : trains de nuit`, `tests/test_v26_state.js:362`, fichier porté à **454**
   lignes) ; `getZoneComputedDates` est sortie de l'API testée (`test_v26_state.js:29`). Re-exécutés le
   2026-12-09 : **67/67 verts** (33 + 34). Vérification sur `.pvi` réel : secteur atteint remonté de J+8 à
   **J+7**, `getTotalDays()` ramené de 16 à **15** journées, plus aucune journée sans secteur.
9. **Passe v3 (A24 + A16, fermés)** : le moteur `scanCoherenceIssues` est branché à l'écran. `ui.js` est
   réorganisé en trois temps — calcul (`coherenceAlerts`, `ui.js:1621-1683`), classes du moteur
   (`coherenceEngineAlerts`, `ui.js:1690-1743`), rendu (`checkCoherence`, `ui.js:1760-1806`) — chaque
   anomalie portant désormais ≥ 1 action corrective (`attachRepairNearest`, `openAttachPicker`,
   `applyAttachment`, `openZoneModal`, `locateAndHighlightItem`) ; `checkCoherence()` est sorti de la
   branche `designer` de `renderApp()` (`ui.js:383-385`) pour que le badge reste juste en consultation.
   `attachRepairNearest` quitte la liste du code mort (§3.1, §7.10, §14). Le panneau ne construit plus
   aucune donnée en `innerHTML` (`innerText` en `ui.js:1785` et `1798`), ce qui retire une ligne de la
   liste A1. `ui.js` passe de **2 010** à **2 134** lignes ; `tests/test_v26_ui.js` de **879** à **939**
   lignes et de 34 à **39** cas (rubrique `G2. Cohérence branchée`, `tests/test_v26_ui.js:862`).
   Re-exécutés le 2026-12-09 : **72/72 verts** (33 + 39). ⚠️ Les ancres `ui.js:` **postérieures à `1683`**
   ont été reprises une à une (cohérence, OSRM `1808-1850`, roadbook `1852-2075`, constante `2106-2112`) ;
   celles de la tranche `386`–`1610` portent un décalage de **+2** non repris, signalé en tête du
   document et à corriger à la prochaine passe d'alignement.
10. **Vague 1 de A1 (frontière de confiance)** : treize primitives de lavage apparaissent en fin de
    `state.js` (`1810-1960` — `esc`, `safeHref`, `safeDataImg`, `safeColor`, `finiteCoords`, `coordArg`,
    `coordPair`, `centerClickAttr`, `rowRevealClickAttr`, `jsArg`, `safeFileToken`, `intValue`, `dayIndex`)
    et sont désormais appelées **251 fois** (regex des appels sur les quatre fichiers chargés, définitions
    déduites). Les cinq popups de carte passent en `createElement` (`map.js:383-479`), le
    roadbook et les rendus automatiques de `ui.js` sont échappés à la source, `getGoogleMapsUrl` /
    `getGeoUrl` (`state.js:1136-1137`) ne concatènent plus de coordonnées brutes, et
    `formatMarkdownToHtml` échappe avant de convertir. Leçon consignée dans le code : `esc()` est
    **insuffisant** dans un gestionnaire en ligne (le décodage des entités HTML précède la compilation du
    JavaScript de l'attribut) — c'est `jsArg()` qui tient ce rôle. Effet de bord corrigé au passage : un
    marqueur dont les coordonnées ne sont pas des nombres n'est plus posé, alors qu'un `NaN` faisait
    échouer `renderMapMarkers` et vidait la carte (A5). Tailles après passe : `state.js` **1 960**,
    `modals.js` **1 863**, `ui.js` **2 192**, `map.js` **479** ; `onclick=` dans les gabarits 99 → **47**.
    `tests/test_v26_ui.js` passe de 939 à **1 178** lignes et de 39 à **44** cas (rubriques `E2`
    `:709`, `I` `:987`, `J` `:1103` — la dernière rejoue tous les rendus avec un état hostile).
    Re-exécutés le 2026-12-09 : **77/77 verts** (33 + 44), `node --check` OK sur les quatre fichiers.
    A1 devient 🟡 (reste le code mort A10/A15/A28 et la branche HTML-crue de A21, partiellement clos) ;
    les ancres `ui.js:` au-delà de `1610` prennent **+3**, `modals.js:` **+8** / **+15** — règle énoncée
    en tête du document, §1, §5, §7.10, §14, §15, §16, §17, §19 et §20 réaligés en conséquence.
11. **Passe d'audit de A1 (même jour)** : balayage avec des motifs neufs — attributs autres que
    `onclick`/`href`/`src` (`onchange` des deux `select` et du `input type=color`, `title`, `value`,
    `style`), nœuds créés **sans `id`**, `insertAdjacentHTML` / `outerHTML` / `document.write` (absents du
    projet : `innerHTML` reste le seul puits de chaîne). Deux constats :
    - le harnais ne voyait que les éléments enregistrés par `id` ; `makeEl` retient désormais **chaque**
      nœud créé (`allEls`, `tests/test_v26_ui.js:41-43`, `:55`) et `dumpDom` parcourt tout l'arbre — le
      contrôle devient strictement plus couvrant, à données identiques ;
    - cette fenêtre élargie a fait tomber deux interpolations restantes : le **libellé de jambe**
      (`ui.js:1227`, `transitLabel()` bâti depuis les noms d'extrémités → `esc()` ; le compteur de nuits
      passe par `intValue`) et le **jour sélectionné** (`appState.currentSelectedDay`, donnée d'état
      injectée dans `onclick="openAttachPicker(dayCid(…))"` et dans le sélecteur `[data-day="…"]` →
      `dayIndex()` en `ui.js:353`, `418`, `1307`, qui rétablit au passage les comparaisons strictes
      `t.day === curDay`).
    Faux positifs écartés un à un : couleurs déjà passées par `safeColor`, `getGoogleMapsUrl` lavé en
    amont, classes en ternaire interne, compteurs de boucle `for (let day = …)`. Rubriques `I`/`J`
    enrichies : `currentSelectedDay` hostile injecté (`:1134-1136`), `dayCid` entier vérifié (`:1164-1169`),
    unités de `dayIndex` en `:1055-1062` (un texte hostile retombe à `0`, un négatif en chaîne reste
    négatif, un fractionnaire est tronqué). Toujours **44 cas** et **77 assertions vertes** au total,
    `node --check` OK sur les quatre fichiers chargés.
12. **Passe « restauration puis purge » (2026-12-10)** : deux chantiers d'un même mouvement, décrits
    en `DOC_REVERSE.md` §9.9.
    - **Bornes rétablies** : `saveEndpoint` (`modals.js:571`) refuse désormais un nom vide, un champ de
      coordonnée vidé (`Number('')` vaudrait `0`, soit une borne en mer) et toute valeur hors
      ±90 / ±180 avant d'écrire ; `startMapPickEndpoint` (`map.js:110`) met le nom saisi de côté dans
      `endpointPickName` avant que `closeModal` ne vide le formulaire, `onMapClick` (`map.js:131`) ne
      l'applique qu'à une coordonnée finie ; `renderEndpointRow` (`ui.js:654`) n'affiche plus `NaN`.
      Cinq cas de harnais verrouillent ces comportements (`:1002`, `:1012`, `:1026`, `:1262`, et la
      structure `:988`) — l'absence totale de test sur ce chemin est la raison pour laquelle la
      régression avait survécu à trois passes.
    - **Purge** : −**305** lignes sur le build chargé (`pvi.html` 753→**717**, `state.js` 1 962→**1 913**,
      `map.js` 481→**392**, `modals.js` 1 881→**1 775**, `ui.js` 2 240→**2 215**). Sortent : le peigne v1
      et ses huit ids (A28 **clos**), les quatre `search*Address` de `map.js` (A15 **clos** sur la branche
      doublon ; les paramètres Nominatim manquent toujours), l'appel à `updateMapTileLayer` et le
      `<script>` inline de thème (A27 fermé sur sa chimère ; A13 reste ouvert sur le **fait** — la bascule
      de thème ne touche toujours pas la couche de tuiles), `MIN_DELTA_E` (A23 **clos** par suppression),
      `loadDemoData`, `getContainerItemIds`, `dayCidsWithItems`, `clearRouteCache`, `toggleTransitNight`,
      `unassignSpot`, `unassignBonPlan`, et le bloc inerte « Rattachement (lecture seule) » des modales
      spot et bon plan (bouton sans gestionnaire). `ui.planning.js` (A10) n'est **pas** supprimé : en-tête
      « HORS SERVICE », 373→**379** lignes, et il appelle deux des fonctions purgées.
    - **Garde-fous** : la rubrique « Purge » (`tests/test_v26_ui.js:823`) interdit le retour de 33 noms et
      ids dans les cinq fichiers du build, vérifie que `pvi.html` ne redéfinit plus `toggleTheme`, que la
      liste des scripts locaux reste `state.js`/`map.js`/`modals.js`/`ui.js`, et que `map.js` ne
      redéfinisse aucune des quatre recherches d'adresse ; un test statique (`:883`) contrôle que
      **chaque** gestionnaire `on*=` fabriqué par un gabarit JS (44 occurrences) pointe sur une fonction
      définie — la classe de casse qu'une purge introduit le plus volontiers, et que le harnais ne voyait
      pas jusque-là (il ne couvrait que les 46 gestionnaires de `pvi.html`, `:870`).
    - Harnais : `test_v26_ui.js` 1 178→**1 374** lignes, 44→**52** cas. Re-exécutés le 2026-12-10 :
      **85/85 verts** (33 + 52), `node --check` OK sur les quatre fichiers chargés. **A1 est désormais clos
      sur tout le code chargé, dernier vecteur mort compris** ; restent A21 (`help.html`) et A28 devenu
      sans objet sur le build (`ui.planning.js` n'est pas chargé).
    - Les ancres des passes précédentes ne se corrigent plus par addition : voir la règle d'ancres en
      tête du document. §1 et §16-§17 ont été re-vérifiés ; le reste suit la règle.
13. **Re-vérification du registre après purge (2026-12-10)** : chaque ligne de §17 et du tableau de §16
    citant un symbole, un id ou un compteur supprimé a été reprise au lieu d'être laissée fausse —
    règle posée en tête du document, « une affirmation fausse coûte plus cher qu'une ancre absente ».
    Huit lignes concernées : **A28** (clos, le peigne v1 n'existe plus), **A23** (clos par suppression de
    `MIN_DELTA_E`), **A15** (clos sur le doublon : les quatre copies de `map.js` sont parties, les
    paramètres Nominatim manquent toujours), **A27** (réduit : sa première chimère,
    `updateMapTileLayer`, est purgée ; il reste 31 garde-fous `typeof`), **A13** (le symptôme « tuiles
    jamais adaptées au thème » demeure, mais l'illusion d'un correctif déjà écrit a disparu — la couche
    est créée une seule fois, `ui.js:144`), **A10** (`ui.planning.js` 373→**379** lignes, désormais
    *inexécutable* s'il était réinclus puisqu'il appelle deux fonctions purgées ; en-tête « HORS
    SERVICE » posé), **A5** (corrigé sur les bornes), **A1** (le dernier vecteur du build — les gabarits
    non échappés du peigne — est supprimé, et le nombre de handlers de gabarit est passé de 47 à **44**).
    Deux contrôles ajoutés au passage au harnais UI, qui portent ses cas de 50 à **52** : chaque
    gestionnaire `on*=` fabriqué par un gabarit JS doit pointer sur une fonction **définie** (§900 —
    44 occurrences couvertes, là où §870 ne lisait que `pvi.html`), et la liste des `<script src>` locaux
    est vérifiée **dans l'ordre** avec l'absence de toute redéfinition de thème (§823, point 6). Les
    lignes de commentaire sont exclues du scan des gabarits : `ui.js` documente des exemples de handler
    échoué, et ce n'est pas du code. Le fichier `ui.planning.js` est **volontairement** hors du scan des
    gabarits — non chargé, il cite des handlers supprimés.


## Conclusion pour un repreneur

Quatre réflexes à garder quand on modifie ce code :

1. **Toujours repartir de `renderApp()`** : c'est le seul véritable « routeur » de l'application ;
   tout état non reconstruit par lui est, par construction, voué à se désynchroniser.
2. **Ne jamais chercher une entité par id « en dur »** : les transits et les dates n'existent pas dans
   `appState`, ils sont **recalculés** (§7.1, §7.4). Une modification qui écrit un transit doit passer
   par `customTransits`.
3. **Toute mutation appeler `invalidateRouteCache()` puis `renderApp()`** : le premier sans le second
   laisse l'écran faux, le second sans le premier laisse des durées mensongères — c'est le seul
   protocole d'écriture du projet, et il est rejoué à la main sur **30 sites d'appel pour `renderApp()`**
   (`modals.js` 18, `ui.js` 8, `map.js` 2, `state.js` 2) et **26 pour `invalidateRouteCache()`**
4. **Toute valeur qui vient de `appState` est hostile** : elle peut sortir d'un `.pvi` importé. Dans un
   gabarit, elle passe par une primitive de lavage choisie selon son **contexte** — `esc` pour du texte ou
   un attribut, `jsArg` dans un gestionnaire en ligne (où `esc` est **insuffisant**), `safeHref` /
   `safeDataImg` / `safeColor` pour une URL, une image, une couleur, `coordArg` pour un nombre,
   `intValue` / `dayIndex` pour un compteur ou un index de jour (§15, `state.js:1810-1960`). En cas de
   doute, `node tests/test_v26_ui.js` rejoue tous les rendus avec un état empoisonné.
   (`modals.js` 17, `ui.js` 5, `map.js` 2, `state.js` 2, définition non comptée).