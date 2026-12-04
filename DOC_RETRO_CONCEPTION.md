# DOC_RETRO_CONCEPTION — GeoVoyage v2.4 (analyse technique rétro-conçue)

> Document de **rétro-conception** : il décrit l'architecture, le modèle de données et les
> mécanismes internes **tels qu'ils existent dans le code**, sans modifier celui-ci.
> Date d'analyse : décembre 2026 · Périmètre : `pvi.html`, `state.js`, `map.js`, `modals.js`,
> `ui.js`, `ui.planning.js`, `pvi.css`, `help.html`, `prompt.txt`.

## Sommaire

| Bloc | Sections |
|---|---|
| Méthode & synthèse | 0, 1 |
| Architecture | 2 (style, amorçage, PWA, dépendances), 3 (modules, duplications, manques) |
| Données | 4 (modèle, entités, invariants), 5 (contrats `.pvi` / `prompt.txt`), 6 (IndexedDB, sauvegardes) |
| Métier | 7 (calendrier, soleil, ancres, transits, distances), 8 (OSRM / Nominatim / tuiles) |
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
| Fichiers JS applicatifs | 5 dont **1 non chargé** | `pvi.html:723-732` |
| Lignes de JS applicatif | 5 523 (état 1 059 · UI 2 141 · modales 1 582 · carte 368 · planning mort 373) | comptage |
| Fonctions déclarées | **156** (144 chargées + 12 dans `ui.planning.js`) | grep `^function` / `^async function` |
| Modales | 10 : `zone`, `endpoint`, `transit`, `spot`, `hotel`, `bonPlan`, `clustering`, `coherence`, `roadbook`, `help` | `pvi.html:300/323/359/422/493/555/616/637/647/667` |
| Handlers inline | 46 `onclick=` dans `pvi.html` + 94 dans les gabarits `ui.js` | comptage |
| Réassignations `innerHTML` | 90 | `ui.js`, `modals.js`, `map.js` |
| Dialogues natifs | 12 × `alert(`, 7 × `confirm(` | idem |
| Accessibilité | **0** `aria-*`, 0 `role`, 0 `alt`, 0 `tabindex`, 45 `<label>` sans `for` | `pvi.html` |
| Build / paquets / tests / lint | **aucun** | racine du dossier |
| Journaux de debug résiduels | 54 × `console.log` | 5 JS applicatifs |

**Nature du produit** : application web « 1 page + 4 scripts », sans serveur, sans framework, sans
authentification, conçue pour un usage **local** (titre réel : « GeoVoyage - Planificateur & Viewer
Offline Bi-Mode », `pvi.html:6`), persistée en **IndexedDB** et échangeable en archive **`.pvi`** (ZIP).

## 2. Architecture générale

### 2.1 Style architectural

Monolithe procédural à **état global unique** (`appState`) et **rendu impératif par ré-impression
totale** : chaque action mute l'objet global, `renderApp()` recrée tout le HTML des panneaux, puis la
persistance est déclenchée. Ni composant, ni observateur, ni diff DOM.

```
pvi.html  (structure + 46 onclick inline + 10 modales)
   ├── state.js    état global, persistance IndexedDB, calculs métier/géo, palette couleurs
   ├── map.js      Leaflet : marqueurs, polyligne, cadrage, géocodage Nominatim, pointage carte
   ├── modals.js   cycle des 10 modales, affectations spot↔jour/transit, clustering, photos, .pvi
   └── ui.js       rendu panneaux/timeline, modes, alertes de cohérence, OSRM, roadbook, thème
        ▲ appels croisés dans les DEUX sens : couplage par nom global, jamais par import
```

- **Visibilité** : toutes les fonctions sont globales, donc appelables depuis le HTML ; la dépendance
  est **nominale et non vérifiée** — renommer une fonction casse silencieusement les `onclick`.
- **Garde-fous défensifs** : `if (typeof fn === 'function')` répété **37 fois** (`modals.js` 20 sites,
  `ui.js` 13, `map.js` 2, `ui.planning.js` 1) — trace de contrats de chargement fragiles : un
  `invalidateRouteCache` absent ne fait pas échouer l'enregistrement, il est silencieusement ignoré.
- **Ordre de chargement significatif** : `state.js` doit précéder les autres (lecture immédiate
  d'`appState`, `haversineDistanceKm`, `getTotalDays`).
- **Constantes globales non protégées** : `map`, `mapMarkers`, `routePolyline`, `mapPickMode`,
  `shouldFitBoundsOnce` (`state.js:46-50`) sont réassignées par `map.js`/`ui.js`/`modals.js` sans
  encapsulation.

### 2.2 Séquence de démarrage (`ui.js:119-240`, point d'entrée unique)

| # | Étape | Réf. | Commentaire |
|---|---|---|---|
| 1 | `updateThemeUI()` | `ui.js:120` | icône lune/soleil selon la classe `dark` de `<html>` |
| 2 | `await loadFromLocalStorage()` | `ui.js:121` → `state.js:102` | recharge `appState` d'IndexedDB **et complète les champs manquants** (`state.js:144-153`) |
| 3 | câblage nom du voyage + date pivot | `ui.js:123-141` | `input` → save ; changement de pivot → `invalidateRouteCache()` + `renderApp()` |
| 4 | `L.map('map')` + couche tuiles OSM | `ui.js:149-152` | vue initiale sur l'ancre de la 1re zone, sinon 48.591/2.217, zoom 7 |
| 5 | `map.on('click', onMapClick)` | `ui.js:154` | unique écouteur de clic, dispatché selon `mapPickMode` |
| 6 | écouteur global de fermeture des dropdowns | `ui.js:156-166` | 3 autocomplétions (parent spot, cible spot, cible bon plan) |
| 7 | boutons roadbook | `ui.js:168-189` | l'ouverture **attend l'OSRM** (`await generateRoadbookContent()`) avant d'afficher |
| 8 | `recalculateOsrmBtn` → `recalculateOsrmRoutes` | `ui.js:191-194`, `ui.js:9-33` | `disabled` + sablier + texte « Calcul... » pendant le calcul |
| 9 | `switchViewMode` puis `switchLeftTab` | `ui.js:196-197` | restauration des préférences persistées |
| 10 | ré-application de `mapFocusMode` si vrai | `ui.js:198-201` | normalise l'état « Plein écran » au chargement |
| 11 | `renderApp()` | `ui.js:202` | premier rendu complet |
| 12 | `enrichTripWithOsrmRoutes().then()` | `ui.js:204-210` | **recalcul OSRM automatique au démarrage**, sans demande utilisateur, puis re-render |
| 13 | `setTimeout` 300 ms : `invalidateSize` + `renderMapMarkers()` | `ui.js:212-218` | correction de dimension + cadrage `fitBounds` unique |
| 14 | **auto-save toutes les 5 s** + save sur `beforeunload` | `ui.js:223-239` | filet de sécurité parallèlement aux sauvegardes transactionnelles |

### 2.3 PWA annoncée, fichiers absents

- `state.js:6-12` enregistre `sw.js` ; `pvi.html:9` déclare `manifest.json`.
- ✅ **Les deux fichiers sont absents du dossier** (`Test-Path sw.js` → `False`). L'échec est **avalé**
  par `.catch` (`state.js:8-10`) : aucun message, aucune trace visible. Le « offline » du titre repose
  donc uniquement sur le cache HTTP du navigateur + IndexedDB.

### 2.4 Dépendances externes

CDN référencés (`pvi.html:15-52`) : Tailwind Play CDN, Leaflet 1.9.4 (CSS + JS), Font Awesome 6.4.0,
exif-js (jsdelivr), JSZip 3.10.1, `pvi.css` local. **Des copies locales exactes sont déjà dans le
dossier** (`cdn.tailwindcss.com_3.4.17.js`, `leaflet.js`, `leaflet.css`, `all.min.css`, `exif-js.js`,
`jszip.min.js`) **mais aucune n'est référencée** 🟡 → basculer les `<script src>` vers les fichiers
locaux est la correction offline à moindre coût.

## 3. Cartographie des modules

| Fichier | Rôle | Lignes | Fonctions | Dépend de | Dépendances sortantes |
|---|---|---|---|---|---|
| `state.js` | « noyau métier » : état, persistance, dates/calendrier, soleil/fuseau, distances, cache OSRM, palette couleurs, URLs externes | 1 059 | 44 | DOM (`recalculateOsrmBtn`) | — |
| `map.js` | restitution cartographique + interactions carte + géocodage aller/retour + pointage de coordonnées | 368 | 11 | `appState`, `calculateDayRoute`, `getZoneAnchorPoint`, `invalidateRouteCache`, `cleanOrphanTransitsAndTargets`, `quickAdd`→modales | Leaflet, Nominatim |
| `modals.js` | formulaires : ouverture/pré-remplissage/sauvegarde, affectations, clustering, photos EXIF/resize, import-export `.pvi`, rendu de l'aide | 1 582 | 54 | `appState`, `getTransits`, `deltaToDateStr`, `renderApp`, `saveToLocalStorage`, `invalidateRouteCache` | Nominatim, JSZip, EXIF, `formatMarkdownToHtml` |
| `ui.js` | mise en scène : 4 zones de rendu, timeline collante, modes, onglets, thème, alertes de cohérence, OSRM, roadbook imprimable | 2 141 | 35 | tout ce qui précède | `renderMapMarkers`, `fetchOsrmRoute`, modales |
| `ui.planning.js` | **version antérieure** du rendu « Planning par jour » | 373 | 12 | — | **jamais chargé** (`pvi.html` ne le référence pas) |

### 3.1 Redondances et duplications constatées

| Doublon | Références | Nature |
|---|---|---|
| Rendu du planning jour | `ui.js:1212 renderPlanningUI` (chargé) vs `ui.planning.js:5 renderPlanningByDay` (mort) | 373 lignes mortes, risque de correction du mauvais fichier |
| Détachement d'un spot / bon plan du jour | `ui.js:1194`, `ui.js:1203` vs `ui.planning.js:190`, `ui.planning.js:198` | 2 paires de définitions homonymes (la seconde écrasera la première si le fichier est chargé) |
| Recherche d'adresse Nominatim | `modals.js:1118 searchSpotAddress`, `1191 searchHotelAddress`, `1264 searchBpAddress`, `1337 searchEndpointAddress` | ~55 lignes × 4, même requête `fetch`, mêmes `slice(0, 5)`, diffèrent par les ids de champs |
| Affectation universelle d'un point | `modals.js:207 universalAssignSpot` vs `667 universalAssignBonPlan` | logique de cible dupliquée (jour / transit / désaffecter) |
| Recherche d'adresse (Nominatim) | `map.js:155-231` : `searchEndpointAddress`, `searchSpotAddress`, `searchHotelAddress`, `searchBpAddress` — **les mêmes noms** redéfinis `modals.js:1118-1391` (+ 4 `apply*Address`) | `modals.js` étant chargé après `map.js` (`pvi.html:726-729`), les versions `map.js` sont **inaccessibles** (masquées) et dépourvues de `try/catch` : code mort + piège de maintenance majeur 🟠 |
| Application d'une adresse résolue | `modals.js:1172`, `1245`, `1318`, `1391` (`apply*Address`) | ~4 × 20 lignes quasi identiques, diffèrent seulement par les ids de champs |
| Helpers couleur & dates | `state.js:328-394` | utilisés par `ui.js` et `modals.js` via le global |

### 3.2 Ce qui manque structurellement

- Aucune couche de **validation d'entrée** centralisée (`saveSpot` accepte `parseFloat` → `NaN`,
  `modals.js:117-118`, sans contrôle) ;
- Aucun **schéma versionné** ni migration (`DB_VERSION = 1`, `state.js:55`, complétion « au chargement »
  only, `state.js:144-153`) ;
- Aucun **échappement** des valeurs utilisateur insérées dans les gabarits HTML (§15, constat A1) ;
- Aucun **gestionnaire d'erreur** métier : les échecs se traduisent par `console.error` + `alert`.

## 4. Modèle de données

### 4.1 `appState` — objet racine (`state.js:14-44`)

| Champ | Type | Défaut | Rôle |
|---|---|---|---|
| `viewMode` | `'designer'｜'traveler'` | `designer` | mode bi-modal |
| `name` | string | `Mon Voyage GeoVoyage` | titre + nom de fichier `.pvi` |
| `pivotDate` | `YYYY-MM-DD` | `2025-11-22` | ancrage de **J+0** ; tout le calendrier en découle |
| `currentSelectedDay` | int ≥ 0 | `0` | jour actif (frise, voyageur, planning) |
| `activeTab` | `structure｜planning｜allspots` | `structure` | onglet gauche |
| `departurePoint` / `arrivalPoint` | `{name,lat,lng}` | Ollainville (48.591/2.217) / « Arrivée » (43.8333/5.7833, Manosque) | extrémités du voyage, alignées sur le jeu de démo |
| `zones` | `Zone[]` | 1 zone | **secteurs chronologiques** : l'ordre du tableau **est** l'ordre du parcours |
| `hotels` | `Hotel[]` | 1 hôtel | hébergements rattachés à une zone, porteurs des nuits |
| `spots` | `Spot[]` | 1 spot | points d'intérêt, affectés à un jour **ou** à un transit |
| `bonsPlans` | `BonPlan[]` | 2 | adresses utiles, même double affectation |
| `customTransits` | `CustomTransit[]` (le code tolère un objet via `Object.values`, `state.js:654-656`, `modals.js:833-835`) | `[]` | **surcouches** éditables des transits |
| `dailyItineraries` | `{ [jour]: SpotId[] }` | `{}` | affectation spot → jour **et** ordre de passage |
| `dailyBonsPlans` | `{ [jour]: BonPlanId[] }` | `{}` | idem pour les bons plans |
| `transitSpotOrder` | `{ [transitId]: SpotId[] }` | `{}` | ordre des spots posés sur un transit |
| `mapFocusMode` | bool | `false` | mode « Plein écran » |
| `isCacheStale` | bool | `false` | distances possiblement périmées |
| `routeCache` | `{ [clé]: OsrmRoute }` | `{}` | résultats OSRM (exclu de l'export) |

Tous ces champs sont persistés (un seul enregistrement IndexedDB, §6).

### 4.2 Entités

| Entité | Champs écrits | Id | Validations |
|---|---|---|---|
| `Zone` | `id, name, desc, color` (`modals.js:470-492`) | `zone_<Date.now()>` | aucune (nom vide accepté) |
| `Hotel` | `id, name, lat, lng, nights, zoneId, desc, url, radiusKm` (`modals.js:307-349`) | `hotel_<ts>` | **zone obligatoire** (`modals.js:319-322`) ; `nights` défaut 1 ; `radiusKm` défaut **50** |
| `Spot` | `id, name, lat, lng, desc, url, parentId, imageBase64, target` (`modals.js:113-156`) | `spot_<ts>` | aucune ; `lat/lng` peuvent rester `NaN` |
| `BonPlan` | `id, title, lat, lng, category, desc, url, target` (`modals.js:587-621`) | `bp_<ts>` | aucune |
| `CustomTransit` | `id, name, mode, desc, isNightTransit, nightCount, fromPoint, toPoint` (`modals.js:806-844`) | **imposé** par la convention de transit | `fromPoint`/`toPoint` passent à `0/0` si un nom est saisi sans coordonnée (`modals.js:824-831`) |
| Entrée `routeCache` | `{distanceKm, durationMin, legs[], alternatives[]}` (`state.js:970-983`) | clé = `transit.id` **ou** `day_<n>` (`ui.js:1814`, `ui.js:1834`) | — |

### 4.3 Relations et invariants

```
Zone (ordre = parcours) 1 ── n Hotel (nights, radiusKm) ──> calendrier de la zone
     ├── n Spot / BonPlan rattachés par proximité, jamais par clé étrangère
     └── transit i→i+1 ── n Spot (target) + transitSpotOrder[transitId]
Spot.parentId ──> Spot          (hiérarchie « sous-spot », non transitive)
Hotel.zoneId  ──> Zone          (seule vraie clé étrangère du modèle)
```

| Invariant | Tenue | Mécanisme / faille |
|---|---|---|
| Un spot est **soit** sur un transit **soit** dans un jour | ✅ forte | `saveSpot` remet `target = null` et purge tous les `dailyItineraries` avant ré-affectation (`modals.js:158-173`) ; idem `saveBonPlan` (`623-638`) |
| Suppression d'un spot ⇒ retrait des jours + détachement des sous-spots | ✅ | `deleteSpot` (`modals.js:184-196`) |
| Suppression d'une zone ⇒ suppression de ses hôtels | ✅ | `deleteZone` (`modals.js:519-520`) |
| Pas de `target` orphelin | ✅ | `cleanOrphanTransitsAndTargets` (`state.js:938-942`), appelé à chaque sauvegarde/suppression de zone, réordonnancement et pointage d'extrémité |
| `hotel.zoneId` toujours valide | ⚠️ **non garanti** | aucune purge des hôtels orphelins après import `.pvi` ou mutation directe du JSON |
| Une zone = un hôtel qui compte | 🟡 convention | seul `hotels.find(...)` / `zoneHotels[0]` est lu (`state.js:659`, `ui.js:1739`) : les nuits des hôtels supplémentaires sont **ignorées** |
| Coordonnées numériques valides | ❌ | `parseFloat` non contrôlé → `NaN` persisté et propagé aux calculs |
| Unicité des ids | 🟡 | `préfixe_<ms>` : collision possible ; le clustering ajoute `_idx` (`modals.js:909/922`) |

## 5. Contrats d'entrée / sortie de données

### 5.1 Archive `.pvi` (`exportZIP`, `modals.js:1476-1518`)

- Conteneur **ZIP** (JSZip) ; nom = `appState.name` normalisé `a-z0-9_` + `.pvi` (`modals.js:1507-1510`).
- Contenu : `voyage.json` (JSON indenté 2, `modals.js:1503`) + dossier `images/spot_<spotId>.jpg`.
- Transformations : copie profonde d'`appState`, **suppression de `routeCache`** (`modals.js:1487`) ;
  pour chaque spot, `imageBase64` est extraite dans le ZIP et remplacée par
  `imagePath = images/spot_<id>.jpg` (`modals.js:1492-1501`).
- L'export sérialise **aussi** l'état d'interface (`viewMode`, `activeTab`, `currentSelectedDay`,
  `mapFocusMode`) ; **mais l'import ne relit pas ces champs** (`modals.js:1550-1566`) : ils restent
  donc ceux de la machine qui reçoit le fichier — écart entre ce qui est écrit et ce qui est lu.

### 5.2 Import (`importZIP`, `modals.js:1520-1582`)

- `JSZip.loadAsync(file)` **exige** un ZIP ; sans `voyage.json` →
  `alert('Fichier voyage.json introuvable dans le paquet.')` (`modals.js:1531-1535`).
- Relecture **champ par champ avec défauts** : tableaux manquants → `[]` ; extrémités manquantes →
  Paris `48.8566 / 2.3522` ; `routeCache` remis à `{}` et `isCacheStale = true`
  (`modals.js:1550-1566`, `1571`).
- ⚠️ **Anomalie contractuelle (P1)** : `accept=".pvi,.zip,.json"` (`pvi.html:140`) promet le JSON
  brut, que l'implémentation ne traite jamais → un `voyage.json` isolé, notamment celui produit selon
  `prompt.txt`, échoue avec « Échec de la lecture du fichier .pvi ».
- ⚠️ **Import fragile au démarrage** : la boucle de restauration des images (`modals.js:1540-1548`)
  itère `importedState.spots` **avant** toute normalisation — un `voyage.json` sans tableau `spots`
  lève une `TypeError`, attrapée par le `catch` global, et se solde par le même message générique
  « Échec de la lecture du fichier .pvi » que la présence d'un fichier corrompu 🟡 (A22).
- L'import **écrase** le voyage en mémoire puis sauvegarde (`modals.js:1550-1579`) : **pas de
  `confirm()`, pas de fusion, pas de sauvegarde du voyage précédent** — seule l'auto-save 5 s peut
  avoir déjà écrasé l'état antérieur dans IndexedDB.

### 5.3 `prompt.txt`, schéma « documentaire »

`prompt.txt:39-137` formalise le JSON d'un voyage généré par un LLM. Écarts avec le code :
préfixes d'id (`z_`, `h_`, `spot_`, `bp_` vs `zone_<ts>`, `hotel_<ts>`, `spot_<ts>`, `bp_<ts>`),
`parentId`/`target`/`imageBase64` à `null` dans le contrat alors que le code normalise en `''`
(`state.js:153`), absence de `dailyBonsPlans` / `transitSpotOrder` dans les exemples. Le code ne
valide aucun de ces champs : la tolérance vient uniquement des défauts d'import (§5.2). 🟡 À lire
comme une **intention de conception**, non comme un schéma appliqué.

## 6. Persistance et cycle de vie des données

### 6.1 IndexedDB (malgré le nom des fonctions)

| Élément | Valeur | Réf. |
|---|---|---|
| Base | `GeoVoyageDB`, version `1`, objet-store unique `appState` | `state.js:53-55`, `69-71` |
| Clé de l'enregistrement | `mainState` | `state.js:79`, `124` |
| Valeur | l'**objet `appState` complet**, sérialisé structuré (donc `imageBase64` **inclus**) | `state.js:79` |
| Écriture | `saveToLocalStorage()` → `Promise`, `db.close()` sur `transaction.oncomplete` | `state.js:57-100` |
| Lecture | `loadFromLocalStorage()` → `Promise<bool>` ; **ne lève jamais** : renvoie `false` en cas d'erreur | `state.js:102-180` |
| Complétion au chargement | ajout des champs absents (`dailyBonsPlans`, `transitSpotOrder`, `customTransits`, `activeTab`, `viewMode`, `name`, `mapFocusMode`, `isCacheStale`, `routeCache`) + `parentId = ''` sur tous les spots | `state.js:144-153` |
| Thème | clé séparée `pvi-theme` en **localStorage** | `ui.js:78` |

### 6.2 Déclencheurs d'écriture

| Déclencheur | Lieu | Fréquence |
|---|---|---|
| Chaque sauvegarde de modale (zone, hôtel, spot, bon plan, transit, extrémité, affectation, ordre, clustering, suppression) | `modals.js` (18 sites) | transactionnelle |
| Chaque `renderApp()` | `ui.js:380` (fin de `renderApp`, `ui.js:363-381`) | **donc indirectement après presque toute action** |
| Changement de mode (concepteur ↔ consultation) | `ui.js:266` | idem (le changement d'**onglet** ne sauvegarde pas en soi, `switchLeftTab` ne fait que `renderXxxUI`) |
| Changement de `pivotDate` (champ date de l'onglet structure) | `ui.js:135-139` | idem (`invalidateRouteCache` + `renderApp` + sauvegarde explicite) |
| Navigation jour (concepteur `changeDay` / voyageur `changeTravelerDay`), réordonnancement (`moveZoneOrder`), ajout / retrait / déplacement d'un spot ou bon plan, détachement, transit de nuit | `ui.js:392`, `636`, `1199`, `1208`, `1495`, `1509`, `1522`, `1535`, `1549`, `1558`, `1567`, `2140` | idem |
| Clic carte sur une **extrémité** (départ / arrivée) | `map.js:128`, `138` | ponctuel (les pointages spot / hôtel / bon plan **ne sauvent pas**, §10.4) |
| Saisie du nom du voyage | `ui.js:128` | à chaque frappe |
| **Auto-save périodique** | `ui.js:223-227` | toutes les **5 s** |
| Fermeture de l'onglet | `ui.js:232-239` | `beforeunload` |
| « Nouveau voyage » (`resetTrip`) | `state.js:225` | ponctuel |
| Import `.pvi` | `modals.js:1579` | ponctuel |

Total des appels explicites à `saveToLocalStorage()` : **39** — 18 dans `modals.js`, 18 dans `ui.js`
(dont celui de `renderApp`, `ui.js:380`), 2 dans `map.js`, 1 dans `state.js` ; la définition est en
`state.js:57`, et les deux occurrences `ui.js:224`, `233` sont des gardes `typeof`, pas des appels.

Conséquences documentées :

1. ✅ **Aucune sauvegarde manuelle n'est nécessaire** (le guide utilisateur est donc exact sur ce
   point) ; en revanche `renderApp()` **écrit systématiquement** alors qu'il est appelé par de
   simples changements d'affichage → sollicitation inutile d'IndexedDB 🟡.
2. ⚠️ **`saveToLocalStorage()` renvoie une promesse quasi partout sans `await` ni `catch`** :
   un échec de quota (photos base64 nombreuses) produit une *unhandled rejection* et **aucun
   message à l'utilisateur** ; la perte est silencieuse.
3. ⚠️ Pas de versionnement de schéma : la complétion au chargement (§6.1) est la seule migration ;
   un champ renommé serait perdu silencieusement.
4. 🟡 `resetTrip()` (`state.js:216-227`) **demande `confirm()`** (rare dans le projet), remet le nom à
   « Mon Voyage », vide zones / hôtels / spots / bons plans / `customTransits` / itineraries /
   `transitSpotOrder` / `currentSelectedDay`, puis `invalidateRouteCache()` (donc `routeCache = {}`) —
   mais **ne touche ni à `pivotDate`, ni à `departurePoint` / `arrivalPoint`** : le voyage repart de la
   date et des extrémités précédentes, ce qui peut surprendre quand on « remet à zéro » pour un autre
   trajet.

### 6.3 Cycle de vie d'une modale de saisie (motif récurrent)

```mermaid
sequenceDiagram
    participant U as Utilisateur
    participant H as pvi.html et onclick
    participant M as modals.js
    participant S as state.js (appState)
    participant I as ui.js
    U->>H: clic « Éditer »
    H->>M: openSpotModal(id)
    M->>S: lecture (find par id) + pré-remplissage DOM
    U->>M: submit
    M->>S: mutation (push / overwrite partiel)
    M->>S: invalidateRouteCache()
    M->>I: closeModal + renderApp()
    I->>I: renderStructure / Planning / AllSpots / MapMarkers / checkCoherence
    I->>S: saveToLocalStorage()
```

Remarque : `renderApp()` déclenchant déjà `saveToLocalStorage()`, **les appels explicites à
`saveToLocalStorage()` dans `modals.js` sont redondants** (double écriture par action) 🟡.

## 7. Moteur géo-métier

### 7.1 Calendrier relatif J+n

Toutes les dates sont **dérivées**, jamais stockées : seul `pivotDate` (J+0) est saisi.

| Fonction | Règle | Réf. |
|---|---|---|
| `deltaToDateObj(n)` | `new Date(appState.pivotDate)` puis `setDate(+n)` | `state.js:513-517` |
| `deltaToDateStr(n)` | `.toISOString().split('T')[0]` | `state.js:519-521` |
| `deltaToFormattedDateStr` / `deltaToShortDateStr` | locale `fr-FR` (longue / `dd/MM/yyyy`) | `state.js:523-531` |
| `getZoneComputedDates()` | parcourt les zones **dans l'ordre** → `{checkinDay, checkoutDay, nights, nightTransitArrival, nightTransitDeparture, nightTransitConsumed}` | `state.js:650-717` |
| `getTotalDays()` | `max(1, max(checkoutDay) + 1)` | `state.js:719-726` |

Règles de calcul (`state.js:696-714`) :

1. `checkinDay = currentDay + nuitsDuTransitArrivant` — un transit de nuit qui **arrive** décale
   l'entrée d'autant de nuits (`nightCount`, défaut 1) ;
2. `checkoutDay = checkinDay + nights`, avec `nights = parseInt(hôtel.nights) || 0` — **un transit de
   nuit ne réduit jamais les nuits d'hôtel** (commentaire explicite `state.js:699`) ;
3. `currentDay = checkoutDay + nuitsDuTransitPartant` — le transit de nuit qui **part** consomme des
   jours **après** le séjour ;
4. zone sans hôtel ⇒ 0 nuit ⇒ `checkinDay == checkoutDay` (zone « traversée »).

> 🔎 **Effet de bord** : `new Date("YYYY-MM-DD")` est lu en **UTC** puis muté en fuseau local
> (`state.js:514-515`) et re-sérialisé en UTC (`state.js:520`) : un décalage d'un jour est possible
> selon le fuseau de la machine 🟡 (⚠️ à confirmer par test).

### 7.2 Soleils et fuseaux (`getSunTimes`, `state.js:540-605`)

- Formule **NOAA simplifiée** : `B = 2π/365·(N−81)`, équation du temps `9.87 sin2B − 7.53 cosB − 1.5 sinB`,
  déclinaison `23.45 sin(2π/365·(N−81))`, angle horaire via `cos(90.833°)` (réfraction standard).
- Garde-fous : coordonnées/date invalides → `--:--` ; `cosHA > 1` → « Nuit polaire » ; `cosHA < −1`
  → « Jour polaire » (`state.js:568-569`).
- **Fuseau du lieu = géographique** : `Math.round((longitude + 7.5)/15)` h, **+1 h si mois ∈ [3,10]**
  (`state.js:628-642`). Approximations assumées : dates réelles de DST ignorées, fuseaux à 30/45 min
  impossibles, hémisphère sud explicitement sans DST (`state.js:637-639`) → erreur possible de ±1 h.
- `timezoneDiff` = fuseau_lieu − fuseau_navigateur (`state.js:587`) : valeur dépendante de la machine
  qui consulte, alors qu'elle est présentée comme une donnée du voyage.

### 7.3 Ancrage géographique d'une zone (`getZoneAnchorPoint`, `state.js:243-285`)

Ordre de repli (documenté `state.js:237-242`) :

1. hôtel de la zone (si `lat`/`lng` définis) ;
2. `toPoint` du transit **entrant** (`transit_dep_first` pour la 1re zone, sinon
   `transit_<zonePrécédente>_<zone>`) ;
3. `fromPoint` du transit **sortant** (`transit_last_arr` pour la dernière) ;
4. spot dont `target` est le transit entrant ;
5. sinon `null` + `console.warn` (`state.js:283`) → distances de la zone réduites à 0.

`getNearestZoneInfo(lat,lng)` (`state.js:287-310`) fait un plus-proche-voisin Haversine sur ces
ancres : **seul** mécanisme de rattachement point→zone. Ni polygone, ni seuil : dès qu'une ancre
existe, **tout point est attribué à une zone**, y compris à 8 000 km.

### 7.4 Transits : génération, surcouche, jour d'exécution

- La liste est **recalculée à chaque appel** par `getTransits()` (`state.js:728-774`) :
  1. `transit_dep_first` (jour 0 par défaut) ;
  2. un `transit_<zoneA>_<zoneB>` par paire consécutive, jour = `checkoutDay` de `zoneA`
     (`state.js:749-750`) ;
  3. les entrées de `customTransits` non rencontrées sont **ajoutées en fin de liste**
     (`state.js:757-761`) → un transit personnalisé orphelin reste affiché ;
  4. `transit_last_arr`, jour = `checkoutDay` de la dernière zone.
- Fusion `{...défaut, ...surcouche}` (`state.js:741`, `753`, `770`) : la surcouche peut imposer
  `day`, `mode`, `name`, `isNightTransit`, `nightCount`, `fromPoint`, `toPoint`, `desc`.
- `isRoadTransitMode(mode, isNight)` (`ui.js:55-66`) : routable seulement si ce n'est **pas** une nuit
  et si le mode ne contient ni avion, ni train, ni bateau, ni ferry, ni vol. Les modes
  `Avion`/`Bateau`/`À pied` ne sont **jamais** soumis à OSRM (`state.js:952-954`).
- Contexte d'un jour : `getDayContextDescription(day)` (`state.js:776-799`) renvoie, par priorité,
  « transport de nuit », « secteur + hôtel », « hors secteur ».

### 7.5 Distances : Haversine d'abord, OSRM ensuite

| Étape | Fonction | Détail |
|---|---|---|
| Chaîne d'un transit | `calculateTransitDistances` (`state.js:801-846`) | origine = `fromPoint` ou ancre ; but = `toPoint` ou ancre ; insertion des spots `target` dans l'ordre de `transitSpotOrder` (auto-nettoyé, `state.js:824-831`) ; segments Haversine |
| Chaîne d'un jour | `calculateDayRoute` (`state.js:848-918`) | `originPoint → transitSpots → spots du jour → destPoint` ; hôtel actif si `checkin ≤ day < checkin+nights` et pas de nuit en transit (`state.js:858-861`) |
| Distance d'une zone | `calculateZoneTotalDistance` (`state.js:920-929`) | somme sur `d ∈ ]checkinDay, checkoutDay[` — le **jour d'arrivée n'est pas compté** (!) |
| Distance du voyage | `calculateTotalTripDistance` (`state.js:931-936`) | somme de **tous** les jours, jours de transit compris |
| Replis de contexte | `state.js:886-902` | zone sans ancre → `arrivalPoint` (choix commenté) ; `day 0` → `departurePoint` |

Cache OSRM (`state.js:991-1059`) :

- clés `routeCache[<transitId>]` et `routeCache["day_<n>"]`, alimentées par
  `enrichTripWithOsrmRoutes()` (`ui.js:1797-1838`) **en boucle `await` séquentielle** ;
- lecture par `getEffectiveDistanceAndDuration()` (`state.js:1009-1029`) et `getSegmentOsrmData()`
  (`state.js:1031-1058`) ; sans `legs`, la distance d'un segment est **repartie au prorata** des
  distances Haversine (`state.js:1044-1051`) : les km par étape sont donc une estimation ;
- `invalidateRouteCache()` (`state.js:1002-1007`) vide **tout** et pose `isCacheStale = true` ; il est
  appelé par ~25 mutations (date pivot, coordonnées, ordre des zones, mode de transit, clustering,
  affectations…) : **une modification locale force un recalcul global** ;
- (?) `isCacheStale` n'est **jamais lu** pour avertir l'utilisateur : `updateRecalculateButtonState()`
  (`state.js:995-1000`) réactive le bouton sans afficher d'état « périmé » — drapeau mort.

## 8. Services externes et latence

| Service | Points d'appel | Paramètres | Robustesse |
|---|---|---|---|
| **OSRM** `router.project-osrm.org` | `state.js:949-989` | `route/v1/{car\|bicycle}/lng,lat;…?overview=false&alternatives=true&steps=false` ; **timeout 4 000 ms** (`AbortController`, `state.js:961-965`) | échec → `null` + repli Haversine silencieux (`state.js:986`) ; pas de retry ; appels séquentiels (N transits + M jours = N+M requêtes au démarrage) |
| **Nominatim** `…/search` | URL construite en **9 points** : `map.js:158, 181, 204, 227, 250` · `modals.js:1131, 1204, 1277, 1350` — mais seules **5** sont atteignables : les 4 fonctions `map.js` sont masquées par leurs homonymes `modals.js` (A15), il ne reste que `searchLocation` (`map.js:247`) + les 4 `search*Address` de `modals.js` | `format=json&q=…` ; **ni `limit`, ni `accept-language`, ni throttle, ni cache** ; 5 résultats affichés (`slice(0,5)`) | `try/catch` seulement dans les versions `modals.js` (`1167`, `1240`, `1313`, `1386`) ; celles de `map.js` n'en ont pas ; déclenchées **au clic**, pas à la frappe ; aucune limitation de débit → 429 possible |
| **Tuiles OSM** `{s}.tile.openstreetmap.org` | `ui.js:150-152` | une seule couche, attribution `© OpenStreetMap` | jamais changée au thème sombre : `updateMapTileLayer` **n'est définie nulle part** (appel défensif `ui.js:81-83`) → tuiles claires en mode sombre |
| **CDN** Tailwind / Leaflet / FA / JSZip / exif-js | `pvi.html:15-52` | versions épinglées | copies locales présentes mais non référencées (§2.4) |

Conséquences de conception :

1. L'application **fonctionne sans réseau** pour tout ce qui est saisie, calendrier, distance à vol
   d'oiseau, carte (si tuiles déjà en cache) ; seules les durées de trajet et l'adressage dépendent
   d'Internet — l'architecture du repli est donc correcte, c'est sa **visibilité** qui manque
   (aucun badge « distance estimée » n'explique l'origine du chiffre) (?).
2. Aucun budget de requêtes n'est partagé : `enrichTripWithOsrmRoutes()` est invoqué **au chargement**
   (`ui.js:204`) **et** à chaque ouverture du roadbook (`ui.js:1841`) **et** par le bouton dédié.
3. Aucune clé API, aucun service auto-hébergé : la disponibilité du planificateur est donc indexée
   sur celle des démos publiques OSRM/Nominatim.

## 9. Rendu, performance et complexité

### 9.1 Carte des zones de rendu

| Conteneur DOM | Producteur | Réf. | Contenu |
|---|---|---|---|
| `#timelineHeader` | `renderTimelineHeader` | `ui.js:305-361` | pastilles J+0…J+n, couleur de la zone couvrant le jour, libellé `J+n (date)` en conception / `date (J+n)` en consultation |
| `#tabContentStructure` | `renderStructureUI` | `ui.js:640-1193` | extrémités, zones + hôtels, transits inter-zones, récap distance/temps |
| `#tabContentPlanning` | `renderPlanningUI` | `ui.js:1212-1488` | jour sélectionné, étapes du jour, spots posés sur le transit, bons plans du jour |
| `#tabContentAllSpots` | `renderAllSpotsUI` | `ui.js:1571-1724` | inventaire affectés / non affectés, actions rapides |
| `#travelerView` | `renderTravelerUI` | `ui.js:408-630` | fiche du jour (programme, soleil, hébergement, itinéraire) |
| `#map` | `renderMapMarkers` | `map.js:6-96` | marqueurs extrémités/hôtels/spots/bons plans, disques de rayon, polyligne globale |
| `#coherenceList` + `#alertBadge` | `checkCoherence` | `ui.js:1725-1795` | alertes et compteur |
| `#roadbookPrintArea` | `generateRoadbookContent` | `ui.js:1840-2070` | carnet imprimable |

Orchestration : `renderApp()` (`ui.js:363-381`) = bornage du jour sélectionné → mise à jour du badge
de durée → `renderTimelineHeader()` → **soit** la chaîne consultation (`renderTravelerUI`), **soit**
les quatre renderers conception (`renderStructureUI`, `renderPlanningUI`, `renderAllSpotsUI`,
`renderMapMarkers`, `checkCoherence`), puis `saveToLocalStorage()`.

### 9.2 Complexité constatée

| Opération | Coût réel | Origine |
|---|---|---|
| `renderApp()` | O(totalDays × étapes/jour) | `calculateDayRoute` est rappelé pour **chaque** jour par `renderMapMarkers` (`map.js:61-77`) et par les totaux |
| `calculateTotalTripDistance()` | O(totalDays × étapes) | `state.js:931-936`, appelé par l'en-tête et le roadbook |
| `calculateZoneTotalDistance(zone)` | O(nuits × étapes) **par zone** | `state.js:920-929` |
| `getTransits()` / `getZoneComputedDates()` | O(zones²) | `find` linéaire dans les boucles de zones (`state.js:658-715`, `744-755`) |
| `getNearestZoneInfo()` | O(zones²) par appel | rappelle `getZoneAnchorPoint` pour chaque zone (`state.js:292-304`) |
| `runClusteringAlgorithm()` | O(spots²) | double boucle (`modals.js:884-901`) |
| `renderMapMarkers()` | O(hôtels + spots + bons plans) créations Leaflet | pas de `LayerGroup`, pas d'agrégation (`map.js:6-96`) |

**Aucun mémoïsage** : le même calcul de calendrier est refait jusqu'à 5 fois par rendu 🟡
(⚠️ non mesuré) ; avec ~20 jours et ~300 points, le goulot reste le réseau (OSRM séquentiel).

### 9.3 Conséquences pratiques

1. `renderApp()` **recrée tout le HTML** : perte du focus des champs, listes réinitialisées, flicker ;
   la surbrillance de localisation (`ring-4`, `ui.js:2116-2119`) est effacée par un re-render déclenché
   pendant ses 2 000 ms.
2. Le re-render complet est déclenché par des actions minimes (déplacer un spot d'une position,
   `ui.js:1525-1537`), qui invalident en cascade tout le cache OSRM.
3. Les timeouts « magiques » (`150`, `200`, `300` ms autour de `map.invalidateSize()` — `ui.js:113`,
   `212`, `263`, `285`, `291`) sont des correctifs de dimensionnement Leaflet : nécessaires en
   l'absence de `ResizeObserver`, donc fragiles.

## 10. Machines à états de l'interface

### 10.1 Mode applicatif — `appState.viewMode` (`ui.js:242-267`)

| Transition | Effet DOM | Effet métier |
|---|---|---|
| `designer → traveler` | masque `#designerView`, affiche `#travelerView`, ajoute `hidden` à **tous** les `.designer-only` | `renderTravelerUI()` ; les renderers conception ne tournent plus → **`checkCoherence()` n'est plus exécuté**, le badge d'alerte reste figé sur sa dernière valeur |
| `traveler → designer` | inverse + `map.invalidateSize()` différé 200 ms | re-render conception complet |
| toute transition | — | `renderTimelineHeader()` + sauvegarde ; la frise change de libellé selon le mode |

### 10.2 Onglet gauche — `appState.activeTab` (`ui.js:87-115`)

`structure` ⇄ `planning` ⇄ `allspots` : les trois panneaux reçoivent `hidden`, le bouton actif est
**re-stylé par réassignation complète de `className`** (les classes utilitaires sont recopiées en dur,
trois fois), le renderer correspondant est appelé, puis `map.invalidateSize()` + `renderMapMarkers()`
après 150 ms, puis `renderTimelineHeader()`.

### 10.3 Focus carte — `appState.mapFocusMode` (`ui.js:269-286`)

Bascule la colonne de droite en `col-span-12 h-[85vh]` et masque la colonne de gauche ; icône
`fa-expand` ⇄ `fa-compress`. L'état est persisté et **réappliqué au chargement** (`ui.js:198-201`) en
remettant le flag à `false` puis en appelant `toggleMapFocus()` (double bascule détournée : le
résultat est correct mais le mécanisme est fragile).

### 10.4 Pointage carte — variable globale `mapPickMode` (`map.js:98-153`)

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> picking: startMapPick(type) ou startMapPickEndpoint()
    picking --> picking: bandeau de consigne visible, modales fermées
    picking --> idle: clic carte, onMapClick ecrit la coordonnee et rouvre la modale
    picking --> idle: cancelMapPick()
```

Valeurs : `endpoint_departure`, `endpoint_arrival`, `spot`, `hotel`, `bonplan` (`map.js:119-151`).
L'entrée en mode écrit la consigne en dur : `mapPickMode = type` puis
`document.getElementById('mapPickingNotice').classList.remove('hidden')` (`map.js:100`, `106`).
Particularités : (a) coordonnées arrondies à **6 décimales** (`toFixed(6)`) ; (b) un clic sur une
extrémité appelle `cleanOrphanTransitsAndTargets()` puis invalide le cache (`map.js:122-138`) ;
(c) **aucun échappement clavier**, seul le bouton « Annuler » (`cancelMapPick`, `map.js:110-113`) sort
du mode ; (d) le mode survit à un changement d'onglet ou de mode ; (e) le pointage d'un spot/hôtel/bon
plan **ne sauvegarde pas** : il remplit le champ puis rouvre la modale, l'utilisateur doit valider.

### 10.5 Cycle de vie des modales

`openModal(id)` / `closeModal(id)` = `classList.remove/add('hidden')` (`modals.js:10-22`) ; le fond
(`bg-slate-900/60`, ex. `pvi.html:422`) ne porte **aucun** gestionnaire de clic, seuls les boutons
« Annuler »/« Fermer » (`pvi.html:317`, `353`, `416`, `487`, `549`, `610`, `631`, `642`, `675`, `686`)
ferment réellement. Ni verrouillage du scroll, ni piège à focus, ni gestion de la touche Échap, ni
`aria-modal` (0 occurrence dans tout le projet — A20). Chaque ouverture **repose** les champs depuis
`appState` (`openSpotModal` `modals.js:28-40` : `form.reset()` puis pré-remplissage) : une saisie non
enregistrée est perdue sans alerte si la modale est rouverte ou si `renderApp()` passe par là.

## 11. Registre des modales et des formulaires

| Modale | Déclarée | Ouverture | Sauvegarde | Champs | Validation |
|---|---|---|---|---|---|
| `zoneModal` | `pvi.html:300` | `openZoneModal` `modals.js:382` | `saveZone` `modals.js:470` | `zoneId`, `zoneName`, `zoneDesc`, `zoneColor` (+ `applyZonePalette` `modals.js:415`, `quickZoneColor` `404`) | aucune |
| `endpointModal` | `pvi.html:323` | `openEndpointModal` `modals.js:719` | `saveEndpoint` `modals.js:733` | `endpointType`, `endpointName`, `endpointLat/Lng`, `endpointSearchQuery` | aucune |
| `transitModal` | `pvi.html:359` | `editTransitModal` `modals.js:755` | `saveTransit` `modals.js:806` | `transitId`, `transitName`, `transitMode`, `transitDesc`, `transitIsNightTransit`, `transitNightCount`, `transitFrom*`, `transitTo*` | aucune ; `nightCount` défaut 1 |
| `spotModal` | `pvi.html:422` | `openSpotModal` `modals.js:28` | `saveSpot` `modals.js:113` | `spotId`, `spotName`, `spotLat/Lng`, `spotDesc`, `spotUrl`, `spotParentId`+`spotParentSearch`, `spotTargetType`/`spotTargetValue`+`spotTargetSearch`, `spotImgThumb` (photo `pvi.html:478`) | aucune |
| `hotelModal` | `pvi.html:493` | `openHotelModal` `modals.js:266` | `saveHotel` `modals.js:307` | `hotelId`, `hotelName`, `hotelLat/Lng`, `hotelNights`, `hotelZoneSelect`, `hotelDesc`, `hotelUrl`, `hotelRadiusKm` | **zone obligatoire** (`modals.js:319-322`) |
| `bonPlanModal` | `pvi.html:555` | `openBonPlanModal` `modals.js:536` | `saveBonPlan` `modals.js:587` | `bonPlanId`, `bonPlanTitle`, `bonPlanLat/Lng`, `bonPlanCategory`, `bonPlanDesc`, `bonPlanUrl`, `bpTarget*` | aucune |
| `clusteringModal` | `pvi.html:616` | `openClusteringModal` `modals.js:859` | `runClusteringAlgorithm` `modals.js:863` | `clusterRadiusInput` (défaut 25), `clusterMinSpotsInput` (défaut 2) | défauts numériques uniquement |
| `coherenceModal` | `pvi.html:637` | `openCoherenceModal` `ui.js:117` | — | `coherenceList` (`pvi.html:640`) | — |
| `roadbookModal` | `pvi.html:647` | `openPrintRoadbookBtn` `ui.js:172-177` | `window.print()` `ui.js:185-189` | `roadbookPrintArea` (`pvi.html:663`) | — |
| `helpModal` | `pvi.html:667` | `openHelpModal` `modals.js:945` | — | `helpModalContent` (`pvi.html:681`) | message de repli si le `fetch` échoue |

### 11.1 Motif commun et angles morts

1. Pipeline d'enregistrement identique partout : lire les champs → construire/muter l'objet →
   `invalidateRouteCache()` → `closeModal` → `renderApp()` → `saveToLocalStorage()`.
2. **Écriture partielle volontaire** : éditer un spot réécrit `name, lat, lng, desc, url, parentId,
   imageBase64` mais **jamais** `target` (`modals.js:136-142`) ; l'affectation est traitée séparément
   et de façon exclusive (`modals.js:158-173`) — c'est ce qui garantit l'invariant du §4.3.
3. **Aucun contrôle de coordonnée** : `parseFloat('') → NaN` est accepté, persisté, puis propagé à
   Haversine (résultat `NaN`) ; le marqueur Leaflet correspondant ne s'affiche pas, sans message.
4. Un seul champ obligatoire dans toute l'application (`hotelZoneSelect`).
5. Deux mécanismes d'aide à la saisie **distincts** :
   - les autocomplétions **locale**s (`filterSpotParentOptions` `modals.js:982`,
     `filterSpotTargetOptions` `1024`, `filterBpTargetOptions` `1071`), branchées sur
     `onfocus`/`oninput` (`pvi.html:443`, `451`, `584`), filtrent en mémoire la liste des spots, jours
     et transits et la reconstruisent par `innerHTML` à chaque frappe (pas de debounce, 🟡 sans coût
     réseau) ;
   - la recherche d'adresse **réseau** ne part qu'au clic sur un bouton « Rechercher »
     (`pvi.html:189`, `335`, `435`, `505`, `567`) : une requête Nominatim par clic, sans throttle ni
     cache (§8).

## 12. Pipeline photo & EXIF

| Étape | Implémentation | Réf. | Limite documentée |
|---|---|---|---|
| Sélection | `<input type="file" accept="image/*">` de la modale spot | `pvi.html:478` | un seul fichier (`files[0]`), aucun contrôle de type/taille |
| Lecture EXIF | `EXIF.getData(file)` puis tags `GPSLatitude(-Ref)`, `GPSLongitude(-Ref)` | `modals.js:1419-1423` | coordonnées appliquées **seulement si `type === 'spot'`** (`modals.js:1428-1431`) : un hôtel ou un bon plan photographié ne profite pas du géotag |
| Conversion DMS→décimal | `convertDMSToDD(d,m,s,dir)`, signe inversé pour `S`/`W` | `modals.js:1468-1474` | suppose des tableaux `[deg,min,sec]` ; EXIF renvoie parfois des rationnels → 🟡 ⚠️ à confirmer sur JPEG réels |
| Redimensionnement | `FileReader` → `Image` → `canvas`, côté max **800 px**, `toDataURL('image/jpeg', 0.7)` | `modals.js:1435-1454` | JPEG forcé (perte transparence) ; **orientation EXIF non appliquée** → photos pivotées possibles 🟡 |
| Stockage | base64 dans `spot.imageBase64`, donc dans l'enregistrement IndexedDB | `modals.js:125-130`, `state.js:79` | ~100-200 ko/image, réécrits par l'auto-save 5 s |
| Retrait | `removeSpotImage` (`modals.js:255`) ; `saveSpot` lit la vignette visible | `modals.js:128-130` | si la prévisualisation est masquée au moment de l'enregistrement, `imageBase64` est **écrasé à `null`** |
| Export | base64 extraite dans `images/spot_<id>.jpg`, remplacée par `imagePath` | `modals.js:1492-1501` | allège le `.pvi` (et supprime `routeCache`) |
| Import | relecture de chaque `imagePath` du ZIP en `data:image/jpeg;base64,…` | `modals.js:1540-1548` | ⚠️ la boucle `for…of importedState.spots` tourne **avant** l'assignation d'état : un paquet sans tableau `spots` lève une `TypeError` → message générique « Échec de la lecture du fichier .pvi » |

## 13. Algorithmes remarquables

### 13.1 Clustering « zones suggérées » (`runClusteringAlgorithm`, `modals.js:863-943`)

1. Paramètres lus avec défauts : rayon **25 km**, minimum **2 spots** (`modals.js:864-865`).
2. **Périmètre** : seuls les spots « libres » — `!s.target` et absents de tout `dailyItineraries`
   (`modals.js:867-873`). Si aucun : `alert('Tous les spots sont déjà rattachés…')` et sortie.
3. Regroupement glouton : pour chaque spot non visité, on agrège **tous** les spots à distance
   Haversine ≤ rayon, puis on les marque visités (`modals.js:884-901`). O(n²).
   **Ce n'est pas DBSCAN** : aucune propagation (pas de transitivité), et le résultat dépend de
   l'ordre de `appState.spots`.
4. Les groupes plus petits que le minimum sont abandonnés (`modals.js:898-900`) : ils restent
   simplement non affectés.
5. Par cluster retenu : création d'une `Zone` « Cluster k (n spots) » avec couleur **aléatoire**
   (`Math.random()`, `modals.js:907` — hors palette accessible du §13.2) et d'un `Hotel`
   « Hôtel suggéré Cluster k » au **barycentre** des spots, `nights = 1`, `radiusKm` = rayon saisi
   (`modals.js:916-930`).
6. **Les spots ne sont rattachés à rien** : ni `target`, ni `dailyItineraries` modifiés. Le clustering
   crée des secteurs que le seul mécanisme de proximité (§7.3) reliera après coup.
7. Aucun « annuler » : `invalidateRouteCache()` + `renderApp()` + `saveToLocalStorage()`
   (`modals.js:933-942`) persiste immédiatement ; la suppression se fait ensuite zone par zone.

### 13.2 Palette de couleurs des zones (détail dans `DOC_REVERSE.md`)

- `buildZoneColorPool` (`state.js:405-437`) : grille HSL 360/5 × `SATS [58,70,82]` ×
  `LIGHTS [42,49,56]`, filtrée sur le contraste WCAG avec le blanc **et** avec `#0f172a`
  (`MIN_CONTRAST = 3.0`), dédoublonnée à ΔE < 3, triée par éloignement de la teinte graine
  (`SEED_HUE = 245`).
- `computeZoneNeighborMatrix` (`state.js:439-456`) : matrice binaire « distances Haversine <
  `NEIGHBOR_RADIUS_KM` (100 km) » sur les ancres de zone, ancres invalides traitées « non voisines ».
- `buildDistinctPalette` (`state.js:458-499`) : glouton *farthest-point* en CIE Lab ; le ΔE à un
  voisin géographique est **pondéré par `NEIGHBOR_WEIGHT = 1.55`** dans le score `min` ; si le pool est
  plus petit que le nombre de zones, les seuils de contraste sont **relâchés 3.0 → 2.0 → 1.0**
  (`state.js:462-464`) ; `SOFT_WARN_ZONE_COUNT = 12` (`state.js:325`) déclenche l'avertissement de
  saturation dans la modale de zone (`modals.js:426-427`), et `NEIGHBOR_RADIUS_KM` sert aussi au
  préréglage du rayon d'une zone (`modals.js:462`).
- ⚠️ Le **seul** endroit produisant une couleur hors palette est le clustering (`modals.js:907`).
- 🟡 `ZONE_PALETTE.MIN_DELTA_E` (`18`, `state.js:322`) est **déclaré mais jamais lu** : la
  le dédoublonnage du pool utilise un seuil `3` écrit en dur (`state.js:425`). Modifier `MIN_DELTA_E`
  n'a donc aucun effet (constat A23).

## 14. Contrôle de cohérence (`checkCoherence`, `ui.js:1725-1795`)

Exécuté **seulement** en mode concepteur, à chaque `renderApp()` (`ui.js:378`).

| # | Règle | Sévérité | Réf. |
|---|---|---|---|
| 1 | Zone sans hébergement **et** non couverte par un transit de nuit (`nightTransitConsumed > 0`) | `danger` (rouge) | `ui.js:1734-1737` |
| 2 | Spot d'une journée du séjour (`checkinDay ≤ d < checkinDay + nights`) distant de plus de `hotel.radiusKm` (défaut 50) de **`zoneHotels[0]`** | `warning` (ambre) | `ui.js:1738-1755` |
| 3 | Journée sans **aucun** spot et sans transit de nuit | `info` (bleu ciel) | `ui.js:1758-1771` |

Restitution : compteur sur `#alertBadge` (`pvi.html:110`, masqué si 0 — `ui.js:1773-1777`) puis liste
`#coherenceList` avec style par sévérité (`ui.js:1779-1794`) ; message « Aucune anomalie détectée »
quand la liste est vide. Les textes sont injectés via `innerText` (`ui.js:1791`) : pas d'exécution
HTML possible de ce côté.

Angles morts :

- la règle 2 n'examine **que le premier hôtel** de la zone (`ui.js:1739`) ;
- jours de transit, sous-spots et **bons plans** ne sont jamais testés en distance ;
- aucune règle sur les coordonnées `NaN`, les `hotel.zoneId` orphelins, l'ordre chronologique
  géographiquement incohérent, les nuits d'hôtel sans point, les modes non routables ;
- les alertes ne sont ni persistées, ni horodatées, ni exportables, et ne sont plus recalculées en
  mode consultation (§10.1) : le badge peut afficher un chiffre périmé.

## 15. Génération du roadbook (`generateRoadbookContent`, `ui.js:1840-2070`)

1. **En-tête** (`ui.js:1842-1870`) : nom du voyage, date pivot, durée, distances totales, puis
   `enrichTripWithOsrmRoutes()` est rappelé (`ui.js:1841`) avant la sérialisation HTML.
2. **Synthèse par zone** (`ui.js:1872-1900`) : pour chaque zone, `calculateZoneTotalDistance` +
   résumé des nuits, liste des hôtels (avec lien Google Maps/`url`).
3. **Déroulé jour par jour** (`ui.js:1902-2025`) : pour chaque jour, `calculateDayRoute(day)` puis :
   - bandeau du jour : date longue, contexte (`getDayContextDescription`), badge zone, total jour
     (`getEffectiveDistanceAndDuration("day_<n>", …)`, préfixé `🚗` quand la valeur vient d'OSRM,
     préfixée `+` sinon — la **distinction « réel / à vol d'oiseau » est portée par ce seul sigle**,
     `ui.js:1939` et `1956`) ;
   - encart transit (`ui.js:1946-1964`) : **seul `dayRoute.transits[0]` est affiché**, un jour avec
     deux transits n'en montre qu'un ;
   - encart hébergement actif (`ui.js:1966-1968`) ;
   - grille « Spots prévus » (`ui.js:1970-2005`) : fusion `transitSpots` **puis** `dailyItineraries`,
     numérotée à partir du premier transit (les spots de transit prennent un badge `T`) ; un spot
     posé sur un transit **et** affecté au jour apparaît donc **deux fois** 🟡 ;
   - encart « Bons Plans du jour » (`ui.js:2007-2023`).
4. **Répertoire global** (`ui.js:2027-2067`) : tous les spots puis tous les bons plans, sans filtre.
5. Le résultat est écrit d'un bloc dans `#roadbookPrintArea` (`ui.js:2068`) ; les sauts de page sont
   pilotés par les classes `.page-break` / `.avoid-break` définies **deux fois** dans `pvi.css`
   (`pvi.css:127-136` puis `196-223`, deux blocs `@media print` redondants 🟡).

Observations :

- la fonction construit **un unique chaînage de ~23 000 caractères** de HTML, avec images base64
  embarquées (`ui.js:1999`, `2042`) : l'ouverture du roadbook est le point le plus coûteux de
  l'application en mémoire et en temps ;
- **aucun échappement** des champs saisis : `s.name`, `s.desc`, `bp.title`,
  `h.name`, `t.desc` et surtout `s.url` / `bp.url` / `h.url` sont interpolés **bruts** dans
  `innerHTML` et dans des attributs `href` (`ui.js:1967`, `1997-1998`, `2017-2018`, `2040-2041`).
  Même motif dans les popups Leaflet (`map.js:16`, `24`, `34`, `48`, `56`) et dans les cartes des
  panneaux. Un fichier `.pvi` importé contenant `<img src=x onerror=…>` ou `href="javascript:…"`
  est donc exécuté : **la frontière de confiance est inexistante** alors que l'application accepte
  des fichiers importés (§6.2). 🔴 (constat de conception, sans preuve d'exploitation en testing) ;
- `getTotalDays()` est bouclé intégralement : un voyage de 300 jours produit un document de 300
  sections, sans pagination paresseuse.

## 16. Qualité, tests, conventions

| Aspect | Constat |
|---|---|
| Tests automatisés | **Aucun** fichier de test, aucun framework de test dans le dépôt (pas de `package.json`, pas de script de lint) |
| Outillage | Aucun bundler, aucun formateur, aucune CI : `pvi.html` charge les scripts directement, dans l'ordre (§2.4) |
| Types | JavaScript `var`/`let` non typé ; `parseFloat`/`parseInt` sans contrôle de `NaN` à l'écriture (`modals.js:117-118`, `311-313`, `317`), mais complétions défensives à la lecture (`state.js:144-153`) |
| Conventions de nommage | anglophone pour la structure (`zones`, `hotels`, `dailyItineraries`), **francophone pour le métier** (`bonsPlans`, `transit_dep_first`, `modeValues` en français) ; identifiants DOM en camelCase préfixés par l'entité (`spotLat`, `hotelNights`) |
| Commentaires | en français, denses dans `state.js` (explications de règles métier) ; **bloc de documentation d'en-tête de fichier** absent de `ui.js`/`modals.js` |
| Journalisation | `console.log` verbeux en production (`map.js:320-363` sur chaque `quickAdd`), `console.warn`/`console.error` ciblés ; aucun niveau de log, aucun commutateur |
| Gestion d'erreur | `try/catch` dans `modals.js` (réseau, import/export) et autour des `fetch` OSRM de `state.js` ; **absent** des 4 `search*Address` de `map.js` (masquées, A15) et des appels `saveToLocalStorage()`. Réponses utilisateur par `alert()` (bloquant, non stylable) : 12 `alert(` / 7 `confirm(` dans le code chargé |
| Accessibilité | contraste des couleurs de zone calculé pour le texte (§13.2), thème sombre ; mais **0 attribut `aria-*`, 0 `role`, 0 `alt`, 0 `tabindex` dans les 5 fichiers applicatifs et `pvi.html`** ; modales sans rôle ni piège à focus, aucune fermeture par Échap ni par clic sur le fond, 45 `<label>` sans `for` 🟠 |

## 17. Registre des constats (priorisés)

23 constats : **3 🔴 P1** (sécurité / perte de données), **6 🟠 dont 2 classés P1** (fiabilité des
données écrites) **et 4 P2** (maintenabilité, cache, services), **14 🟡 P2-P3** (confort, cohérence,
limites connues). Ordre de traitement conseillé : A1 → A22 → A2 → A3
(frontière de confiance et imports), puis A4/A5 (données écrites), puis A6/A7/A15 (cache et services),
le reste en fonction des irritants utilisateurs.

| # | Constat | Impact utilisateur | Sév. | Preuve |
|---|---|---|---|---|
| A1 | Aucun échappement des données utilisateur dans `innerHTML` / `href` (roadbook, popups, cartes) | exécution de HTML/JS à l'ouverture d'un `.pvi` tiers | 🔴 P1 | `ui.js:1967`, `1997-1998`, `2041` ; `map.js:16`, `34` |
| A2 | `accept=".pvi,.zip,.json"` alors que seul le ZIP est traité | import d'un `voyage.json` en échec, message trompeur | 🔴 P1 | `pvi.html:140` vs `modals.js:1530-1535` |
| A3 | Import sans confirmation ni sauvegarde de secours | perte du voyage en cours | 🔴 P1 | `modals.js:1550-1579` |
| A4 | `saveToLocalStorage()` jamais attendue ni catchée | perte silencieuse si quota (photos base64) | 🟠 P1 | `state.js:57-100`, appel nu `ui.js:380` |
| A5 | `parseFloat` non validé sur les coordonnées | `NaN` persisté, marqueurs et distances cassés | 🟠 P1 | `modals.js:117-118`, `311-312`, `591-592` |
| A6 | `invalidateRouteCache()` global sur toute micro-modification | N+M requêtes OSRM séquentielles à chaque édition | 🟠 P2 | `state.js:1002-1007` + 35 sites d'appel (18 `modals.js`, 13 `ui.js`, 2 `map.js`, 2 `state.js`) |
| A7 | `isCacheStale` écrit 6 fois, lu 0 fois | aucune alerte « durées périmées » | 🟠 P2 | `state.js:42`, `151`, `1004` ; `ui.js:22`, `205` ; `modals.js:1568` |
| A8 | Identifiants `préfixe_<Date.now()>` | collision possible (créations en série) | 🟡 P2 | `modals.js:146`, `338`, `486`, `612`, `909`, `922` |
| A9 | Nuits lues uniquement sur `zoneHotels[0]` | nuits d'un 2e hôtel ignorées du calendrier | 🟡 P2 | `state.js:659`, `ui.js:1739` |
| A10 | `ui.planning.js` : 373 lignes mortes, 3 paires de fonctions homonymes | risque de corriger le mauvais fichier (dont 4 masquages silencieux, A15) | 🟡 P2 | `pvi.html:723-732` |
| A11 | Fuseau déduit de la longitude, DST par mois | heures de soleil fausses de ±1 h hors Europe | 🟡 P2 | `state.js:628-642` |
| A12 | `manifest.json` / `sw.js` référencés mais absents | installation et offline réel impossibles, 404 en console | 🟡 P2 | §2.3 |
| A13 | Tuiles jamais adaptées au thème sombre (`updateMapTileLayer` non définie) | carte éblouissante de nuit | 🟡 P3 | `ui.js:81-83`, `150-152` |
| A14 | Re-render intégral à chaque action | perte de focus, flicker, passage à l'échelle limité | 🟡 P3 | `ui.js:363-381` |
| A15 | Doublon `searchSpotAddress`/`searchHotelAddress`/`searchBpAddress`/`searchEndpointAddress` : celles de `map.js:155-231` sont **masquées** par celles de `modals.js:1118-1391` (chargé après) ; de plus Nominatim est appelé sans `limit` / `accept-language` / throttle / cache | modifier la recherche d'adresse dans `map.js` n'a **aucun effet** ; résultats non localisés, 429 possibles | 🟠 P2 | `map.js:155`, `178`, `201`, `224` vs `modals.js:1118`, `1191`, `1264`, `1337` |
| A16 | `checkCoherence` suspendu en mode consultation | badge d'alerte affiché mais périmé | 🟡 P3 | `ui.js:370-381` |
| A17 | `imageBase64` remis à `null` si la prévisualisation est masquée à l'enregistrement | perte de photo | 🟡 P3 | `modals.js:128-130` |
| A18 | Somme des km d'une zone sur `]checkin, checkout[` | journée d'arrivée non comptée | 🟡 P3 | `state.js:923-928` |
| A19 | Roadbook : `transits[0]` seul affiché, `transitSpots` + `dailyItineraries` concaténés | jour à 2 transits amputé ; spot double | 🟡 P3 | `ui.js:1946-1947`, `1971` |
| A20 | Accessibilité absente : 0 `aria-*` / `role` / `alt` / `tabindex`, pas d'Échap, pas de piège à focus, `label` sans `for` | navigation clavier et lecteurs d'écran inutilisables | 🟡 P3 | comptage global ; `modals.js:10-22` |
| A21 | `formatMarkdownToHtml` (`modals.js:967-976`) convertit du Markdown en HTML par `innerHTML`, sans assainissement ; `openHelpModal` injecte en plus le contenu de `help.html` **tel quel** (`modals.js:958`) | tout fichier d'aide remplacé dans le dossier est exécuté comme du HTML | 🟡 P3 | `modals.js:950`, `958`, `967-976` |
| A22 | Import `.pvi` non défensif : itération sur `importedState.spots` avant normalisation | `TypeError` masquée en message générique, import impossible sans diagnostic | 🟠 P2 | `modals.js:1540-1548`, `1578-1580` |
| A23 | `ZONE_PALETTE.MIN_DELTA_E` est mort : la séparation des couleurs est fixée par un `3` en dur | réglage de la palette sans effet ; deux « vérités » de conception coexistent | 🟡 P3 | `state.js:322` vs `state.js:425` |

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

## 19. Index des points d'entrée à connaître

| Besoin | Fonction | Réf. |
|---|---|---|
| Comprendre l'amorçage | `window.onload` | `ui.js:119-240` |
| Changer une règle de calendrier | `getZoneComputedDates` | `state.js:650-717` |
| Changer la définition d'un transit | `getTransits` | `state.js:728-774` |
| Changer la chaîne d'étapes d'un jour | `calculateDayRoute` | `state.js:848-918` |
| Changer le rattachement point → zone | `getZoneAnchorPoint` / `getNearestZoneInfo` | `state.js:243-310` |
| Changer le routage OSRM | `fetchOsrmRoute` / `enrichTripWithOsrmRoutes` | `state.js:949-989` / `ui.js:1797-1838` |
| Ajouter un champ à une entité | couple `open*Modal` / `save*` | `modals.js:28/113`, `266/307`, `382/470`, `536/587`, `755/806`, `719/733` |
| Ajouter une règle de validation | `checkCoherence` | `ui.js:1725-1795` |
| Changer le format `.pvi` | `exportZIP` / `importZIP` | `modals.js:1476` / `modals.js:1520` |
| Changer le carnet imprimé | `generateRoadbookContent` + `@media print` | `ui.js:1840-2070` / `pvi.css` |
| Changer la palette de zones | `ZONE_PALETTE` + `buildDistinctPalette` | `state.js:316-326`, `458-499` |
| Changer le rendu carte | `renderMapMarkers` / `onMapClick` | `map.js:6-96` / `map.js:98-153` |
| Cadrer automatiquement la carte | `shouldFitBoundsOnce` + `fitBounds` | `map.js:83-94` |
| Changer d'onglet gauche (structure / planning / spots) | `switchLeftTab` | `ui.js:87-115` |
| Basculer concepteur ↔ consultation | `switchViewMode` | `ui.js:242-267` |
| Mode « focus carte » (plein écran mobile) | `toggleMapFocus` | `ui.js:269-286` |
| Changer de thème (seule préférence hors `appState`) | `toggleTheme` / `updateThemeUI` | `ui.js:68-80` |
| Déclencher un recalcul OSRM manuel | `recalculateOsrmRoutes` (bouton `#recalculateOsrmBtn`) | `ui.js:9-33`, branchement `ui.js:191-193`, `pvi.html:119` |

## 20. Constantes et valeurs « magiques »

| Valeur | Signification | Réf. |
|---|---|---|
| `4000` ms | timeout OSRM | `state.js:962` |
| `5000` ms | auto-save IndexedDB | `ui.js:223-227` |
| `150` / `200` / `300` ms | recalcul de taille Leaflet après changement d'onglet/mode/amorçage | `ui.js:113`, `263`, `285`, `291`, `212-218` |
| `2000` ms | durée de la surbrillance de localisation | `ui.js:2117-2119` |
| `50` km | rayon de confort d'un hôtel par défaut | `modals.js:290`, `317` ; `ui.js:1740` |
| `25` km / `2` spots | défauts du clustering | `modals.js:864-865` |
| `100` km / `1.55` / `3.0` / `12` | rayon de voisinage, poids, contraste mini, seuil d'alerte de la palette (`ZONE_PALETTE`) | `state.js:320-325` |
| `18` (`MIN_DELTA_E`) | **constante morte** : déclarée, jamais lue (voir A23) | `state.js:322` |
| `800` px / `0.7` | borne et qualité JPEG des photos | `modals.js:1442-1454` |
| `48.8566 / 2.3522` | Paris, repli des extrémités à l'import | `modals.js:1563-1564` |
| `48.591 / 2.217` | Ollainville : point de départ par défaut **et** repli de la vue carte si la première zone n'a pas d'ancre | `state.js:20` ; `ui.js:146-149` |
| `2025-11-22` | `pivotDate` par défaut | `state.js:17` |
| `new Date()` (UTC) | `pivotDate` par défaut **à l'import** si absent du `.pvi` | `modals.js:1551` |
| `6371` km | rayon terrestre de la formule de Haversine | `state.js:230` |
| `90.833` ° | zénith solaire (réfraction atmosphérique) de la formule NOAA | `state.js:565` |
| `23.45` / `9.87` / `7.53` / `1.5` / `720` | coefficients NOAA (déclinaison, équation du temps, midi solaire) | `state.js:552-574` |
| `1440` | modulo de normalisation des minutes en heure locale | `state.js:595` |
| `86400000` ms | calcul du jour de l'année (`dayOfYear`) | `state.js:613` |
| `3` | écart de teinte ΔE en deçà duquel une couleur est dédoublonnée | `state.js:425` |
| `72` / `49` | saturation et luminosité de la couleur « graine » de la palette | `state.js:407` |
| `1` nuit | défaut de `nightCount` d'un transit de nuit (arrivant ou partant) | `state.js:668`, `675`, `685`, `692` |
| `6` décimales | arrondi des coordonnées lues au clic sur la carte (`toFixed(6)`) | `map.js:120-149` |
| `5` (résultats) | nombre de propositions Nominatim affichées (`slice(0, 5)`) | `map.js:164`, `187`, `210`, `233`, `256` ; `modals.js:1139`, `1212`, `1285`, `1358` |

## 21. Liens avec les autres documents

| Document | Contenu | Complémentarité |
|---|---|---|
| `DOC_REVERSE.md` | historique des correctifs déjà appliqués (palette de zones §1-8, frise collante §9) et mesures d'efficacité (ΔE mini 29.6 → 64.5) | porte les **preuves d'exécution** des algorithmes décrits ici au §13.2 |
| `prompt.txt` | cahier des charges initial + contrat JSON documentaire | à confronter au §5.3 pour mesurer l'écart intention/implémentation |
| `help.html` | guide utilisateur, chargé à l'exécution par `fetch` ; `openHelpModal` détecte un fragment HTML (`/^\s*</`) et l'insère tel quel, sinon le passe à `formatMarkdownToHtml` (`modals.js:945-965`) | vocabulaire métier côté utilisateur, à confronter aux noms de code (§4) ; le HTML d'aide est injecté **sans échappement** (A1) |
| `.clinerules` | contraintes de méthode de l'agent (pas de scripts pour éditer, blocs de 150-200 lignes, documentation externe) | origine du présent fichier (§0) |

## 22. Limites de cette analyse et vérifications restantes

Ce document est issu d'une **lecture statique** : rien n'a été exécuté, donc les points suivants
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
3. Aucun test de sécurité n'a été tenté (pas de payload injecté) : A1 est un **constat de code**, pas
   une vulnérabilité démontrée par exploitation.
4. `leaflet.js`, `jszip.min.js`, `exif-js.js`, `cdn.tailwindcss.com_3.4.17.js`, `all.min.css` et
   `ui.zip` sont traités comme des artéfacts tiers (§2.4) et ne sont pas analysés.
5. **Passe de re-vérification** : tous les compteurs du §1 (`156` fonctions, `90` `innerHTML`,
   `12 alert` / `7 confirm`, `46 + 94 onclick`, `54 console.log`, `45 <label>` sans `for`, `0 aria-*`),
   les lignes du §6.2 (`39` appels à `saveToLocalStorage()`), du §16 et du §20 ont été ré-exécutés par
   balayage regex sur l'état courant du dépôt ; les lignes invérifiables ont été **supprimées** du §20
   plutôt que conservées « à titre indicatif ».

## Conclusion pour un repreneur

Trois réflexes à garder quand on modifie ce code :

1. **Toujours repartir de `renderApp()`** : c'est le seul véritable « routeur » de l'application ;
   tout état non reconstruit par lui est, par construction, voué à se désynchroniser.
2. **Ne jamais chercher une entité par id « en dur »** : les transits et les dates n'existent pas dans
   `appState`, ils sont **recalculés** (§7.1, §7.4). Une modification qui écrit un transit doit passer
   par `customTransits`.
3. **Toute mutation appeler `invalidateRouteCache()` puis `renderApp()`** : le premier sans le second
   laisse l'écran faux, le second sans le premier laisse des durées mensongères — c'est le seul
   protocole d'écriture du projet, et il est rejoué à la main sur **38 sites d'appel pour `renderApp()`**
   (`ui.js` 16, `modals.js` 18, `map.js` 2, `state.js` 2) et **35 pour `invalidateRouteCache()`**
   (`modals.js` 18, `ui.js` 13, `map.js` 2, `state.js` 2).