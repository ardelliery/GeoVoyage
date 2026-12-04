# DOC_RECUEIL_EXIGENCES_AS_BUILT — GeoVoyage v2.4

> **Recueil d'exigences de la version réalisée** (*as-built*) : constat numéroté, prouvé et vérifiable de ce
> que le build actuel **fait effectivement**, au niveau fonctionnel et technique.
> Aucune prescription, aucune recommandation, aucun renvoi à une version cible : ce document décrit l'état du
> dépôt, pas ce qu'il faudrait en faire. Les comportements défaillants y sont consignés **en tant que comportement
> réalisé**, sans qualification normative.
>
> Date d'analyse : décembre 2026 · Version du document : 1.0 · Build analysé : GeoVoyage v2.4
> (`pvi.html:6`, titre réel « GeoVoyage - Planificateur & Viewer Offline Bi-Mode »).
> Export machine des exigences : **`DOC_RECUEIL_EXIGENCES_AS_BUILT.csv`** (une ligne par exigence, filtrable).

## Sommaire

| # | Section | Nature | Identifiants |
|---|---|---|---|
| 0 | Objet, méthode, conventions de lecture | cadrage | — |
| 1 | Synthèse chiffrée du build | mesure | — |
| 2 | Artefacts et chargement | périmètre | ART- |
| 3 | Vocabulaire réellement en usage | sémantique | GLS- |
| 4 | Exigences fonctionnelles | **cœur fonctionnel** | FON- |
| 5 | Architecture, modules et protocole d'écriture | technique | ARC- |
| 6 | Modèle de données effectif | technique | DON- |
| 7 | Persistance et cycle de vie des données | technique | PER- |
| 8 | Contrats d'échange de fichiers | interopérabilité | ECH- |
| 9 | Services externes et politique réseau | intégrations | SVC- |
| 10 | Structure d'interface et contrat DOM | écran | IHM- |
| 11 | Règles de calcul et algorithmes en vigueur | métier | CAL- |
| 12 | Rendu, interaction et performance | exécution | RES- |
| 13 | Sécurité constatée | exposition | SEC- |
| 14 | Qualité, observabilité, accessibilité | qualité | QAL- |
| 15 | Capacités annoncées absentes du build | écart | ABS- |
| 16 | Limites de l'analyse et reproductibilité des mesures | recul | — |
| A | Annexe — inventaire exhaustif des fonctions | référence | — |
| B | Annexe — inventaire des identifiants DOM | référence | — |
| C | Annexe — valeurs en dur | référence | — |
| D | Annexe — correspondance avec le guide embarqué | référence | — |

## 0. Objet, méthode et conventions

### 0.1 Objet

Disposer d'un **état des lieux opposable** de GeoVoyage v2.4 : toute capacité du produit est écrite sous forme
d'exigence identifiée, rattachée à l'implémentation qui la produit et à la manœuvre qui la démontre. Le recueil
répond à trois questions, et à elles seules :

1. **Que sait faire le produit aujourd'hui**, et comment cela se manifeste-t-il à l'écran ?
2. **Sur quels mécanismes internes ce comportement repose-t-il** — structures, ordre de chargement, contrats,
   valeurs en dur — donc ce qui est réellement modifiable sans effet de bord ?
3. **Qu'est-ce qui est annoncé mais absent**, pour que le périmètre réel du build ne soit pas surévalué.

### 0.2 Méthode

- Lecture **fenêtre par fenêtre de 150 à 200 lignes** des cinq fichiers JavaScript applicatifs (5 523 lignes) et de
  la structure de `pvi.html` (735 lignes) : aucune analyse « en une passe » d'un fichier de plus de 1 000 lignes.
- Chaque exigence est **rattachée à une référence `fichier:ligne`** relevée dans l'état courant du dépôt et contrôlée
  par recherche textuelle du motif qu'elle cite.
- Les compteurs du §1 et des §12 à §15 sont produits par **balayage régulier sur les fichiers eux-mêmes** ; la
  commande de mesure est rappelée en §16 pour pouvoir être rejouée.
- Rien n'est exécuté dans un navigateur lors de l'analyse : la colonne **Confiance** signale ce qui relève de la
  lecture seule. Les points déjà éprouvés par exécution (algorithme de palette, frise collante) portent la marque ✅.
- **Aucun fichier de code n'a été modifié** par l'écriture de ce recueil, et aucun commentaire n'y a été injecté :
  la documentation reste externe aux sources.

### 0.3 Conventions d'écriture

- Temps : **présent de l'indicatif** (« le système recalcule… », « la modale s'ouvre… »). Les formes « devra »,
  « devrait », « il faudrait » sont proscrites de ce document.
- Une exigence égale **un comportement observable**, pas une ligne de code. Une ligne sans effet constatable à
  l'usage relève des annexes, pas du corps du recueil.
- Le vocabulaire employé est celui **visible par l'utilisateur** (« Secteur », « Spot », « Bon plan », « Transit »),
  le nom de code correspondant étant rappelé en §3.
- Les formules chiffrées sont données avec leur source : « N sites d'appel » signifie N occurrences comptées.

### 0.4 Gabarit d'une ligne

| Colonne | Contenu |
|---|---|
| **ID** | `FON-nn` pour le fonctionnel ; `ARC` `DON` `PER` `ECH` `SVC` `IHM` `CAL` `RES` `SEC` `QAL` pour le technique ; `ABS` pour ce qui manque |
| **Comportement réalisé** | ce que le système fait, au présent, avec ses valeurs réelles |
| **Preuve** | `fichier:ligne` de l'implémentation (plusieurs ancres séparées par `;`) |
| **Vérification** | manœuvre concrète, réalisable sans instrument de mesure |
| **Statut** | voir §0.5 |
| **Conf.** | ✅ lu et éprouvé à l'exécution · 🟡 lu, non exécuté · ⚠️ inféré d'indices concordants |

### 0.5 Statuts

| Statut | Signification |
|---|---|
| `effectif` | le comportement est produit par le code chargé et atteint l'écran |
| `partiel` | le comportement existe mais laisse un cas non traité, visible à l'usage |
| `interne` | exigence de structure sans manifestation directe à l'écran (contrat, ordre de chargement, garde-fou) |
| `annoncé-absent` | le build annonce la capacité (titre, attribut HTML, appel de fichier) sans la réaliser |
| `mort` | le code existe dans le dépôt mais n'est jamais atteint à l'exécution |

### 0.6 Périmètre et hors périmètre

**Dans le périmètre** : les quatre fichiers chargés par `pvi.html` (`state.js`, `map.js`, `modals.js`, `ui.js`), le
markup et la feuille de style (`pvi.html`, `pvi.css`), le contenu réellement servi (`help.html`, `prompt.txt`),
l'état de `ui.planning.js` bien que non chargé, et le comportement dans un navigateur de bureau récent.

**Hors périmètre** : les bibliothèques tierces fournies (`leaflet.js`, `jszip.min.js`, `exif-js.js`,
`cdn.tailwindcss.com_3.4.17.js`, `all.min.css`), considérées seulement pour leurs points d'entrée utilisés ;
l'archive `ui.zip` (artefact) ; le rendu sur mobile natif, non instrumenté ; toute mesure chronométrée de
performance (les coûts sont qualifiés par la structure des boucles, pas mesurés).

**Ce que ce document n'est pas** : une analyse d'architecture (le *pourquoi* des mécanismes n'y est pas développé),
un registre de défauts à corriger, la spécification d'une version ultérieure, ni une maquette.

## 1. Synthèse chiffrée du build

### 1.1 Le build en dix lignes

1. Une **page unique** (`pvi.html`, 735 lignes), sans construction ni dépendance installée, ouverte en `file://` ou
   servie statiquement, qui charge **4 scripts applicatifs dans un ordre imposé** (`state.js` → `map.js` →
   `modals.js` → `ui.js`, `pvi.html:723-732`).
2. **Un seul objet d'état** `appState` à 18 clés (`state.js:14-44`), **5 variables globales de rendu**
   (`map`, `mapMarkers`, `routePolyline`, `mapPickMode`, `shouldFitBoundsOnce`, `state.js:46-50`), aucune
   encapsulation : tout est accessible et modifiable depuis n'importe quel module.
3. **156 fonctions déclarées** (44 + 11 + 54 + 35 dans les fichiers chargés, 12 dans le fichier non chargé), toutes
   au niveau global, sans module ni import.
4. **Deux modes de travail** commutables — Concepteur et Voyageur — **cinq entités métier** (Secteur, Hébergement,
   Spot, Bon plan, Transit), **trois onglets** de travail à gauche, **10 modales** et **une carte** Leaflet.
5. La persistance se fait dans **IndexedDB** (`GeoVoyageDB` / magasin `appState` / **clé unique `mainState`**,
   `state.js:53-55,79`) par **écriture totale de l'objet d'état**, et un enregistrement automatique toutes les
   **5 secondes** (`ui.js:223-227`).
6. **Aucun verrouillage, aucune écriture partielle, aucune version de schéma** : un seul magasin sans index, une
   seule clé, pas de contrôle de cohérence entre deux écritures.
7. Le hors-ligne est **revendiqué à trois niveaux** — titre « Viewer Offline » (`pvi.html:6`), `manifest.json`
   (`pvi.html:9`), `sw.js` enregistré (`state.js:6-12`) — et les trois cibles n'existent pas dans le dépôt.
8. Les itinéraires routiers sont **calculés en direct** vers un service public, **avec un cache en mémoire**
   (`appState.routeCache`) recréé vide à chaque ouverture de page (`state.js:991-993`, `state.js:152`), donc sans
   effet entre deux séances.
9. **90 injecteurs de HTML** (`innerHTML`) et **108 gestionnaires en ligne** générés dans les gabarits, plus 52 dans
   le markup : toute la surface d'affichage passe par concaténation de chaînes.
10. Un **second moteur de planification est présent dans le dépôt mais jamais chargé** (`ui.planning.js`, 373
    lignes, 12 fonctions) : il reproduit à l'identique 11 noms de fonction du moteur actif et n'est atteint
    d'aucune façon.

### 1.2 Compteurs mesurés

Balayage régulier sur les fichiers eux-mêmes (rejeu en §16.2), fichiers chargés uniquement, sauf mention contraire.

| Mesure | Valeur | Détail |
|---|---|---|
| Lignes de JavaScript applicatif | **5 523** | 2 141 `ui.js` · 1 582 `modals.js` · 1 059 `state.js` · 368 `map.js` · 373 `ui.planning.js` (non chargé) |
| Fonctions déclarées | **156** | `ui.js` 35 · `modals.js` 54 · `state.js` 44 · `map.js` 11 · `ui.planning.js` 12 |
| Occurrences d'`innerHTML` | **90** | `ui.js` 55 · `modals.js` 30 · `map.js` 5 · `state.js` 0 |
| Gestionnaires `onclick=` dans les gabarits JS | **108** | `ui.js` 91 · `ui.planning.js` 19 · `map.js` 10 · `modals.js` 4 |
| Gestionnaires en ligne dans `pvi.html` | **52** | 46 `onclick` · 3 `onchange` · 3 `oninput` |
| Éléments de `pvi.html` | **56 boutons, 53 champs, 5 listes, 45 étiquettes, 138 `id`** | dont 45 étiquettes **sans attribut `for`** |
| `alert(` / `confirm(` | **12 / 7** | `alert` : 12 dans `modals.js` · `confirm` : 5 dans `modals.js`, 2 dans `state.js` |
| Journaux de console | **99** | 54 `console.log` · 32 `console.error` · 13 `console.warn` |
| Appels `document.getElementById` | **308** | couplage direct au markup depuis la logique |
| `parseFloat(` | **38** | dont les 4 moteurs de recherche d'adresse (`map.js:253-255`, `modals.js:805-807`, `ui.js:1869-1871`, `ui.planning.js:269-271`) |
| `fetch(` | **11** | tous sur des services externes (§9) |
| Écoutes `addEventListener` | **17** | `ui.js` 8 · `map.js` 3 · `modals.js` 4 · `state.js` 1 · `pvi.html` 1 |
| Garde-fous `typeof x === 'function'` | **37** | `modals.js` 19 · `ui.js` 15 · `map.js` 2 · `pvi.html` 1 |
| Attributs d'accessibilité | **0** | `pvi.html` : 0 `aria-*`, 0 `role`, 0 `tabindex`, 0 `alt` |
| Classes conditionnelles de thème | **418** occurrences de `dark:` dans `pvi.html` | plus 4 blocs `.dark` en dur (`pvi.css:14,40,164,168`) |
| Couleurs en dur dans `pvi.css` | **12** teintes distinctes, 12 `!important` | palette slate + `#6366f1` (`pvi.css:112,181`) ; aucune variable `--pvi-*`, aucun `prefers-reduced-motion`, aucun `prefers-contrast` |
| Pipeline de construction / tests / analyse statique | **aucun** | pas de `package.json`, `*.test.*`, `*.config.*`, `*.yml` |

### 1.3 Ce que le build sait faire

| Domaine | Capacités réellement au rendez-vous | Section |
|---|---|---|
| Structure | secteurs nommés et colorés, hébergements rattachés à un secteur, points et bons plans en inventaire partagé, rattachement d'un point à un jour ou à un transit | §4.2 |
| Planning | jours indexés depuis la date de départ, frise collante, sélection bornée du jour, tournée du jour ordonnable, affectation en masse par regroupement géographique | §4.3, §4.4 |
| Transits | points-étapes de transit, bascule nuit (nombre de nuits + bloc d'informations), transits libres entre deux lieux, recalcul routier à la demande | §4.3, §4.7 |
| Carte | fond OpenStreetMap, marqueurs par catégorie et cercle de confort, polyligne unique continue, recherche d'adresse, prise de coordonnées au clic, recallage automatique au premier rendu | §4.5 |
| Échanges | export/import d'un paquet `.pvi` (archive ZIP contenant `voyage.json` et le dossier `images/`), impression du carnet de route en HTML | §4.8, §8 |
| Voyageur | synthèse par jour, heures de lever/coucher du soleil, itinéraire du jour en lien externe, bandeau de contexte à trois états | §4.6 |
| Cohérence | contrôle en un passage de trois règles (secteur sans hébergement, point hors rayon de confort, journée vide) avec pastille compteur et modale de détail | §4.4 |

## 2. Artefacts et chargement

| ID | Comportement réalisé | Preuve | Vérification | Statut | Conf. |
|---|---|---|---|---|---|
| ART-01 | Le point d'entrée unique est `pvi.html` ; `lang="fr"`, classe `dark` posée dès `<html>`, titre « GeoVoyage - Planificateur & Viewer Offline Bi-Mode » | `pvi.html:2,6` | Afficher le code source de la page | effectif | ✅ |
| ART-02 | Quatre scripts applicatifs sont chargés en fin de `<body>` dans l'ordre `state.js`, `map.js`, `modals.js`, `ui.js`, ce dernier portant le commentaire « doit être en dernier » | `pvi.html:722-732` | Lire les 14 dernières lignes de `pvi.html` | effectif | ✅ |
| ART-03 | Le thème est résolu **avant** toute feuille de style par un script en ligne : `localStorage.getItem('pvi-theme') === 'light'` retire la classe `dark`, sinon l'ajoute. Thème au premier lancement : **sombre** | `pvi.html:29-36` | Vider le stockage du site puis recharger | effectif | ✅ |
| ART-04 | Deux autres scripts en ligne complètent l'amorçage : configuration Tailwind (`darkMode: 'class'`, nuancier `brand` à 4 valeurs) et rappel de `updateThemeUI` sur `DOMContentLoaded` | `pvi.html:16-27,695-720` | Inspecteur → Sources → documents en ligne | effectif | ✅ |
| ART-05 | Les bibliothèques sont appelées par URL distante : Tailwind 3.4.17, Leaflet 1.9.4 (CSS puis JS), Font Awesome 6.4.0, **EXIF.js sans numéro de version**, JSZip 3.10.1 | `pvi.html:15,39,40,43,46,49` | Charger hors connexion : carte, icônes et mise en page disparaissent | effectif | ✅ |
| ART-06 | Les copies locales des mêmes bibliothèques (`leaflet.js`, `all.min.css`, `jszip.min.js`, `exif-js.js`, `cdn.tailwindcss.com_3.4.17.js`) sont présentes dans le dépôt et **référencées par aucune page** | `pvi.html:15-52` (aucun `src` local) | Comparer le contenu du dossier et les attributs `src`/`href` | mort | ✅ |
| ART-07 | `ui.planning.js` n'est **jamais chargé** : sur ses 12 fonctions, 10 portent un nom unique jamais appelé depuis les fichiers chargés, 2 (`detachSpotFromDay`, `detachBonPlanFromDay`) sont redéfinies dans `ui.js` | `pvi.html:722-732` ; `ui.planning.js:5,116,190,198,206,235,252,294,308,317,326,339` ; `ui.js:876-877` | Inspecteur → Sources : le fichier est absent de l'arbre | mort | ✅ |
| ART-08 | `pvi.css` (213 lignes) est la seule feuille applicative : utilitaires Leaflet et modales, 4 blocs conditionnés au thème (`pvi.css:14,40,164,168`), deux blocs `@media print` (`pvi.css:127,196`), **aucune variable `--pvi-*`**, aucun `@font-face` | `pvi.html:52` | Ouvrir `pvi.css` et chercher `--` et `@font-face` | effectif | ✅ |
| ART-09 | `help.html` (442 lignes) est récupérée par `fetch('help.html')` et projetée dans la modale d'aide | `modals.js:945-965` ; `pvi.html:114,667` | Bouton « ? » : le guide s'affiche | effectif | 🟡 |
| ART-10 | `prompt.txt` (239 lignes) n'est ouvert par aucun code : son contenu ne parvient à l'écran que parce qu'il a été **recopié à la main** dans `help.html` | 0 occurrence du nom du fichier dans `pvi.html` et les 4 JS | Balayer les sources à la recherche du nom du fichier | effectif | ✅ |
| ART-11 | Quatre artefacts de travail sont sans effet à l'exécution : `ui.zip`, `extracted_template.html`, `extracted_script.js`, `fix_prompt.js`, ainsi que le dépôt `node_modules/` | dépôt | Aucun de ces noms n'apparaît dans `pvi.html` | mort | ✅ |
| ART-12 | L'écriture de ce recueil n'a modifié aucun fichier de code et n'y a injecté aucun commentaire : la documentation reste externe aux sources | §0.2 | Comparer les empreintes des sources avant/après | interne | ✅ |

## 3. Vocabulaire réellement en usage

### 3.1 Correspondance écran ↔ code

| ID | Terme à l'écran | Nom dans le code | Repère | Sens exact dans ce build |
|---|---|---|---|---|
| GLS-01 | Secteur | `zones[]`, `zoneId` | `state.js:23-25` | Espace de séjour nommé, porteur d'une couleur ; **contient** des hébergements et porte des points et des bons plans |
| GLS-02 | Hébergement | `hotels[]` | `state.js:26-28` | Point dormir rattaché à un secteur par `zoneId` ; porte `nights`, `radiusKm`, `arrivalDay`, `arrivalTime` |
| GLS-03 | Spot | `spots[]` | `state.js:29-31` | Point d'intérêt rattaché à un hébergement au moment de la création ; peut être rattaché à un autre point (`parentId`) ou à un transit (`target`) |
| GLS-04 | Bon plan / Good deal | `bonsPlans[]`, `dailyBonsPlans` | `state.js:32-35,37` | Adresse utile non contractuelle, affectable à un transit, à un secteur ou à un jour |
| GLS-05 | Case | `dailyItineraries[jour] = [spotId…]` | `state.js:36` | Liste ordonnée des points affectés à un jour : **seule représentation d'une journée** |
| GLS-06 | Transit | `customTransits[]` + cinq identifiants de convention | `state.js:22` ; `ui.js:643-645` | Tronçon entre deux extrémités ; le trajet aller est produit par une **convention d'identifiant**, pas par un enregistrement |
| GLS-07 | Concepteur / Voyageur | `viewMode: 'designer' \| 'traveler'` | `state.js:15` ; `ui.js:242-267` | Deux rendus du même état ; le second n'ouvre aucun chemin d'écriture |
| GLS-08 | Frise chronologique | `timelineHeader`, `renderTimelineHeader` | `pvi.html:148` ; `ui.js:328` | Barre collante des jours, des bornes de secteurs et des trois boutons de navette |
| GLS-09 | Focus carte | `mapFocusMode` | `state.js:41` ; `ui.js:269-286` | Masquage des colonnes latérales ; l'état est mémorisé mais ne revient pas au rechargement (ABS-16) |
| GLS-10 | Carnet de route | `generateRoadbookContent` | `ui.js:1886` | Mise en page d'impression à deux colonnes assemblée par concaténation de chaînes |

### 3.2 Mots du code qui ne sont pas ceux de l'écran

| ID | Mot du code | Ce qu'il désigne vraiment | Repère | Conséquence à la lecture ou à l'usage |
|---|---|---|---|---|
| GLS-11 | `zone` | le secteur | `state.js:23` | Une « Zone » n'a aucun rapport avec une zone dessinée sur la carte |
| GLS-12 | `hotel` | l'hébergement, toute nature | `state.js:26` | Un camping ou une halte de nuit est un `hotel` ; les styles `hotel-*` de `pvi.css:106-108` ne portent que la bordure |
| GLS-13 | `target` | l'affectation d'un point ou d'un bon plan | `state.js:29,33` | Vaut `'transit_dep_first'`, un `id` de secteur ou un `id` de transit : **trois natures dans un seul champ** sans discriminant |
| GLS-14 | `parentId` | le point auquel le point est rattaché | `state.js` (patch au chargement `state.js:153`) | Une valeur absente est corrigée en chaîne vide au chargement ; une valeur inconnue rend le point invisible |
| GLS-15 | `pivotDate` | la date de départ (J1), affichée « **J0 :** » | `state.js:17` ; `pvi.html:85-89` ; `help.html:42,235` | Le mot « pivot » n'apparaît que dans le code et le guide, jamais dans le libellé du champ |
| GLS-16 | `saveToLocalStorage` / `loadFromLocalStorage` | IndexedDB | `state.js:57,102` | Trois noms et plusieurs journaux conservent l'appellation de l'ancien backend |
| GLS-17 | `isCacheStale` | un indicateur jamais consulté | `state.js:42,151` ; écrit après coup `state.js:1004`, `modals.js:1568`, `ui.js:22`, `ui.js:205` | Initialisé 2 fois, écrit 4 fois, **lu 0 fois** : aucun écran, aucun bouton n'en dépend |
| GLS-18 | `routeCache` | cache en mémoire vidé à chaque ouverture | `state.js:43` ; créé/vidé `state.js:991-1007` ; wrapper `clearRouteCache` jamais appelé `ui.js:35-37` | Le mot « cache » laisse attendre une persistance entre séances qui n'existe pas, et le second nom d'effacement est inutile |
| GLS-19 | `recalculateOsrmBtn` | bouton « Calculer OSRM » | `pvi.html:118-122` | Quatre appellations pour une seule action : identifiant `recalculateOsrmBtn`, infobulle « Recalculer les durées OSRM », libellé « Calculer OSRM », libellé de travail « Calcul... » (`ui.js:16`), et retour à « Calculer OSRM » en fin de course (`ui.js:28`) |
| GLS-20 | `traveler` | mode consultation | `ui.js:250` | N'implique aucune géolocalisation : le terme est plus large que le comportement |

## 4. Exigences fonctionnelles

### 4.1 Amorçage, thème, modes et navigation globale

| ID | Comportement réalisé | Preuve | Vérification | Statut | Conf. |
|---|---|---|---|---|---|
| FON-001 | À l'ouverture, l'état complet est lu depuis IndexedDB **avant** tout rendu ; en l'absence de donnée enregistrée, le voyage de démonstration codé en dur sert de contenu initial | `ui.js:119-121` ; `state.js:14-44` ; `state.js:163` | Vider le stockage du site, recharger : le voyage « Mon Voyage GeoVoyage » avec son hôtel à Manosque apparaît | effectif | ✅ |
| FON-002 | Le nom du voyage et la date de départ sont **ressaisis dans les champs** après chargement, et non l'inverse | `ui.js:123-134` | Saisir un nom, recharger : le champ reprend la valeur enregistrée | effectif | ✅ |
| FON-003 | Le nom du voyage est modifiable en continu ; une saisie vide produit `'Mon Voyage'` (et non la valeur par défaut `'Mon Voyage GeoVoyage'`) | `ui.js:126-129` ; `state.js:16` | Effacer le champ : l'état prend « Mon Voyage », le champ reste vide | effectif | ✅ |
| FON-004 | Le changement de date de départ **vide le cache de calcul**, rend l'affichage et enregistre | `ui.js:135-140` | Modifier J0 après un calcul OSRM : les durées reviennent à l'estimation à vol d'oiseau | effectif | ✅ |
| FON-005 | La carte est créée **une seule fois** à l'amorçage, centrée sur le premier hébergement, sinon sur le premier point de repère de secteur, sinon sur Ollainville (48.591 ; 2.217) en zoom 7 | `ui.js:143-152` | Vider les secteurs et les hébergements puis recharger : la carte s'ouvre sur l'Île-de-France | effectif | ✅ |
| FON-006 | Le fond de carte est la couche standard OpenStreetMap, attribution « © OpenStreetMap », **sans variante sombre** : c'est un filtre CSS appliqué aux tuiles qui tient lieu de thème sombre | `ui.js:150-152` ; `pvi.css:164` | Basculer en sombre : les tuiles restent les mêmes, éclaircies par une règle CSS | effectif | ✅ |
| FON-007 | Après amorçage, l'application applique le mode, l'onglet et l'état de focus mémorisés, puis rend tout l'affichage | `ui.js:196-202` | Recharger en mode Voyageur onglet Bons plans : la page revient en Voyageur, frise seule visible | effectif | ✅ |
| FON-008 | Le **recalcul routier se relance automatiquement à chaque ouverture de page**, en parallèle du rendu, sans attendre une action de l'utilisateur | `ui.js:204-210` | Ouvrir la page hors connexion, onglet Réseau : requêtes `router.project-osrm.org` émises puis échouées | effectif | 🟡 |
| FON-009 | Un ajustement différé de 300 ms force la taille de la carte, autorise un unique recadrage automatique puis déclenche le rendu des marqueurs | `ui.js:212-218` | Recharger un voyage à trois secteurs très espacés : la carte se recentre sur l'ensemble au premier affichage | effectif | ✅ |
| FON-010 | Un enregistrement automatique a lieu **toutes les 5 secondes**, complété par un enregistrement avant fermeture de l'onglet | `ui.js:220-239` | Modifier un champ, attendre 5 s, consulter `mainState` dans IndexedDB | effectif | 🟡 |
| FON-011 | Le thème est lu avant les feuilles de style : toute valeur autre que `'light'` dans `pvi-theme` conserve le thème sombre ; le thème par défaut est donc **sombre** | `pvi.html:29-36` | Vider le stockage puis recharger : la page s'affiche en sombre | effectif | ✅ |
| FON-012 | Le thème se **mémorise hors de l'état de voyage**, dans le stockage local du navigateur, sous la clé `pvi-theme` | `ui.js:76-84` | Changer de voyage (import) : le thème reste celui choisi | effectif | ✅ |
| FON-013 | Le bouton de thème échange l'icône : lune indigo en sombre, soleil ambre en clair ; il interroge la présence de la classe `dark` et ne conserve pas d'état propre | `ui.js:68-74` | Basculer le thème et lire l'attribut `class` de `themeToggleIcon` | effectif | ✅ |
| FON-014 | La fonction de bascule existe **deux fois** : une définition en ligne dans la page, écrasée par celle de `ui.js` chargée après ; le nom de la fonction de rafraîchissement des tuiles est seulement testé (`typeof`), la fonction elle-même n'existe nulle part | `pvi.html:695-720` ; `ui.js:68-84` ; `pvi.html:714` | Inspecteur → taper `updateMapTileLayer` : la fonction est indéfinie | partiel | ✅ |
| FON-015 | Le passage en mode Voyageur masque la vue Concepteur et **tous** les éléments porteurs de la classe `designer-only`, puis rend la synthèse du jour ; le retour en Concepteur les rend tous visibles | `ui.js:242-267` | Compter les éléments masqués par le sélecteur `.designer-only` avant/après bascule | effectif | ✅ |
| FON-016 | Le choix du mode est **mémorisé dans l'état de voyage** : un utilisateur en mode Voyageur qui ferme la page la rouvre en mode Voyageur | `ui.js:266` ; `state.js:15` | Basculer en Voyageur, recharger | effectif | ✅ |
| FON-017 | Le focus carte masque la colonne de gauche, étend la colonne de droite sur 12 colonnes et 85 % de la hauteur d'écran ; il est réversible et change l'icône | `ui.js:269-286` | Activer le focus et lire la classe de la colonne de droite | effectif | ✅ |
| FON-018 | Trois onglets de travail — **Structure**, **Planning du Jour**, **Bons plans & Spots** — s'affichent par masquage/affichage, avec ré-attribution complète de la classe du bouton, et l'onglet actif est mémorisé | `pvi.html:197-201` ; `ui.js:87-115` | Changer d'onglet, recharger : l'onglet choisi est rouvert | effectif | ✅ |
| FON-019 | Le changement d'onglet termine par un rappel conditionnel du rendu cartographique à 150 ms, sans attendre que la disposition soit stabilisée | `ui.js:113` | Redimensionner la fenêtre juste après un changement d'onglet et observer un recentrage tardif | partiel | 🟡 |
| FON-020 | Le jour sélectionné est unique pour toute l'application ; sortir de la plage retenue ramène à 0, et **aucune touche clavier** ne permet de changer d'onglet, de jour ou de thème | `ui.js:295-303,365` | Sur la frise, appuyer sur ← ou Tab : rien ne se passe | partiel | ✅ |

### 4.2 Onglet Structure : bilan, chronologie, détail par secteur

| ID | Comportement réalisé | Preuve | Vérification | Statut | Conf. |
|---|---|---|---|---|---|
| FON-021 | L'onglet Structure s'ouvre sur un **Bilan global** à quatre carreaux — jours, kilomètres totaux arrondis à l'unité, secteurs, hébergements — surmontant la date de départ écrite en toutes lettres au format français | `ui.js:653-682` | Onglet Structure : lire les quatre carreaux et la date sous le bilan | effectif | ✅ |
| FON-022 | La distance totale du bilan **additionne la distance de chaque jour** du séjour, jour de départ compris, sans double comptage pour une journée en boucle | `state.js:931-936` | Comparer le total affiché à la somme des distances journalières | effectif | 🟡 |
| FON-023 | Sous le bilan, une **chronologie par secteur** déroule un bloc par secteur dans l'ordre de la liste, titré pastille de couleur + nom + plage `J+x → J+y` + nombre de nuits, pluriel géré | `ui.js:699-717` | Créer trois secteurs et vérifier l'ordre des blocs | effectif | ✅ |
| FON-024 | Chaque jour du secteur est déroulé en carte bordée de 4 px de la couleur du secteur ; un clic sur l'en-tête **bascule sur l'onglet Planning du Jour** et sélectionne ce jour, sauf si le clic touche un bouton de la ligne | `ui.js:722,750-755` | Cliquer l'en-tête de la carte « J+2 » d'un secteur | effectif | ✅ |
| FON-025 | L'en-tête de carte de jour affiche `J+n`, la date courte, les heures de lever/coucher si connues, et la distance du jour préfixée 🚗 et en gras vert quand elle provient du calcul routier, en gris sinon | `ui.js:756-767` | Comparer une journée calculée et une journée non calculée | effectif | ✅ |
| FON-026 | Le corps de la carte déroule dans l'ordre : **transit** du jour (icône de mode, nom, distance et durée, badge 🛌 et mention « N nuits » au-delà d'une), **hébergement** (nom, nuits, actions), **spots du jour**, **bons plans du jour** | `ui.js:774-904` | Préparer une journée comportant les quatre blocs et vérifier l'ordre | effectif | ✅ |
| FON-027 | Les points et bons plans rattachés au transit du jour sont listés **dans le bloc transit**, avec un bouton d'édition direct ; un clic sur leur libellé ouvre le Planning du jour et centre la carte | `ui.js:809-830` | Attacher un point-étape à un transit puis cliquer son libellé depuis Structure | effectif | ✅ |
| FON-028 | Le premier spot de la liste du jour est marqué 📍, les suivants ↳ ; chaque ligne offre centrer, éditer et **détacher du jour** ; même présentation pour les bons plans avec 💡 | `ui.js:866-879,888-901` | Vérifier les deux premiers points d'une journée à trois étapes | effectif | ✅ |
| FON-029 | Une journée sans transit, sans hébergement, sans point et sans bon plan affiche « ☕ Jour tranquille » | `ui.js:906-912` | Créer un jour vide dans une plage de secteur | effectif | ✅ |
| FON-030 | La détection des jours hors secteur et le bloc « 🏠 Retour » sont **inatteignables** : la durée totale vaut toujours au plus le dernier jour de secteur, la condition d'existence du bloc ne se réalise donc jamais | `ui.js:922` comparé à `state.js:719-726` | Créer un séjour terminé la veille du dernier jour : aucun bloc Retour | mort | 🟡 |
| FON-031 | Ce bloc Retour contient de surcroît une **erreur de portée** : il lit une variable de date déclarée uniquement dans la boucle des secteurs, ce qui le ferait échouer s'il devenait atteignable | `ui.js:962` (lit `dateStr`) contre `ui.js:723` (seule déclaration, portée différente) | Relire les deux portées | mort | ✅ |
| FON-032 | Le panneau **« Détail par Zone »** affiche un cartouche par secteur : pastille, nom, plage `J+x -> J+y`, sélecteur de couleur natif, quatre boutons éditer / supprimer / monter / descendre | `ui.js:1104-1157` | Comparer les cartouches au contenu de la liste des secteurs | effectif | ✅ |
| FON-033 | Le sélecteur de couleur force sa valeur à `#6366f1` quand la couleur enregistrée n'est pas un hexadécimal à six chiffres : une couleur importée en `rgb()` ou en nom CSS s'affiche en indigo dans ce contrôle tout en restant telle quelle ailleurs | `ui.js:1152` | Importer un voyage dont un secteur est coloré en `red` | partiel | ✅ |
| FON-034 | Le changement de couleur depuis le cartouche écrit la valeur, vide le cache de calcul, réaffiche et enregistre, **sans ouvrir la modale d'édition** du secteur | `ui.js:1152` ; `modals.js:404-413` | Modifier la couleur dans le cartouche et relire la pastille de la frise | effectif | ✅ |
| FON-035 | Monter/descendre un secteur échange sa position avec le voisin ; **toutes les dates du séjour se décalent** et les cibles devenues invalides sont effacées, ce qui **détache silencieusement** les points et bons plans qui y étaient rattachés | `ui.js:383-393` ; `state.js:938-942` | Rattacher un point à un transit inter-secteurs, permuter les deux secteurs, rouvrir la fiche du point | effectif | ✅ |
| FON-036 | Le cartouche rend compte du sort des nuits : hébergements du secteur listés avec leurs nuits, ou mention « nuit(s) couverte(s) par transport de nuit (Nn) », ou avertissement ambre « Aucun hébergement » | `ui.js:1162-1171` | Créer un secteur sans hébergement, puis un secteur dont la nuit est couverte par un ferry de nuit | effectif | ✅ |
| FON-037 | Les lignes de transit du cartouche (`<- entrant`, `-> sortant`) sont cherchées **d'après la position du secteur dans la liste** et des identifiants de convention entre voisins de liste, non d'après la géographie | `ui.js:1127-1139,1173-1179` ; `state.js:673,690` | Permuter deux secteurs intermédiaires et relire les flèches du cartouche | effectif | ✅ |
| FON-038 | Un secteur sans hébergement **n'est pas exclu** du calcul de dates : il reçoit une journée unique (arrivée égale au départ, zéro nuit) ; la chronologie peut donc l'écraser sur un seul jour | `state.js:658-660,697-700` | Créer un secteur sans hébergement entre deux secteurs normaux et observer la frise | effectif | ✅ |
| FON-039 | Un bouton **« Palette »** en tête du panneau demande une confirmation explicite (« Les couleurs personnalisées seront remplacées ») avant de réattribuer une couleur par secteur, en s'appuyant sur les points d'ancrage géographiques pour distinguer au maximum les teintes de secteurs proches, et consigne la séparation minimale obtenue dans la console | `ui.js:1111-1113` ; `modals.js:415-464` ; `state.js:439-500` | Personnaliser une couleur, lancer la Palette et refuser la confirmation : la couleur est conservée | effectif | ✅ |
| FON-040 | Quand aucun secteur n'existe, le panneau de détail affiche « Aucune zone définie. » en italique et l'onglet se limite au bilan | `ui.js:1187-1189` | Supprimer tous les secteurs puis ouvrir Structure | effectif | ✅ |

### 4.3 Onglet Planning du Jour

| ID | Comportement réalisé | Preuve | Vérification | Statut | Conf. |
|---|---|---|---|---|---|
| FON-041 | L'en-tête de l'onglet affiche `Jour J+n` et la date du jour sélectionné ; deux boutons jour précédent / suivant déplacent la sélection **en refusant toute sortie de la plage** du séjour | `ui.js:1216-1219` ; `pvi.html:232,237` ; `ui.js:1489-1497` | Cliquer « précédent » sur J+0 : rien ne change | effectif | ✅ |
| FON-042 | Un bandeau de contexte occupe le haut de l'onglet et prend **trois états exclusifs** : transit du jour (nom, mode, distance et durée, bouton « ⚙️ Configurer », récapitulatif des extrémités, notes du trajet), secteur actif (nom du secteur + puce cliquable vers l'hébergement ou, à défaut, le point d'ancrage), ou « Aucun secteur défini pour cette journée. » | `ui.js:1229-1255` ; `ui.js:395-406` | Parcourir J+0 au dernier jour et noter les trois états rencontrés | effectif | ✅ |
| FON-043 | La priorité d'affichage du bandeau est **transit avant secteur** : un jour à la fois dans un secteur et porteur d'un transit n'affiche que le transit | `ui.js:1231,1247` | Créer un transit positionné sur un jour de secteur | effectif | ✅ |
| FON-044 | Deux listes déroulantes « -- Choisir un spot -- » et « -- Choisir un bon plan -- » permettent d'affecter au jour courant un élément existant ; un point de second rang y est présenté « ↳ nom (Sous-spot de parent) » | `ui.js:1257-1271` | Ajouter un sous-spot et relire l'option correspondante | effectif | ✅ |
| FON-045 | L'affectation depuis ces listes **ajoute en fin de liste et ignore les doublons** ; un même point peut donc figurer sur plusieurs jours, et l'ordre d'ajout tient lieu d'ordre de tournée | `ui.js:1499-1523` | Ajouter deux fois le même point le même jour : une seule ligne | effectif | ✅ |
| FON-046 | La tournée du jour est listée dans l'ordre : hébergement du jour, point de départ si aucun hébergement, points-étapes du transit (pastille ambrée « T »), points du jour numérotés, bons plans rattachés au transit (« [Transit] titre »), bons plans du jour, point d'arrivée si aucun hébergement | `ui.js:1293-1476` | Préparer une journée de transit avec hébergement, étapes et points | effectif | ✅ |
| FON-047 | Chaque ligne de point affiche la distance partielle depuis l'élément précédent, préfixée 🚗 et assortie d'une durée entre parenthèses dès que le calcul routier existe pour le jour, la distance à vol d'oiseau sinon ; les lignes de bons plans n'affichent **aucune** distance | `ui.js:1379-1386,1411` | Comparer une journée avant et après calcul OSRM | effectif | ✅ |
| FON-048 | Monter / descendre réordonne les points du jour **et** les points-étapes du transit dans un ordre propre à chaque trajet ; le détachement retire l'élément du jour sans le supprimer de l'inventaire | `ui.js:1404-1406,1358-1360` ; `ui.js:1525-1569` ; `state.js:825-829` | Inverser deux points et vérifier le report sur les distances partielles | effectif | ✅ |
| FON-049 | Chaque ligne offre un accès carte (centrage zoom 15) et deux liens externes : recherche Google Maps sur les coordonnées, et lien `geo:` ; la ligne d'hébergement et la ligne de transit n'offrent **pas** de lien `geo:`, les points et bons plans si | `ui.js:1304-1306,1321-1322,1401-1403` ; `state.js:396-397` | Comparer les icônes d'une ligne d'hébergement et d'une ligne de point | partiel | ✅ |
| FON-050 | Une journée jugée vide affiche « Aucun spot ou bon plan programmé pour cette journée. » ; la condition examine six critères mais **omet le point d'arrivée**, alors qu'une ligne d'arrivée est produite dans le cas contraire | `ui.js:1290-1291` | Créer un jour porteur d'un seul transit d'arrivée | partiel | 🟡 |
| FON-051 | Le total du jour est écrit sous la liste : distance et durée effectives si le calcul routier existe, sinon distance à vol d'oiseau sans durée | `ui.js:1479-1486` | Comparer au total de la frise et à celui de l'onglet Structure | effectif | ✅ |
| FON-052 | Un jour de **transport de nuit ne reçoit pas d'hébergement actif**, même si le secteur prévoit des nuits d'hôtel à cette date : la journée s'affiche sans ligne d'hébergement et la tournée part du point d'ancrage | `state.js:855,858-861` | Créer une nuit de ferry à l'intérieur d'un secteur de trois nuits | effectif | ✅ |
| FON-053 | Quand le jour n'a ni hébergement ni secteur, la tournée prend le **point d'arrivée final du voyage** comme origine et comme destination, y compris pour un jour médian ; le point de départ initial n'intervient que pour J+0 | `state.js:881-902` | Créer un jour isolé et observer l'origine du tracé sur la carte | partiel | 🟡 |
| FON-054 | Un jour de transit dont le secteur d'origine n'a ni hébergement ni extrémités renseignées produit une **distance de transit nulle** : le calcul renvoie `null` pour l'ancrage et aucun tronçon n'est ajouté, sans message d'avertissement à l'écran | `state.js:243-285` ; `state.js:816-822,838-844` | Créer un secteur sans hébergement et sans extrémité de transit, consulter le bandeau | partiel | 🟡 |

### 4.4 Onglet Bons plans & Spots (inventaire et rattachement)

| ID | Comportement réalisé | Preuve | Vérification | Statut | Conf. |
|---|---|---|---|---|---|
| FON-055 | L'onglet présente deux listes distinctes — tous les points, puis tous les bons plans — précédées de trois compteurs : total cumulé des deux natures, nombre de points, nombre de bons plans | `ui.js:1571-1583` ; `pvi.html:246-300` | Créer deux points et un bon plan : lire les trois compteurs | effectif | ✅ |
| FON-056 | Chaque fiche de point affiche : nom (avec la mention « ↳ Sous-spot de : parent »), description, lien externe, image jointe et liste des sous-points ; un point de second rang est **restitué en décalage de 4 px avec un liseré indigo** | `ui.js:1611-1612,1629,1636,1641-1644` | Créer un point parent et deux enfants | effectif | ✅ |
| FON-057 | Une puce d'état de rattachement est affichée par fiche, **par priorité décroissante** : rattachement à un transit, sinon jours d'affectation (puce cliquable qui saute au premier jour concerné et bascule sur l'onglet Planning), sinon puce grise « Libre » | `ui.js:1588-1600,1671-1675` ; `ui.js:295-303` | Cliquer la puce « Jours : J+2, J+5 » d'un point | effectif | ✅ |
| FON-058 | Quand l'élément est libre, une seconde puce « 📍 Proche : secteur (x,y km) » est ajoutée, calculée **à vol d'oiseau** vers l'ancrage du secteur le plus voisin ; cette puce n'apparaît que dans ce cas | `ui.js:1602-1609,1676-1681` ; `state.js:287-310` | Créer un point libre à quelques kilomètres d'un secteur | effectif | ✅ |
| FON-059 | Chaque fiche porte un sélecteur universel de rattachement construit en trois temps : « -- Rattacher... -- », la liste de tous les transits, puis la liste de tous les jours du séjour, libellés « Jour J+n (date) – contexte du jour » | `ui.js:1614-1625,1683-1694` ; `state.js:776-799` | Comparer le libellé d'un jour de transit à celui de la frise | effectif | ✅ |
| FON-060 | Le rattachement universel est **exclusif** : il efface d'abord l'affectation précédente (transit et tous les jours), puis applique la cible choisie ; la valeur « -- Rattacher... -- » détache donc l'élément de tout | `modals.js:207-234` | Rattacher un point à deux jours via l'onglet Planning, puis à un transit depuis l'inventaire | effectif | ✅ |
| FON-061 | La fiche d'un bon plan affiche titre, catégorie entre parenthèses, description, lien externe et quatre boutons (centrer, Google Maps, éditer, supprimer) : **ni image ni création d'enfant** pour cette nature | `ui.js:1696-1720` | Comparer les boutons d'une fiche point et d'une fiche bon plan | effectif | ✅ |
| FON-062 | La fiche d'un point offre cinq boutons : centrer, Google Maps, éditer, « + Sous-spot » (ouvre la fiche point pré-remplie en enfant du point), supprimer | `ui.js:1647-1651` ; `modals.js:104-111` | Cliquer « + Sous-spot » et lire le champ parent de la modale | effectif | ✅ |
| FON-063 | La suppression d'un point ou d'un bon plan demande une **confirmation système explicite**, retire l'élément de l'inventaire et de tous les jours, et remet à `null` le champ parent des enfants orphelins | `modals.js:184-205` ; `modals.js:649-665` | Supprimer un parent et relire la fiche de son enfant | effectif | ✅ |
| FON-064 | L'enregistrement d'une fiche point, **même pour un simple changement de nom, réécrit entièrement l'affectation** : l'élément est détaché de tout puis rattaché selon les deux champs de la modale ; une modification portée depuis le Planning du Jour se trouve ainsi annulée si l'autre sélecteur est resté vide | `modals.js:158-173` | Affecter un point à J+3 depuis le Planning, l'éditer et enregistrer sans rien changer | partiel | ✅ |
| FON-065 | Le retrait d'une photo dans la modale masque l'aperçu : l'enregistrement suivant, qui ne relit l'image que depuis un aperçu visible, **écrit donc l'image à `null`** ; l'image n'est pas supprimée avant l'enregistrement, ce qui permet d'y renoncer | `modals.js:255-260` ; `modals.js:125-130` | Retirer la photo d'un point, rouvrir la fiche avant enregistrement | effectif | ✅ |
| FON-066 | En l'absence d'inventaire, les deux listes affichent respectivement « Aucun spot créé » et « Aucun bon plan créé » en italique | `ui.js:1585,1661` | Vider l'inventaire puis ouvrir l'onglet | effectif | ✅ |
| FON-067 | Un contrôle de cohérence passe en revue chaque secteur et chaque journée : secteur sans hébergement ni nuit de transport (anomalie rouge), point du jour sorti du rayon de confort du premier hébergement du secteur (avertissement ambre), journée sans point et sans transport de nuit (information bleue) | `ui.js:1725-1771` ; `ui.js:378` | Créer un point à 80 km d'un hébergement au rayon de 30 km | effectif | ✅ |
| FON-068 | Le contrôle alimente une pastille rouge compteur sur le bouton « Cohérence » et le contenu d'une modale dédiée ; le message de repli « ✅ Aucune anomalie détectée ! » s'affiche quand la liste est vide, et l'appel n'ouvre **pas** la modale | `ui.js:117,1773-1794` ; `pvi.html:108-110,637-642` | Ouvrir la modale après modification du trajet, puis la refermer | partiel | ✅ |

### 4.5 Carte

| ID | Comportement réalisé | Preuve | Vérification | Statut | Conf. |
|---|---|---|---|---|---|
| FON-069 | Cinq familles de marqueurs sont dessinées à chaque rafraîchissement, **après suppression complète des couches précédentes** : départ (drapeau, vert), arrivée (maison-drapeau, bleu), hébergements, points, bons plans | `map.js:6-11,12-58` | Ajouter un point et vérifier qu'aucun doublon de marqueur n'apparaît | effectif | ✅ |
| FON-070 | Le marqueur d'hébergement prend **la couleur de son secteur**, bleue `#3b82f6` à défaut ; le marqueur de point est vert, **indigo s'il est sous-point, ambre s'il est rattaché à un transit** ; le bon plan est ambre, plus petit (26 px contre 28 px) | `map.js:29-32,43-46,52-54` | Rattacher un point à un transit et observer son changement de teinte | effectif | ✅ |
| FON-071 | Tout hébergement doté d'un rayon de confort dessine un **cercle de ce rayon en kilomètres**, de la couleur du secteur, rempli à 10 %, trait de 1 px ; le rayon non saisi reste 50 km | `map.js:37-40` ; `modals.js:317` | Régler un rayon à 30 km et comparer à la valeur par défaut | effectif | ✅ |
| FON-072 | Chaque pop-up de marqueur donne le nom, la nature, la description et un bouton **« Localiser dans la liste »** : il bascule vers l'onglet ad hoc (Planning si l'élément est affecté à un jour, Inventaire sinon, Structure pour un hébergement ou une extrémité), fait défiler jusqu'à la fiche et l'entoure d'un anneau indigo **2 secondes** | `map.js:16,24,34,48,56` ; `ui.js:2071-2122` | Ouvrir le pop-up d'un point affecté puis d'un point libre | effectif | ✅ |
| FON-073 | La recherche d'hébergement pour la pastille « Localiser » est **sans priorité** : la dernière journée trouvée dans la boucle l'emporte sur la première | `ui.js:2077-2081,2090-2094` | Affecter un point à J+1 et J+4, puis cliquer « Localiser dans la liste » | partiel | ✅ |
| FON-074 | Une **polyligne unique** relie toutes les journées dans l'ordre chronologique, pointillés indigo de 4 px à 80 % d'opacité ; la jointure ne duplique pas un sommet commun ; un seul sommet ne produit pas de tracé | `map.js:60-81` | Enchaîner deux journées dont la seconde part du dernier point de la première | effectif | ✅ |
| FON-075 | Le premier rendu **ajuste le cadre** à l'ensemble des points du voyage (marge 50 px, zoom maximal 13) puis s'en désactive ; tout recallage ultérieur passe par un changement d'état explicite, jamais par un simple rafraîchissement | `map.js:83-95` ; `state.js:50,211,223` ; `ui.js:215` | Déplacer la carte, changer d'onglet, revenir : le cadre suit l'utilisateur | effectif | ✅ |
| FON-076 | Une barre de recherche de lieu surplombe la colonne de gauche et interroge l'annuaire OpenStreetMap Nominatim ; les **cinq premiers résultats** sont listés, chacun centré zoom 13 dans un pop-up offrant trois boutons « + Spot », « + Hôtel », « + Bon Plan » | `pvi.html:186-193` ; `map.js:247-317` | Rechercher une ville et cliquer le premier résultat | effectif | 🟡 |
| FON-077 | L'ajout rapide depuis un résultat de recherche **rompt le lien avec le transit** : il ouvre la fiche correspondante, y recopie nom court et libellé complet, et remplace la position du secteur en cours d'édition | `map.js:319-345` | Ouvrir la fiche d'un hébergement existant puis lancer un « + Hôtel » depuis la recherche | partiel | 🟡 |
| FON-078 | Une fiche ouverte peut être positionnée « sur la carte » : la modale se ferme, une bannière ambre « Cliquez sur la carte pour définir la position géographique » s'affiche, le prochain clic écrit les coordonnées **à six décimales** et rouvre la fiche préremplie | `map.js:98-108,139-151` ; `pvi.html:152-155` | Positionner un point au clic et vérifier les six décimales | effectif | ✅ |
| FON-079 | Le clic de positionnement sur une extrémité de voyage écrit **directement** dans l'état, sans repasser par la fiche, et déclenche le nettoyage des références devenues fausses et le recalcul complet | `map.js:119-138` | Redéfinir le point de départ au clic puis relire le transit d'entrée | effectif | ✅ |
| FON-080 | La bannière de prise de position reste affichée tant que le clic n'a pas eu lieu ; le bouton « Annuler » est le seul moyen d'en sortir, et **aucune touche Échap** n'est écoutée pour l'interrompre ni pour fermer une modale | `map.js:110-113` ; `pvi.html:154` | Lancer un positionnement puis appuyer sur Échap | partiel | ✅ |
| FON-081 | Le mode focus carte masque la colonne de gauche, étend la carte et force un recalcul de dimension ; l'état est **remis à faux à l'amorçage** puis rejoué, ce qui provoque une double bascule visible au chargement lorsque le focus avait été laissé actif | `ui.js:196-210` ; `state.js:41` | Passer en focus, recharger la page et observer le transitif d'affichage | partiel | 🟡 |

### 4.6 Mode Voyageur

| ID | Comportement réalisé | Preuve | Vérification | Statut | Conf. |
|---|---|---|---|---|---|
| FON-082 | Le mode Voyageur présente une colonne unique de 672 px centrée, sans aucun bouton d'édition : en-tête de jour, bandeau de contexte, liste « Itinéraire du jour » et distance du jour | `pvi.html:161-181` ; `ui.js:242-267` | Basculer en mode Voyageur et tenter de trouver un champ de saisie | effectif | ✅ |
| FON-083 | L'en-tête affiche la date longue en majuscule, la date courte avec son rang ` JJ/MM/AAAA (J+n)`, et deux flèches jour précédent / suivant **bornées à la plage du séjour** | `ui.js:408-416,631-638` ; `pvi.html:163-169` | Aller au premier et au dernier jour, insister sur la flèche | effectif | ✅ |
| FON-084 | Une ligne d'heures de **lever et coucher de soleil** est calculée pour le jour : elle utilise l'origine de la journée pour le lever et la destination pour le coucher, affichée « 🌅 heure / 🌇 heure (+différence de fuseau) » | `ui.js:427-435` ; `state.js:540-620` | Consulter un jour d'été puis un jour d'hiver : les heures bougent | effectif | ✅ |
| FON-085 | Le calcul solaire est **approché et indépendant du fuseau réel** : position du lieu déduite de la seule longitude, heure d'été supposée par mois, fuseau du navigateur retranché ; ni l'année bissextile ni la réfraction locale ne sont prises en compte, l'écart peut atteindre une demi-heure | `state.js:549-590` ; `state.js` (`getGeographicTimezoneOffset`) | Comparer les heures affichées à celles d'un service astronomique pour un lieu éloigné de son méridien de référence | partiel | 🟡 |
| FON-086 | Au-delà des cercles polaires, les heures laissent place à `---` avec la mention interne « Nuit polaire » ou « Jour polaire » ; si l'origine du jour est inconnue, la ligne entière reste vide | `state.js:568-569` ; `ui.js:427-435` | Créer un secteur au nord du cercle polaire en juin | partiel | ✅ |
| FON-087 | Le bandeau de contexte du mode Voyageur distingue le **transport de nuit** (encadré ambre, icône du mode, nombre de nuits à bord, origine et destination, bloc « Réservation & Infos » en police fixe), le **secteur actif** (encadré indigo, hébergement ou point de repère du secteur, trois boutons Centrer / Maps / GPS), et l'**absence de secteur** (« Aucun secteur spécifique aujourd'hui. ») | `ui.js:438-499` | Parcourir un voyage complet en mode Voyageur | effectif | ✅ |
| FON-088 | La liste du jour reprend transit, hébergement, points numérotés, bons plans, avec pour chaque ligne trois actions : centrer, Google Maps, lien `geo:` ; la photo d'un point s'affiche **en pleine largeur de carte** | `ui.js:511-613` | Consulter un jour comportant un point avec photo | effectif | ✅ |
| FON-089 | Une journée sans point, sans bon plan, sans hébergement et sans transit affiche « Aucune étape enregistrée pour cette journée. » ; contrairement à l'onglet Concepteur, **le point d'arrivée est ici pris en compte** par la présence du transit | `ui.js:505-509` | Comparer le même jour dans les deux modes | effectif | ✅ |
| FON-090 | Les distances partielles et totales du mode Voyageur sont **muettes pour tout mode non routier** : avion, train, bateau, ferry et « vol » sont reconnus par simple recherche de sous-chaîne, de même qu'un transport de nuit ; aucune distance routière n'est alors affichée, ni pour le transit, ni pour la journée | `ui.js:55-66,555,619` ; `ui.js:1233` | Saisir un mode « Avion + voiture » et observer le traitement | partiel | ✅ |
| FON-091 | Le mode Voyageur ignore totalement les **cases de la journée** telles que les présente l'onglet Planning, et n'offre ni sélection de jour par la frise cliquable vers l'onglet, ni regroupement de secteurs ; la frise reste visible mais son entête bascule sur le rendu Voyageur | `ui.js:250-267,295-303` ; `ui.js:305-405` | Cliquer une pastille de la frise en mode Voyageur | partiel | ✅ |

### 4.7 Modales et opérations de saisie

| ID | Comportement réalisé | Preuve | Vérification | Statut | Conf. |
|---|---|---|---|---|---|
| FON-092 | Dix modales sont définies dans le document : secteur, point de départ / arrivée, transit, spot, hébergement, bon plan, grappe, contrôle de cohérence, roadbook et aide ; l'ouverture et la fermeture consistent à ajouter ou retirer la classe `hidden`, la zone de fond est plein écran et défilable | `pvi.html:300,323,359,422,493,555,616,637,647,667` ; `modals.js:10-27` | Ouvrir chaque modale, vérifier le scroll et la fermeture | effectif | ✅ |
| FON-093 | Aucune modale ne se referme avec la touche Échap, aucune ne se ferme en cliquant hors du panneau, et **aucun message de confirmation n'apparaît** quand on ferme une modale contenant des saisies non enregistrées : les modifications sont perdues sans alerte | absence de gestion clavier dans tous les fichiers JS ; `modals.js:18-27` | Saisir un nom puis fermer sans enregistrer, rouvrir | effectif | ✅ |
| FON-094 | Le champ nom (ou titre) et les deux champs de coordonnées de chaque formulaire sont marqués obligatoires avec le pas décimal libre : le navigateur refuse l'enregistrement si un champ est vide ou si la coordonnée n'est pas un nombre, et affiche son message natif ; en contrepartie **aucune borne de validité** n'est appliquée (un 999 en latitude passe) | `pvi.html:306,329,342-346,365,428,458-462,499,526-530,561,591-595` | Saisir une latitude 999 et enregistrer | partiel | ✅ |
| FON-095 | Un enregistrement déclenche toujours la même séquence : fermeture de la modale, vidange du cache de routes, réaffichage complet, journalisation console, puis écriture différée en base locale ; les coordonnées sont mémorisées avec **toutes les décimales reçues** | `modals.js:573-580` (hébergement), `modals.js:280-289` (secteur), `modals.js:228-233` (rattachement spot) | Enregistrer une fiche et consulter l'objet en base | effectif | ✅ |
| FON-096 | La suppression d'un secteur demande confirmation en nommant explicitement la cascade (« les hébergements liés seront supprimés ») puis retire secteurs, hébergements et cache de routes ; **les points et bons plans rattachés à ce secteur ne sont pas supprimés** et se retrouvent rattachés à un secteur disparu | `modals.js:292-303` | Supprimer un secteur contenant des points, consulter la liste des points | effectif | ✅ |
| FON-097 | La suppression d'un hébergement est confirmée mais **ne réassigne aucune nuit et ne supprime aucune affectation de jour** ; la suppression d'un transit retire en cascade les points liés et les deux listes de la journée concernée | `modals.js:360-371` ; `modals.js:236-264` | Supprimer l'hébergement d'un secteur de trois nuits | effectif | ✅ |
| FON-098 | Le champ nombre de nuits de la modale Hébergement est borné à un minimum de un par les boutons `-` / `+`, **sans maximum** ; l'enregistrement réécrit la valeur avec le même minimum | `pvi.html:519` ; `modals.js:373-380` ; `modals.js:559` | Cliquer vingt fois sur `+` et enregistrer | effectif | ✅ |
| FON-099 | Les listes déroulantes de recherche (rattachement, parent d'un point, étape de transit) sont **reconstruites à chaque enregistrement**, ce qui efface le texte partiel déjà saisi dans le champ de filtre, et l'option sélectionnée est replacée après coup | `modals.js:46-64,101-127,536-543` | Filtrer une liste, enregistrer une autre entité, regarder le filtre | partiel | ✅ |
| FON-100 | Seuls les **points** acceptent une photo. Le fichier est relu en local, **réduit à 800 px de plus grand côté puis recomprimé en JPEG à 0,7** avant d'être stocké en base64 dans l'enregistrement ; l'orientation EXIF et les coordonnées GPS de la photo sont lues pour préremplir les champs. Aucun contrôle du type ni du poids du fichier source, et le champ fichier est vidé pour permettre de re-sélectionner le même fichier | `modals.js:1400-1474` ; `pvi.html:478` ; `modals.js:127-153` | Charger une photo d'origine de 4000 px et vérifier les dimensions enregistrées | effectif | ✅ |
| FON-101 | La modale Secteur propose le nom, le jour de début, le rayon, la description et la couleur ; saisir un jour de début fait glisser le secteur **au rang correspondant dans la liste** (son numéro de carte change) et la valeur est ramenée en butée de part et d'autre du voyage avec un message explicite | `modals.js:470-487` ; `pvi.html:301-322` | Éditer le secteur n°1 pour un jour de début situé après le dernier secteur | effectif | ✅ |
| FON-102 | Un bouton applique à tous les secteurs **une palette de couleurs calculée pour être bien distincte** (proximité géographique prise en compte) ; les couleurs personnalisées sont écrasées après confirmation, et un avertissement signale que la distinction faiblit au-delà d'un certain nombre de secteurs ; un sélecteur de couleur individuel reste disponible sur chaque carte | `modals.js:404-464` | Tester sur deux secteurs voisins puis sur huit secteurs dispersés | effectif | ✅ |

### 4.8 Transports inter-secteurs et calcul des distances

| ID | Comportement réalisé | Preuve | Vérification | Statut | Conf. |
|---|---|---|---|---|---|
| FON-103 | Les transits ne sont pas des entités libres : ils sont **dérivés de l'enchaînement des secteurs** — un transit aller depuis le point de départ vers le premier secteur (jour 0), un transit entre chaque paire de secteurs consécutifs (au jour de fin du secteur précédent), un transit retour du dernier secteur vers le point d'arrivée. Sans secteur, **aucun transit n'existe** | `state.js:728-774` | Créer deux secteurs et observer les trois transits générés ; supprimer tous les secteurs | effectif | ✅ |
| FON-104 | Chaque transit dérivé porte des valeurs par défaut (nom « Transit : A ➔ B », mode « Voiture », nuit simple, aucune coordonnée libre) qu'une saisie utilisateur vient **écraser champ par champ** sous le même identifiant ; le nom affiché est donc modifiable mais l'identifiant, lui, reste calculé | `state.js:739-741,752-753,769-770` ; `modals.js:837-844` | Renommer un transit, recharger la page : le nom est conservé | effectif | ✅ |
| FON-105 | Le jour d'un transit inter-secteurs **n'est pas saisissable** : il se déduit automatiquement du jour de départ du secteur suivant ; seul le contenu de la fiche (titre, mode, nuit à bord, coordonnées libres, description) est éditable depuis le bouton « Configurer » de la bannière de jour | `state.js:749-751,766-768` ; `pvi.html:359-420` ; `ui.js:1242` | Tenter de trouver un champ « jour » dans la modale Transit : absent | effectif | ✅ |
| FON-106 | La modale Transit propose le titre (obligatoire), un **mode choisi dans une liste fermée de huit valeurs** (voiture, autocar, transports en commun, train, bateau, avion, vélo, à pied), la case « nuit à bord » qui révèle un champ nombre de nuits, deux blocs de coordonnées libres départ et arrivée, et une description multiligne | `pvi.html:365-413` | Ouvrir la modale, cocher la nuit à bord : le champ nombre de nuits apparaît | effectif | ✅ |
| FON-107 | Un bloc de coordonnées libres **sans coordonnée numérique recevable devient systématiquement le point (0 ; 0)** dès lors qu'un nom y a été saisi : l'étape se retrouve alors positionnée dans le golfe de Guinée et la distance du transit explose, sans le moindre avertissement | `modals.js:815-831` | Saisir uniquement le nom « Gare de Lyon » dans le bloc départ, enregistrer, lire la distance | effectif | ✅ |
| FON-108 | Les points d'origine et de destination d'un transit se résolvent dans cet ordre : coordonnées libres du transit, sinon **point d'ancrage du secteur** (hébergement, à défaut point d'arrivée du transit menant au secteur), sinon le point de départ ou d'arrivée global selon le transit. Un transit entre deux secteurs **sans ancrage reste non calculable**, choix assumé par le code | `state.js:801-822` ; `state.js` (`getZoneAnchorPoint`) | Créer un secteur sans hébergement ni étape de transit et consulter son transit d'arrivée | effectif | ✅ |
| FON-109 | Les distances sont calculées **à la volée en ligne droite** (formule de haversine, rayon terrestre 6371 km), segment par segment, transit compris, sans réseau : c'est la valeur affichée par défaut, en kilomètres à une décimale | `state.js:229-235,838-845` ; `state.js:931-936` | Couper le réseau et vérifier que les distances « +x km » restent affichées | effectif | ✅ |
| FON-110 | Un bouton « Calculer OSRM » déclenche **une requête par transit puis par journée**, en série, auprès du service public de routage, avec le profil voiture ou vélo seulement ; les modes avion, bateau et à pied sont explicitement écartés de l'appel, de même que les transports de nuit | `ui.js:9-33` ; `state.js:944-958,1797-1838` ; `pvi.html:119` ; `ui.js:1803,1822` | Cliquer le bouton puis observer les requêtes réseau et les jours restés en distance droite | effectif | ✅ |
| FON-111 | Chaque appel réseau est borné à **quatre secondes** ; en cas d'échec, de dépassement ou de réponse vide, un simple message de journalisation est émis et **l'ancienne distance en ligne droite est conservée**, sans message à l'écran ni reprise automatique | `state.js:960-988` | Simuler une coupure réseau et lancer le calcul | effectif | ✅ |
| FON-112 | Les résultats sont placés dans un **cache de routes en mémoire** indexé par identifiant de transit ou clé `day_N` ; toute modification de la géométrie vide ce cache et marque les données comme obsolètes. Les distances partielles par segment utilisent les jambes de la route calculée ; **à défaut, la distance réelle est répartie au prorata** des distances en ligne droite, en conservant le libellé « calculé » | `state.js:991-1007,1009-1059` ; `ui.js:565-569,1983-1987` | Supprimer une étape intermédiaire, vérifier que les distances reviennent à la ligne droite | effectif | ✅ |
| FON-113 | Le calcul de trajet d'une journée assemble : origine (résolue par le transit du jour, l'hébergement actif ou l'ancre du secteur), étapes de transit, points de la journée, puis destination ; **un même point peut figurer deux fois** dans la liste de routage s'il est à la fois en transit et programmé au jour | `state.js:848-905` ; `ui.js:1824-1829` | Affecter un point à un transit et à la journée correspondante, compter les étapes | partiel | ✅ |
| FON-114 | L'ordre de passage des points d'un transit est mémorisé dans une liste propre par transit : les points nouveaux sont ajoutés en fin de liste, les points supprimés en sont retirés, et deux boutons par ligne déplacent un point **d'une seule position** vers le haut ou le bas | `state.js:824-831` ; `ui.js:1539-1551,780-781` | Ajouter trois points à un transit et les réordonner | effectif | ✅ |
| FON-115 | La distance totale du voyage et la distance d'un secteur sont la **somme des distances quotidiennes en ligne droite**, alors que les cartes de secteurs affichent en plus une borne basse et une borne haute d'un ordre optimal approché : le cumul annoncé ne correspond donc jamais au total optimal, même après calcul du routage | `state.js:915-936` ; `ui.js:700-710` | Comparer la distance totale annoncée et la somme des distances calculées jour par jour | partiel | 🟡 |
| FON-116 | Un transport marqué « nuit à bord » consomme autant de nuits de secteur qu'indiqué : le décompte des nuits d'hôtel est **amputé d'autant**, la carte du secteur affiche la répartition « nuits hôtel + nuits transport », et le voyageur est informé d'une nuit en transit plutôt que d'un hébergement | `state.js:640-700` (`getZoneComputedDates`) ; `ui.js:680-690,1878-1899` ; `ui.js:520` | Créer un transit de nuit de deux nuits sur un secteur de cinq nuits | effectif | ✅ |


### 4.9 Sauvegarde, échange et impression

| ID | Comportement réalisé | Preuve | Vérification | Statut | Conf. |
|---|---|---|---|---|---|
| FON-117 | La persistance du voyage repose sur **IndexedDB** (base `GeoVoyageDB`, dépôt `appState`, enregistrement unique `mainState`) où l'état complet est écrit d'un bloc, y compris les photos ; les fonctions s'appellent nevertheless `saveToLocalStorage` / `loadFromLocalStorage` | `state.js:52-100,102-180` | Inspecter le stockage applicatif du navigateur, vérifier l'absence de clé de voyage en localStorage | effectif | ✅ |
| FON-118 | Trois départs d'enregistrement coexistent : après chaque opération, **une écriture automatique toutes les cinq secondes**, et une écriture à la fermeture de l'onglet ; aucune barre d'état ni témoin « enregistré » n'est présenté | `ui.js:220-239` ; `modals.js:573-580` | Modifier une fiche, attendre cinq secondes sans rien faire, recharger : la modification est présente | effectif | ✅ |
| FON-119 | Au démarrage, l'état mémorisé **remplace entièrement l'état en mémoire** ; les clés manquantes sont complétées par des valeurs par défaut (cache de routes vide, onglet et mode par défaut, modes de transport et parent des points initialisés). En revanche, aucune structure reçue n'est validée | `state.js:143-153` | Importer un paquet dont un enregistrement pointe vers un identifiant inexistant : aucune erreur, l'élément disparaît simplement des listes | partiel | ✅ |
| FON-120 | Aucun verrou ni fusion entre onglets : deux onglets ouvertes sur le même voyage **se surescrivent mutuellement** au rythme des écritures quinquennales, sans détection de conflit ni historique de version ; la seule protection contre l'effacement total est la confirmation demandée avant la réinitialisation du voyage | `ui.js:223-227` ; `state.js:216-227` | Ouvrir deux onglets, saisir dans l'un, attendre, regarder l'autre | effectif | ✅ |
| FON-121 | Le thème sombre est le seul réglage hors voyage conservé en `localStorage` (clé `pvi-theme`), appliqué **avant l'affichage** par un script inclus dans l'en-tête du document afin d'éviter tout flash de fond clair | `pvi.html:29-33` ; `ui.js:68-80,211-217` | Passer en thème sombre et recharger | effectif | ✅ |
| FON-122 | L'exportation produit un paquet `.pvi` — en réalité **une archive ZIP** contenant `voyage.json` (état complet, indenté, cache de routes retiré) et le dossier `images/` où chaque photo est extraite en fichier `spot_<id>.jpg`, l'enregistrement ne gardant que le chemin `imagePath`. Le nom du fichier reprend le nom du voyage en minuscules, tout caractère non alphanumérique remplacé par `_` | `modals.js:1476-1518` | Renommer le voyage avec accents et espaces, exporter, ouvrir l'archive | effectif | ✅ |
| FON-123 | Le sélecteur de fichier d'importation accepte `.pvi`, `.zip` **et `.json`**, mais le code exige une archive contenant `voyage.json` : un fichier JSON simple est rejeté par le message d'échec générique | `pvi.html:140` ; `modals.js:1520-1535,1578-1581` | Tenter d'importer un `voyage.json` isolé | partiel | ✅ |
| FON-124 | L'importation **remplace le voyage en cours sans aucune confirmation** ; elle ne relit qu'une liste fermée de clés et fournit des valeurs de repli pour les points de départ et d'arrivée (par défaut : Paris) et la date de référence ; les photos sont réinjectées depuis l'archive, le cache de routes est vidé et la carte recentrée | `modals.js:1537-1577` | Charger un paquet sur un projet existant non sauvegardé | effectif | ✅ |
| FON-125 | Le bouton carnet de route **génère le document à la volée puis attend le calcul des distances** avant d'afficher la modale : hors connexion, l'ouverture peut donc durer plusieurs secondes (quatre secondes d'attente par trajet) avant que le contenu n'apparaisse, sans indicateur de progression | `ui.js:168-177,1840-1841,1797-1838` ; `state.js:962` | Lancer le calcul avec le réseau coupé puis ouvrir le carnet | partiel | ✅ |
| FON-126 | Le document est composé de trois parties séparées par des sauts de page : page de titre (nom du voyage, départ, arrivée, date de référence, durée et distance totale), récapitulatif des secteurs avec dates calculées, hébergements, distances et avertissements d'absence d'hébergement, puis **programme jour par jour** (transport, hébergement, points numérotés avec distance partielle, liens, photos, bons plans) et enfin **répertoire global** de tous les points et bons plans | `ui.js:1849-2068` | Générer un carnet sur un voyage complet et feuilleter le rendu | effectif | ✅ |
| FON-127 | L'impression utilise l'impression du navigateur : une règle de style masque **tout le contenu de la page à l'exception de la modale du carnet**, remise en fond blanc et en flux pleine largeur, avec des classes de saut de page et d'interdiction de coupure à l'intérieur des encarts | `pvi.css:127-136,196-223` | Ouvrir l'aperçu d'impression et vérifier l'absence de carte et d'habillage | effectif | ✅ |

### 4.10 Regroupement automatique, démonstration, réinitialisation et guide

| ID | Comportement réalisé | Preuve | Vérification | Statut | Conf. |
|---|---|---|---|---|---|
| FON-128 | Le regroupement automatique ne porte que sur **les points sans rattachement** (ni jour, ni transit) : il assemble goulûment dans un même groupe tous les points situés à moins du rayon saisi **du point de départ du groupe**, en un seul passage, sans fusionner deux groupes qui se chevaucheraient | `modals.js:863-901` | Placer quatre points alignés espacés de 24 km avec un rayon de 25 km et observer le découpage | partiel | ✅ |
| FON-129 | Un groupe est retenu à partir d'un nombre minimal de points paramétrable (défaut 2, réglages 1 à 50 points et 1 à 500 km) ; le rayon saisi sert **à la fois** de distance d'agrégation et de rayon de confort de l'hébergement créé | `pvi.html:616-636` ; `modals.js:864-865,898,929` | Monter le rayon à 120 km et vérifier le rayon inscrit sur l'hébergement produit | effectif | ✅ |
| FON-130 | Chaque groupe accepté crée **un secteur nommé « Cluster n (k spots) » en fin de liste** — donc avec un rang et un jour de début hérités de sa position — et un hébergement « Hôtel suggéré Cluster n » placé au **centre mathématique** du groupe, pour une nuit, couleur tirée au sort ; **les points du groupe ne sont rattachés ni au secteur ni à une journée**, ils restent à placer à la main | `modals.js:906-931,937` | Lancer un regroupement, ouvrir la carte du secteur créé, chercher les points | partiel | ✅ |
| FON-131 | Une routine de **voyage de démonstration écrit en dur** (un secteur, un hébergement de trois nuits, un point d'étape de transit, deux bons plans de transit, repères de départ et d'arrivée figés sur Ollainville et Manosque) existe et ne demande confirmation que si des secteurs sont déjà présents ; **aucun bouton, aucun lien ne l'appelle** dans les fichiers chargés : elle est inatteignable depuis l'interface | `state.js:182-214` (0 appel) | Balayer l'ensemble des sources à la recherche de son nom, hors sa définition | mort | ✅ |
| FON-132 | La réinitialisation efface secteurs, hébergements, points, bons plans, transits libres, affectations de jour et sélection du jour après confirmation, mais **conserve le nom du voyage, la date de référence et les points de départ et d'arrivée globaux** ; le nom repasse à « Mon Voyage » | `state.js:216-227` | Réinitialiser un voyage et vérifier les quatre éléments conservés | effectif | ✅ |
| FON-133 | Le guide s'ouvre dans une modale dédiée, affiche un état « Chargement du guide... » puis **va chercher le fichier d'aide par une requête réseau** : le contenu est inséré tel quel s'il commence par une balise, sinon il est traduit depuis un sous-ensemble Markdown (titres, gras, italique, listes, doubles sauts de ligne) ; **hors connexion ou en ouverture directe du fichier, la requête échoue** et seul un message d'échec générique s'affiche | `modals.js:945-976` | Ouvrir `pvi.html` en double-clic, puis le même service via une adresse locale, et comparer | partiel | 🟡 |

## 5. Architecture, modules et protocole d'écriture

Cette section décrit **les contraintes que le build s'impose à lui-même** : ce qui doit rester en place pour que le
comportement du §4 se reproduise, et ce qui est réellement modifiable sans effet de bord.

### 5.1 Structure des sources

| ID | Exigence réalisée | Preuve | Vérification | Statut | Conf. |
|---|---|---|---|---|---|
| ARC-01 | Le build s'appuie sur **4 scripts chargés dans un ordre imposé** (`state.js`, `map.js`, `modals.js`, `ui.js`) ; **l'ordre fait foi** : l'amorçage est porté par une affectation unique `window.onload` écrite dans `ui.js`, donc un script chargé après lui ne trouve plus les éléments qu'il attend | `pvi.html:722-732` ; `ui.js:118-239` | Intervertir `state.js` et `map.js` dans une copie de `pvi.html` : la page reste vide, `initMap` et `loadFromLocalStorage` ne sont pas définis à l'exécution de `window.onload` | interne | 🟡 |
| ARC-02 | **Aucun module, aucun espace de nom** : 156 fonctions de premier niveau et un unique objet d'état `appState` vivent dans la portée globale ; le contrat entre fichiers est donc purement nominal — une homonymie écrase silencieusement la définition précédente, sans avertissement | `state.js:14` ; `pvi.html:722-732` (aucun attribut `type="module"`) | Console : `typeof appState` et `typeof renderApp` → définis globalement ; comparer avec `ui.planning.js` (10 noms uniques, 2 redéfinis dans `ui.js`) | interne | ✅ |
| ARC-03 | Le dialogue entre fichiers passe par **37 garde-fous `typeof x === 'function'`** : si la fonction appelée n'existe pas, **l'action est silencieusement abandonnée** (aucune erreur, aucun message) — c'est le mécanisme qui permet à `ui.planning.js` et à `sw.js` d'être absents sans bloquer le démarrage. Conséquence mesurée : `updateMapTileLayer`, appelé à deux reprises lors du changement de thème, **n'est défini nulle part** | `ui.js:81-82,224,231,196` ; `pvi.html:714-715` ; total mesuré 37 | Renommer `renderMapMarkers` dans une copie de `map.js` : les marqueurs disparaissent, console muette | interne | ✅ |
| ARC-04 | Le style applicatif vient de **trois sources non réconciliées** : utilitaires Tailwind produits par le moteur distant en temps réel, feuille locale `pvi.css`, blocs `<style>` et `<script>` en ligne dans `pvi.html` ; **aucune étape de compilation** ne valide l'ensemble | `pvi.html:13-15,16-27,29-36,52` ; `pvi.css:1-224` | Inspecteur → Styles : les règles `.pvi-*` et toute ligne contenant `@apply` sont absentes des feuilles appliquées | interne | 🟡 |
| ARC-05 | `pvi.css` (224 lignes) est **auto-dupliqué** : `:root` (lignes 2 et 31), `.dark` (14 et 40), `@keyframes highlightPulse` (104 et 173), `.highlight-card` (110 et 179), `.custom-leaflet-marker` (115 et 184), `@media print` (127 et 196) — secondes occurrences gagnantes ; **deux jeux de variables concurrents** (`--bg-primary` contre `--bg-main`) ; **9 `@apply`** non compilés et **9 classes `.pvi-*` ou `.theme-*`** référencées par aucun élément | `pvi.css:2,14,31,40,104,110,115,127,164,168,173,179,184,196` | Balayer `pvi.html` et les 4 JS à la recherche de `pvi-modal-overlay` et de `bg-main` : 0 occurrence | mort | ✅ |
| ARC-06 | **La bascule de thème existe en deux exemplaires** : `toggleTheme()` définie dans `pvi.html:708-717` puis redéfinie dans `ui.js:68-84` — la définition active est celle d'`ui.js` (chargée en dernier), les deux écritures étant fonctionnellement identiques (classe `dark` et clé `pvi-theme`) | `pvi.html:708-717` ; `ui.js:68-84` | Console : `toggleTheme.toString()` → corps issu d'`ui.js` ; point d'arrêt sur la version de `pvi.html` : jamais atteint | interne | ✅ |
| ARC-07 | **Le couplage à la structure du document est total** : 308 appels `document.getElementById` dans les 4 fichiers chargés ; aucune donnée n'est portée par le DOM, mais tout affichage et toute lecture de formulaire passent par un `id` précis — la liste des **138 `id` de `pvi.html` tient lieu de contrat d'interface** (annexe B) | §1.2 ; `pvi.html` (138 `id`) | Supprimer `id="spotName"` dans une copie : la sauvegarde lit un élément inexistant et se termine sur l'alerte de coordonnées manquantes | interne | 🟡 |
| ARC-08 | **L'affichage est écrit sous forme de gabarits de chaîne** : 90 injecteurs `innerHTML`, dont la reconstruction complète de la frise, des trois panneaux, des cartes de jour, de l'inventaire et du carnet de route à chaque appel ; **aucun chemin de mise à jour partielle n'existe** | §1.2 ; `ui.js:394-480,483-600,1860-1940` | Inspecteur → Enregistrements : une modification de nom remplace l'intégralité des conteneurs, pas le seul nœud concerné | interne | ✅ |

### 5.2 Amorçage et cycle d'exécution

| ID | Exigence réalisée | Preuve | Vérification | Statut | Conf. |
|---|---|---|---|---|---|
| ARC-09 | L'amorçage complet tient dans **une seule affectation `window.onload` asynchrone** : thème, chargement de la base, champs d'en-tête, création de la carte et de sa couche de tuiles, écouteurs des boutons d'en-tête, restauration du mode et de l'onglet, puis recalcul routier différé. Le mode affectation (et non `addEventListener`) signifie qu'**un seul gestionnaire peut exister** : le dernier script qui l'affecte prend la main | `ui.js:119-217` ; création de carte `ui.js:149-152` | Console : `window.onload.toString()` → une seule fonction, celle d'`ui.js` ; aucun autre script du build ne la réaffecte | interne | ✅ |
| ARC-10 | Cinq points d'entrée d'exécution coexistent hors de l'amorçage : `window.onload` (`ui.js:119`), `DOMContentLoaded` pour l'icône de thème (`pvi.html:719`), `load` pour la tentative d'enregistrement du service worker (`state.js:7-11`), un écouteur global de clic qui referme les trois listes de saisie d'adresse (`ui.js:156-166`) et l'écoute de fermeture d'onglet (`ui.js:231`) | `ui.js:119,156-166,231` ; `pvi.html:719` ; `state.js:7` | Dérouler la console au chargement : le journal d'échec du service worker se situe avant l'affichage complet, sans effet visible | interne | ✅ |
| ARC-11 | **Trois déclencheurs d'écriture cohabitent sans se coordonner** : la fin de chaque passe de rendu, un intervalle de **5 s** indépendant de toute modification, et l'événement de fermeture d'onglet ; l'intervalle n'est arrêté que sur cet événement | `ui.js:380` ; `ui.js:222-227` ; `ui.js:231-239` | Laisser la page inactive 20 s sans rien toucher : quatre journaux « données sauvegardées avec succès » en console | effectif | ✅ |
| ARC-12 | Le recalcul routier de démarrage est déclenché **200 ms après la fin de l'amorçage**, donc après le premier rendu complet : l'ordre observable est fixé — carte et marqueurs d'abord, distances et durées ensuite, avec un affichage d'estimation entre les deux | `ui.js:205-217` ; `modals.js:43-45` | Charger une sauvegarde de trois secteurs avec un transit routier : la durée passe de l'estimation à la valeur routière environ un quart de seconde après l'affichage | effectif | ✅ |
| ARC-13 | La mise en page de la carte après changement de panneau repose sur **5 temporisations de commutation** (`invalidateSize` après 150 ou 200 ms, parfois suivie d'un re-rendu complet) ; **aucun observateur de dimension** n'est utilisé (0 occurrence de `ResizeObserver`), et le redimensionnement de la fenêtre n'est pas écouté | `ui.js:113,212,263,285,291` | Réduire la fenêtre du navigateur : la carte garde sa largeur antérieure jusqu'au changement d'onglet suivant | effectif | ✅ |
| ARC-14 | **Aucune mesure instrumentée** : 0 utilisation de l'API `performance`, aucun compteur, aucun journal persistant ; les 99 sorties de console sont le seul observatoire, ni filtrables par niveau ni désactivables, et elles **reproduisent les noms et identifiants des entités** à chaque chargement | §1.2 (99 journaux) ; `state.js:129-157` | Charger une sauvegarde et parcourir la console : la liste nominative des secteurs, points et hébergements y figure en clair | interne | ✅ |

### 5.3 Code non atteint et surfaces inactives

| ID | Exigence réalisée | Preuve | Vérification | Statut | Conf. |
|---|---|---|---|---|---|
| ARC-15 | Un **second moteur de planification complet** (`ui.planning.js`, 373 lignes, 12 fonctions dont `getComputedTotalNights`, `getTotalDays`, `searchAddress`, `showCoordPickerNotification`) est présent dans le dépôt mais **jamais chargé ni appelé** ; il reprend les mêmes contrats DOM et les mêmes fonctions d'état que le moteur actif, **sans connaître** le jour de retour, les cercles de confort ni le mode de focus | `ui.planning.js:5,116,190,198,206,235,252,269,294,308,317,326,339` ; 0 appel dans `pvi.html` et les 4 JS | Inspecteur → Sources : le fichier n'apparaît pas dans l'arbre chargé ; balayer les sources à la recherche de ses deux fonctions de notification : 0 résultat hors définition | mort | ✅ |
| ARC-16 | Trois éléments du moteur chargé sont **inatteignables** : `loadDemoData` (`state.js:182-214`, aucun point d'appel, aucun bouton dans `pvi.html`), `clearRouteCache` (`ui.js:35-38`, définie une fois, appelée zéro fois), et le drapeau `appState.isCacheStale` — **écrit 6 fois** (`state.js:42,151,1004` ; `ui.js:22,205` ; `modals.js:1568`), **lu 0 fois** : `updateRecalculateButtonState` (`state.js:995-1000`) ne le consulte pas et réactive inconditionnellement le bouton `recalculateOsrmBtn`, l'état « à recalculer » n'a donc aucune traduction visible | `state.js:182,995-1000` ; `ui.js:35-38` ; `pvi.html:119-121` | Saisir `loadDemoData()` et `clearRouteCache()` dans la console : le premier recharge le jeu de démonstration, prouvant que le code vit mais que rien ne l'appelle ; observer que le bouton « Calculer OSRM » reste cliquable alors que `appState.isCacheStale` vaut `true` | mort | ✅ |
| ARC-17 | Une fonction appelée **n'existe pas** : `updateMapTileLayer`, invoquée à deux reprises lors du changement de thème, n'est définie dans aucun fichier du build ; le garde-fou `typeof` éteint l'appel, donc **le fond de carte ne change pas de couche** au changement de thème — seul un filtre CSS appliqué aux tuiles assombrit la carte | `ui.js:81-82` ; `pvi.html:714-715` ; `pvi.css:164-169` (`invert(1) hue-rotate(180deg) saturate(75%)`) | Basculer du thème sombre au thème clair : aucune nouvelle couche de tuiles n'apparaît dans l'inspecteur, le filtre est le seul changement | effectif | ✅ |
| ARC-18 | **Aucune dépendance installée ni pipeline** : pas de `package.json`, de configuration de constructeur, de test, d'analyseur statique ni de fichier d'intégration continue ; la mise à jour d'une bibliothèque se fait en changeant une URL distante, et **aucune régression n'est détectable automatiquement** | §1.2 (dernière ligne) ; dépôt | Lister les fichiers de configuration à la racine du dépôt : aucun | interne | ✅ |
| ARC-19 | L'assainissement des rattachements orphelins **se limite aux cibles de transit** : `cleanOrphanTransitsAndTargets` (`state.js:938-942`) remet à `''` le `target` de tout point ou bon plan dont la cible ne figure plus dans `getTransits()`, et ne touche **jamais** aux listes `dailyItineraries` / `dailyBonsPlans`. Il est rappelé depuis **5 points exactement** : sauvegarde d'un secteur (`modals.js:502`), suppression d'un secteur (`modals.js:521`), relevé du point de départ ou d'arrivée sur la carte (`map.js:122`, `:132`) et changement d'ordre des secteurs (`ui.js:389`) — soit **toute mutation de la séquence des secteurs, et elle seule**. Il n'est appelé **ni à l'import d'un paquet `.pvi`, ni au chargement d'IndexedDB** : un paquet contenant un rattachement incohérent le conserve tel quel | `state.js:938-942` ; `modals.js:502,521` ; `map.js:122,132` ; `ui.js:389` ; aucune occurrence dans `state.js:102-160` (chargement) ni dans `modals.js:1520-1582` (import) | Importer un paquet dont `dailyItineraries` référence un identifiant de point inexistant : la journée garde son compteur, aucune alerte n'est émise ; puis réordonner les secteurs — les cibles orphelines sont remises à vide | effectif | 🟡 |

### 5.4 Ce qui est réellement modifiable sans effet de bord

| Zone | Marge constatée | Contrainte à respecter |
|---|---|---|
| Textes d'interface de `pvi.html` | libre, à condition de conserver les 138 `id` et les noms de fonction appelés en ligne | contrat DOM (annexe B) + ARC-07 |
| Valeurs en dur listées en annexe C | modifiable une par une, **sans point de configuration central** : le même seuil ou la même URL peut être écrit à plusieurs endroits (11 adresses de service, 5 délais, 4 bornes de zoom) | duplication mesurée §9 et §12 |
| Couleurs des secteurs | l'algorithme complet est isolé dans `state.js:320-500`, aucun autre fichier ne le réplique | conserver les deux bornes de contraste (3,0) et le format hexadécimal lu par Leaflet |
| Règles de calcul métier | concentrées dans `state.js:229-260,650-726` (distances, jours, dates de zone) | `ui.js` et `modals.js` les rappellent directement, sans couche intermédiaire |
| Ajout d'un écran ou d'une modale | possible uniquement en ajoutant un bloc `<div id="…Modal">` dans `pvi.html` et les fonctions associées dans `modals.js` | la liste des modales n'est déclarée nulle part : c'est la convention de nommage `*Modal` qui fait foi |
| Retrait d'un fichier | `ui.planning.js`, `sw.js` (absent), les copies locales de bibliothèques et les 9 classes `.pvi-*` peuvent être supprimés sans changement de comportement | ARC-05, ARC-06, ARC-15 |

### 5.5 Exigences transverses (accessibilité, médias, impression, aide, hors ligne, mobile)

Ces exigences complètent §5.1–§5.4 : elles portent sur ce qui entoure le parcours cartographique — saisie clavier, images, sortie papier, aide, hors ligne, formats d'écran. Les **absences** y sont consignées comme propriétés du build, au même titre que les comportements du §4, sans créer d'exigence nouvelle.

| ID | Exigence réalisée | Preuve | Vérification | Statut | Conf. |
|---|---|---|---|---|---|
| ARC-20 | **L'accessibilité est celle du seul HTML natif** : sur 735 lignes de markup, 0 attribut `aria-*`, 0 `role`, 0 `tabindex`, 0 `alt`, 0 classe utilitaire d'occultation, 0 gestionnaire `onkeydown` dans le markup comme dans les 4 fichiers JS (donc **aucune touche Échap**, cf. FON-093) ; les 45 `<label>` des formulaires ne portent aucun attribut `for`, la seule image figée (`spotImgThumb`) n'a pas d'équivalent textuel ; 16 champs seulement sont marqués `required` et **aucun champ de voyage** (nom du voyage, dates, recherche d'adresse) | comptages sur `pvi.html` ; §1.2 (ligne « attributs d'accessibilité : 0 ») ; `pvi.html:306,428,561` (étiquettes sans `for`) ; `pvi.html:480` | Feuille de style → Inspecteur → onglet Accessibilité : aucun nom calculé pour les champs ; enchaîner Tabulation depuis le haut de page : le focus entre dans les modales fermées et dans la carte sans jamais être piégé ; les listes de saisie d'adresse ne sont pas atteignables au clavier | partiel | ✅ |
| ARC-21 | **Un seul point d'entrée de média dans tout le build** : l'image du spot (`pvi.html:478`, `accept="image/*"`), traitée par `handlePhotoUpload` (`modals.js:1415`) — lecture des balises EXIF pour pré-remplacer les coordonnées (`:1419-1433`, convertisseur `convertDMSToDD`, `:1468`), puis `FileReader` → `Image` → `<canvas>` → réduction à 800 px de plus grand côté → ré-encodage **JPEG qualité 0,7** (`:1435-1454`) ; l'`<canvas>` n'est utilisé que pour cela, la carte n'en emploie aucun. Les hébergements, secteurs, bons plans et transports n'ont **aucun** champ image ; les 2 seuls `type="file"` du document sont celui de l'image (`:478`) et celui du paquet `.pvi` (`:140`) | `modals.js:1415-1466` ; `pvi.html:140,478,480` ; 1 occurrence de `FileReader`/`readAsDataURL`/`toDataURL` dans tout le build | Importer une photo de 4 000 px dans une fiche de point : `spotImgThumb.src` commence par `data:image/jpeg;base64,` et l'état ne garde que ce contenu ; ouvrir les 9 autres modales : aucun appel de fichier | effectif | 🟡 |
| ARC-22 | La sortie papier passe **uniquement par l'impression du navigateur sur la page elle-même** : 1 seul appel `window.print()` dans tout le build (`map.js:107`, cf. ARC-17), 0 `window.open`, aucun appel de bibliothèque de génération de document, donc aucune fenêtre secondaire ni fichier produit ; la mise en page est assurée par le bloc `@media print` de `pvi.css` (`:126-137`), qui masque toute la page (`body * { visibility: hidden }`) et ne révèle que `#roadbookModal`, repassé en `position: absolute` sur fond blanc (`:130-133`), avec deux classes utilitaires de saut et d'anti-coupure (`:135-136`) ; **aucune règle `@page`** (ARC-15) | `map.js:107` ; `pvi.css:126-137` ; comptages `window.print` / `window.open` / `@page` sur les 5 fichiers | Aperçu avant impression avec le carnet de route ouvert : seule la zone du carnet sort, les sauts de page du gabarit (`ui.js:1904`) sont respectés ; aucun en-tête ni pied de page ajouté par le document | effectif | 🟡 |
| ARC-23 | **Le guide embarqué est un fragment statique récupéré par requête réseau** : `help.html` (442 lignes, **sans `<html>`, `<head>`, `<body>`, `<script>`, `<style>` ni lien**) est chargé par `fetch('help.html')` (`modals.js:953`) puis injecté tel quel dans `#helpModalContent` si le contenu commence par une balise (test `^\s*<`, `:958`), converti depuis Markdown sinon ; trois états seulement : « Chargement du guide... » (`:950`), « Impossible de charger le fichier help.html » (`:960`), « Erreur lors de la lecture du guide utilisateur. » (`:963`). Le fichier n'est relu, validé ni versionné nulle part ailleurs ; 0 lien sortant, donc aucune aide en ligne | `modals.js:944-965` ; `pvi.html:114` (bouton), `:668-686` (modale) ; mesures sur `help.html` | Ouvrir `pvi.html` en protocole fichier puis « Guide Utilisateur » : l'un des deux messages d'échec s'affiche (la requête est refusée hors HTTP) ; servir le dossier en HTTP : le guide s'affiche dans la modale | effectif (en HTTP) ; partiel (en fichier) | 🟡 |
| ARC-24 | Le hors ligne est **annoncé à quatre endroits et installé nulle part** : le titre « … Viewer Offline … » (`pvi.html:6`), le bloc de balises « PWA & Mobile Settings » (`:8-12`, avec `manifest.json` appelé `:9`, `theme-color` `:10` et deux balises `apple-mobile-web-app-*` `:11-12`) et l'enregistrement d'un service worker (`state.js:6-12`) ; **aucun de ces fichiers n'existe dans le dépôt** (`manifest.json`, `sw.js`, icônes), et l'échec d'enregistrement est seulement tracé en console (`state.js:9`). Le seul hors ligne effectif vient d'**IndexedDB** (base `GeoVoyageDB`, dépôt `appState`, un seul enregistrement stocké sous la clé `mainState` — `state.js:53-55,79`) et du cache HTTP du navigateur ; les 5 bibliothèques distantes restent nécessaires | `pvi.html:6,8-12` ; `state.js:6-12,53-55` ; dépôt (aucun `sw.js`, aucun `manifest.json`) | Onglet Application → Service Workers : aucun worker ; requête sur `manifest.json` : 404 ; recharger hors connexion après un premier chargement réussi : l'état survit, l'interface ne s'affiche plus | annoncé-absent | ✅ |
| ARC-25 | **Le format mobile n'est pas traité** : une seule balise viewport (`pvi.html:5`, largeur de l'appareil, zoom initial 1) ; **0 point de rupture `md:` et 0 `xl:`** dans les 735 lignes de markup, 10 `sm:` et 4 `lg:` seulement (tous appliqués à la taille ou à l'ordre de champs de formulaire) ; les 2 seules règles `@media` de `pvi.css` (`:127`, `:196`) sont toutes deux des règles **d'impression** : aucune règle d'écran, aucun `prefers-*` (0 occurrence) ; aucune détection tactile ni d'orientation (0 `maxTouchPoints`, `ontouchstart`, `orientationchange`, `matchMedia`), aucun écouteur de redimensionnement (ARC-13) ; 8 hauteurs figées par `max-h-[…]`, dont 3 `max-h-[calc(100vh-280px)]` pour les listes des trois onglets (`pvi.html:228,230,269`) | mesures sur `pvi.html` et `pvi.css` ; §1.2 ; ARC-13 | Réduire la fenêtre à 400 px de large : la barre latérale conserve sa largeur, la carte sa hauteur, aucun panneau ne se replie ; sur écran tactile, aucun comportement différé — les listes d'adresses se ferment toujours au `mousedown` (FON-097) | partiel | ✅ |
| ARC-26 | **Trois familles d'outils transverses sont absentes du build** : internationalisation (0 — les libellés français sont écrits en dur dans les gabarits et dans les 12 `alert()` et 5 `confirm()` de `modals.js`, les 2 `confirm()` de `state.js`), journalisation distante et mesure instrumentée (0 — hors les traces locales, et 0 appel à l'API `performance`, ARC-14), configuration et vérification (aucun fichier de réglage, aucun test, aucun analyseur — ARC-18). Aucune saisie ne passe par `prompt()` (0 occurrence) : tout passe par les champs des modales | comptages `alert(` / `confirm(` / `prompt(` / `performance.` sur les 5 fichiers ; dépôt | `prompt(` et `performance.` : 0 résultat ; aucun `README`, `index.html`, `package.json`, dossier de tests à la racine ; ces absences sont des propriétés du produit livré, pas des anomalies d'exécution | interne | ✅ |

**Conséquence de cohérence :** ces six lignes bornent le périmètre démonstrable du §4 — ce qui n'est pas accessible, ce qui ne sort que par l'impression du navigateur, ce qui ne s'affiche pas sans serveur HTTP et ce qui n'est pas conçu pour un écran étroit ne peut pas être vérifié comme fonctionnant. Elles se lisent avec les constats §16, qui ont porté sur le parcours cartographique et non sur ces marges.

## 6. Modèle de données effectif (DON-)

Le modèle n'est pas conçu à part : **il est la forme de l'objet `appState`** au moment où il passe par `JSON.stringify`. Il n'existe aucune déclaration de schéma, aucun constructeur, aucune classe, aucun analyseur — 0 `class`, 0 `Object.freeze`, aucun contrôle de type à l'assemblage (§1.1, ARC-18). La seule contrainte de forme vient du **lieu d'écriture** : chaque entité est fabriquée par la fonction de sauvegarde de sa modale, qui lit les champs du formulaire, les convertit (`parseFloat`, `parseInt`, `.trim()`) et pousse l'objet dans le tableau. Cette section décrit les formes telles qu'elles sortent de ces fonctions, non telles qu'un schéma les imposerait.

Trois propriétés commandent tout le reste :

1. **Un seul conteneur.** `appState` (`state.js:14-44`) tient en 18 clés ; il est sérialisé **en bloc** dans IndexedDB sous un unique enregistrement (`state.js:79`, clé `mainState`) — pas de table, pas de ligne, pas d'index.
2. **Les identifiants sont des horloges.** Sauf les identifiants synthétiques des trajets (§6.4), toute clé est fabriquée à la création : `'spot_' + Date.now()` (`modals.js:146`), `'hotel_' + Date.now()` (`:338`), `'zone_' + Date.now()` (`:486`), `'bp_' + Date.now()` (`:612`). Deux créations dans la même milliseconde produiraient un doublon : aucune unicité n'est vérifiée.
3. **Les liens sont des clés étrangères brutes.** Un rattachement est une chaîne (`zoneId`, `parentId`, `target`) ou un tableau de chaînes (`dailyItineraries`, `dailyBonsPlans`, `transitSpotOrder`) ; rien n'empêche d'écrire une valeur inexistante (§6.3).

### 6.1 Les 18 clés de la racine

| ID | Clé | Forme et valeur par défaut (littérale) | Producteurs d'écriture | Rôle effectif | Conf. |
|---|---|---|---|---|---|
| DON-01 | `viewMode` | chaîne — `'designer'` (`state.js:15`) ; 2 valeurs seulement, `'designer'` et `'traveler'` | `switchViewMode` (`ui.js:242-243`) ; repli au chargement (`state.js:148`) | Sélecteur unique de tout le rendu : les deux modes n'appellent pas les mêmes fonctions (ARC-02) | ✅ |
| DON-02 | `name` | chaîne — `"Mon Voyage GeoVoyage"` (`:16`) | champ titre (`ui.js:127`, vide → `'Mon Voyage'`) ; import (`modals.js:1550`) ; démonstration et réinitialisation (`state.js:186,218`) | Nom du voyage **et** base du nom de fichier `.pvi` : passé en minuscules, non-alphanumériques remplacés par `_` (`modals.js:1507`) | ✅ |
| DON-03 | `pivotDate` | chaîne de date ISO courte — `"2025-11-22"` (`:17`) | champ date (`ui.js:136`, sans contrôle de format) ; import avec repli sur le jour courant (`modals.js:1551`) | Jour 0 du voyage ; toutes les dates affichées en découlent (`deltaToDateStr`) | ✅ |
| DON-04 | `currentSelectedDay` | entier — `0` (`:18`) | 6 points d'écriture (`ui.js:296,335,634,1493,2084,2097`) ; **ramené dans la plage au rendu** (`ui.js:365`) | Journée affichée en mode voyageur ; sans effet en mode concepteur | ✅ |
| DON-05 | `activeTab` | chaîne — `'structure'` (`:19`) | clic d'onglet (`ui.js:88`) ; repli au chargement (`state.js:147`) | Onglet de la barre latérale ; état d'interface persisté avec le voyage | ✅ |
| DON-06 | `departurePoint` | objet `{ name, lat, lng }` — `"Ollainville"`, 48.591, 2.217 (`:20`) | `saveEndpoint` (`modals.js:741`) ; **modification sur place** au relevé carte (`map.js:120-121`) ; import avec repli sur des coordonnées parisiennes (`:1563`) | Origine du premier trajet ; borne du rectangle d'emprise ; structurel, jamais supprimé | ✅ |
| DON-07 | `arrivalPoint` | objet `{ name, lat, lng }` — `"Arrivée"`, 43.8333, 5.7833 (`:21`) | idem (`modals.js:743` ; `map.js:130-131` ; import `:1564`) | Destination finale ; extrémité du trajet `transit_last_arr` | ✅ |
| DON-08 | `customTransits` | tableau — `[]` (`:22`) | `saveTransit` : remplacement si l'identifiant existe, ajout sinon (`modals.js:833-844`) ; import (`:1565`) ; **la forme objet d'origine est encore acceptée** par `Object.values` (`:833-835`, `state.js:654-656`) | Surcouches des trajets synthétiques : un seul élément par trajet modifié, jamais d'objet parallèle | ✅ |
| DON-09 | `zones` | tableau — 1 secteur de démonstration `z_manosque` (`:23-25`) | `saveZone` (`modals.js:470-497`) ; `deleteZone` (`:517-527`) ; clustering (`:905-915`) ; import (`:1557`) | **L'ordre du tableau est l'ordre du circuit** : dates, trajets et distances se calculent par position, pas par clé (DON-25) | ✅ |

| DON-10 | `hotels` | tableau — 1 hôtel de démonstration (`:26-28`) | `saveHotel` (`modals.js:337-348`) ; `deleteHotel` (`:362`) ; clustering, avec `nights: 1` (`:926`) ; import (`:1558`) | Nuitées par secteur ; **le premier trouvé pour un secteur gagne** (`state.js:659`, `:793`) | ✅ |
| DON-11 | `spots` | tableau — 1 point de démonstration `s_beaune` (`:29-31`) | `saveSpot` (`modals.js:145-155`) ; `deleteSpot` (`:186`) ; clustering ; import (`:1559`) | Points d'intérêt ; porte les deux liens `target` et `parentId` | ✅ |
| DON-12 | `bonsPlans` | tableau — 2 bons plans de démonstration (`:32-35`) | `saveBonPlan` (`:611-620`) ; `deleteBonPlan` (`:651`) ; import (`:1560`) | Adresses utiles ; même double lien que les points | ✅ |
| DON-13 | `dailyItineraries` | objet map — `{}` (`:36`) ; clé = numéro de jour, valeur = **tableau plat d'identifiants de points** | `saveSpot` (`:159-172`), `universalAssignSpot` (`:212-226`), `unassignSpot` (`:236-244`), `deleteSpot` (`:192-196`) ; import (`:1561`) | Affectation à une journée ; **ordre d'ajout = ordre de visite**, aucun champ de position | ✅ |
| DON-14 | `dailyBonsPlans` | objet map — `{}` (`:37`), même forme | `saveBonPlan` (`:624-638`), `deleteBonPlan` (`:652-656`) ; import (`:1562`) | Affectation des bons plans aux journées | ✅ |
| DON-15 | `transitSpotOrder` | objet map — `{ 'transit_dep_first': ['s_beaune'] }` (`:38-40`) | **réécrit pendant le calcul** (`state.js:825-829`), jamais par une sauvegarde explicite ; import (`modals.js:1566`) | Ordre des points posés sur un trajet ; voir DON-35 | ✅ |
| DON-16 | `mapFocusMode` | booléen — `false` (`:41`) | bascule (`ui.js:270`), sortie de mode focus (`:199`) ; repli au chargement (`state.js:150`) | Mode focus carte ; état d'interface mêlé aux données du voyage | ✅ |
| DON-17 | `isCacheStale` | booléen — `false` (`:42`) | 6 écritures (`state.js:42,151,1004` ; `ui.js:22,205` ; `modals.js:1568`) ; **0 lecture** | Aucun effet observable (ARC-16) | ✅ |
| DON-18 | `routeCache` | objet map — `{}` (`:43`) ; clés = identifiant de trajet (`ui.js:1814`) ou `day_<n>` (`:1834`) ; valeurs = résultat OSRM (DON-34) | vague de calcul (`ui.js:1798-1834`) ; vidage (`state.js:1003`) ; replis (`state.js:152,992`) ; **effacé à l'export** (`modals.js:1487`), **remis à vide à l'import** (`:1567`) | Seule donnée calculée qui soit persistée avec le voyage ; 19 points d'invalidation recensés | ✅ |

**À lire avec §4.1 :** la valeur par défaut littérale n'est **pas un voyage vide** — 1 secteur, 1 hôtel, 1 point, 2 bons plans et 1 ordre de trajet sont posés avant la première saisie (`state.js:23-40`). Un premier lancement n'est donc jamais vierge, et ces objets de démonstration portent des identifiants courts et lisibles (`z_manosque`, `h_ibis_manosque`, `s_beaune`, `bp_mouette`) quand les objets créés par l'interface portent un horodatage : **deux conventions d'identifiants cohabitent** dans les mêmes tableaux (DON-38).

### 6.2 Les six formes d'entité

Chaque forme ci-dessous est reconstituée à partir de la fonction qui l'écrit, champ par champ. Le type indiqué est celui qui **sort de la conversion**, pas celui du champ HTML.

**DON-19 — Point d'intérêt (`spots[]`)**, fabriqué par `saveSpot` (`modals.js:113-182`), 9 clés :

| Clé | Écriture | Type après conversion | Cas non couverts | Consommation |
|---|---|---|---|---|
| `id` | `:146` | chaîne `spot_<epoch>` | reprise telle quelle au rappel (`:115`) | clé recherchée par `dailyItineraries`, `transitSpotOrder`, `parentId` |
| `name` | `:116` | chaîne `.trim()` | **libellé vide accepté** (aucun contrôle) | tous les gabarits, injecté sans échappement (ARC-08) |
| `lat`, `lng` | `:117-118` | `parseFloat` du champ texte | champ vide ou non numérique → **`NaN` en mémoire**, puis `null` après rechargement : `NaN` n'a pas de forme JSON | marqueur, distances, requêtes OSRM |
| `desc` | `:119` | chaîne `.trim()` | vide | fiche de l'inventaire |
| `url` | `:120` | chaîne `.trim()` | **aucun contrôle de schéma ni d'échappement** | lien cliquable injecté tel quel |
| `parentId` | `:121` | chaîne de l'identifiant du parent, sinon `null` | les objets de départ portent `''` (`state.js:30`), le chargement normalise l'absence en `''` (`state.js:153`) — **deux représentations du « sans parent »** | hiérarchie affichée (`ui.js:561,1261,1611`), style du marqueur (`map.js:44`) |
| `imageBase64` | `:125-130` | chaîne `data:image/jpeg;base64,…`, sinon `null` | **absent** des objets de démonstration et des points issus du clustering | aperçu de fiche, export d'image (§6.5) |
| `target` | `:158-173`, **posé après** la création de l'objet | chaîne = identifiant de trajet, `''` ou `null` | remis à `null` à chaque enregistrement puis re-résolu (FON-064) | rattachement à un trajet (`state.js:824`) |

**DON-20 — Hébergement (`hotels[]`)**, fabriqué par `saveHotel` (`modals.js:307-358`), 9 clés :

| Clé | Écriture | Type après conversion | Cas non couverts | Consommation |
|---|---|---|---|---|
| `id` | `:338` | chaîne `hotel_<epoch>` | — | aucune référence ne pointe sur un hébergement |
| `name` | `:310` | chaîne `.trim()` | vide accepté ; **sert aussi de libellé dans la liste des hébergements** | frise, carnet |
| `lat`, `lng` | `:311-312` | `parseFloat` | `NaN` possible, comme pour les points | ancrage du secteur (`state.js:396-397`), cercle |
| `nights` | `:313` | `parseInt(…) \| \| 1` | **aucune borne haute à l'enregistrement** ; seul le bouton ± est borné en bas (`Math.max(1, …)`, `:377`) ; la valeur 0 est donc inaccessible par la modale mais arrive du clustering (`nights: 1`) ou d'un paquet importé | longueur du séjour (`state.js:660,700`) |
| `zoneId` | `:314` | chaîne du secteur choisi | **seule obligation du modèle** : absence → message d'alerte et retour (`:319-322`) | rattachement hotel ↔ secteur |
| `desc` | `:315` | chaîne `.trim()` | vide ; le texte est écrasé par la démo (`desc: '3 nuit(s)'`, `state.js:27`) | fiche |
| `url` | `:316` | chaîne `.trim()` | aucun contrôle | lien |
| `radiusKm` | `:317` | `parseFloat(…) \| \| 50` | rayon non borné ni à la hausse ni à la baisse | cercle en mètres (`map.js:37-38`), contrôle de confort (`ui.js:1740`) |

**DON-21 — Secteur (`zones[]`)**, fabriqué par `saveZone` (`modals.js:470-492`), 4 clés seulement :

| Clé | Écriture | Type après conversion | Cas non couverts |
|---|---|---|---|
| `id` | `:486` | chaîne `zone_<epoch>` | sert de préfixe aux identifiants de trajet synthétiques (`state.js:748`) |
| `name` | `:473` | chaîne `.trim()` | vide accepté ; deux secteurs homonymes sont possibles |
| `desc` | `:474` | chaîne `.trim()` | vide |
| `color` | `:475` | chaîne `#rrggbb` venant du sélecteur natif, **pré-tirée au hasard** à l'ouverture (`:398`), rappelée à `#6366f1` en édition (`:393`) | aucune comparaison avec les couleurs déjà en usage avant acceptation (seule la « Palette », FON-039, optimise) |

Un secteur ne porte **ni date, ni ordre, ni coordonnées** : la chronologie est dérivée (DON-29), l'ordre est la position dans le tableau (DON-25), l'ancrage géographique est cherché chez son hébergement ou ses points (`state.js:396-397`).

**DON-22 — Bon plan (`bonsPlans[]`)**, fabriqué par `saveBonPlan` (`modals.js:587-647`), 9 clés :

| Clé | Écriture | Type après conversion | Cas non couverts |
|---|---|---|---|
| `id` | `:612` | chaîne `bp_<epoch>` | — |
| `title` | `:590` | chaîne `.trim()` | vide accepté |
| `lat`, `lng` | `:591-592` | `parseFloat` | `NaN` possible |
| `category` | `:593` | chaîne **contrainte par le formulaire** à 3 valeurs : `Parking`, `Restaurant`, `Conseil pratique` (`pvi.html:573-577`) | un paquet importé peut apporter n'importe quelle autre valeur : aucune vérification à l'import |
| `desc`, `url` | `:594-595` | chaînes `.trim()` | aucun contrôle d'URL |
| `target` | `:623-638` | identifiant de trajet, `''` ou `null` | remis à `null` à chaque enregistrement, comme pour les points |

Contrairement au point, le bon plan **n'a pas de parent, pas d'image** (FON-061) et **pas de `zoneId`** : son rattachement géographique est uniquement déductible de sa cible ou de son jour.

**DON-23 — Extrémités (`departurePoint`, `arrivalPoint`)**, fabriquées par `saveEndpoint` (`modals.js:733-753`), 3 clés, sans `id` :

| Clé | Écriture | Type après conversion | Cas non couverts |
|---|---|---|---|
| — | `:740-744` | l'objet entier est **remplacé** selon le champ caché `endpointType` : `departure` ou tout autre valeur → `arrivalPoint` | aucune valeur intermédiaire possible ; pas d'identifiant, donc pas de référence possible depuis une autre entité |
| `name` | `:736` | chaîne `.trim()` | vide accepté |
| `lat`, `lng` | `:737-738` | `parseFloat` **sans garde** | `NaN` enregistré tel quel ; le relevé sur la carte, lui, écrit des nombres arrondis à 6 décimales (`map.js:120-121`) |

**DON-24 — Surcouche de trajet (`customTransits[]`)**, fabriquée par `saveTransit` (`modals.js:806-853`), 8 clés :

| Clé | Écriture | Type après conversion | Cas non couverts |
|---|---|---|---|
| `id` | `:808` | **repris de l'identifiant synthétique du trajet édité** (`transit_dep_first`, `transit_<zoneA>_<zoneB>`, `transit_last_arr`) — jamais généré | un trajet dont les secteurs ont été réordonnés garde sa surcouche sous l'ancien identifiant : elle devient inatteignable (cf. DON-43) |
| `name` | `:809` | chaîne `.trim()` | vide accepté ; le nom affiché du trajet devient alors celui saisi, vidé de la convention « Départ ➔ Zone » |
| `mode` | `:810` | chaîne parmi **8 valeurs du formulaire** (`pvi.html:370-377`) | le mode n'est pas un type : c'est une chaîne libre pour tout paquet importé |
| `desc` | `:811` | chaîne `.trim()` | vide |
| `isNightTransit` | `:812` | booléen de case à cocher | — |
| `nightCount` | `:813` | `parseInt(…) \| \| 1` | négatif ou nul accepté ; seule la consolidation d'`isNightTransit` le rend visible (`state.js:668,675,685,692`) |
| `fromPoint`, `toPoint` | `:823-831` | `{ name, lat, lng }` ou `null` | **seul endroit du modèle où `NaN` est corrigé** : coordonnées invalides ramenées à `0` (`:825`, `:830`), ce qui place le point dans le golfe de Guinée |

Une surcouche ne stocke **ni extrémité de secteur, ni jour, ni distance, ni durée** : ces trois informations sont recalculées à chaque lecture (DON-30, DON-34). Le clustering (`modals.js:863-935`) produit des secteurs et des hébergements de même forme, avec `desc` explicite « Zone générée automatiquement par le clustering » (`:911`) et `nights: 1` (`:926`) — ce qui permet de les reconnaître, mais aucun champ booléen ne distingue une entité créée à la main d'une entité issue du clustering.

### 6.3 Liens, ordre et suppressions

**DON-25 — L'ordre du circuit n'est pas une donnée, c'est un index.** Rien dans un secteur n'indique sa position : `getZoneComputedDates` parcourt `appState.zones` avec son indice (`state.js:658`), les trajets inter-secteurs sont fabriqués entre voisins de liste (`:673`, `:690`, `:744-746`) et `moveZoneOrder` échange deux éléments du tableau (`ui.js:386-388`). Corollaire vérifié : deux secteurs permutés **perdent leurs surcouches**, dont l'identifiant porte les deux `id` dans l'ancien ordre (`transit_<A>_<B>`), et gagnent un trajet neuf en mode `Voiture` sans distance (FON-033).

**DON-26 — Six liens, aucune contrainte déclarée.**

| Lien | Porteur | Cible | Cardinalité réelle | Contrôle exercé |
|---|---|---|---|---|
| Hébergement → secteur | `hotels[].zoneId` | `zones[].id` | plusieurs hébergements peuvent viser un même secteur, **un seul est retenu** (`state.js:659`, `:793`) | obligation à la saisie (`modals.js:319-322`) ; aucun contrôle d'existence |
| Point → trajet | `spots[].target` | `id` **dérivé** de `getTransits()` | 0 ou 1 | remis à `''` si la cible a disparu (`state.js:940`) |
| Bon plan → trajet | `bonsPlans[].target` | idem | 0 ou 1 | remis à `''` (`state.js:941`) |
| Point → point | `spots[].parentId` | `spots[].id` | 1 parent, **un seul niveau** : le sélecteur n'offre que des points sans parent (`modals.js:989`) | remis à `null` à la suppression du parent (`:189`) |
| Jour → points | `dailyItineraries[<j>]` | tableau d'`id` de points | plusieurs jours pour un même point ; ordre d'ajout = ordre de tournée | dédoublonnage à l'ajout (`:170`), retrait à la suppression (`:192-196`), **aucune existence vérifiée** |
| Trajet → points | `transitSpotOrder[<id>]` | tableau d'`id` de points | ordre | recalculé et réécrit à chaque lecture (`state.js:826-829`) |

**DON-27 — Les suppressions ne sont pas symétriques.**

| Suppression | Effets réellement produits | Ce qui reste en place |
|---|---|---|
| Secteur (`modals.js:517-530`) | retire le secteur, **retire ses hébergements** (`:520`, annoncé par la confirmation), purges les cibles de trajet, vide tout le cache | les points et bons plans affectés aux journées du secteur disparu, dans `dailyItineraries` et `dailyBonsPlans` |
| Hébergement (`:360-371`) | retire la ligne, vide le cache | le secteur, qui passera à zéro nuit (FON-038) ; rien n'alerte sur les points du jour devenus hors confort |
| Point (`:184-205`) | retire la ligne, remet à `null` le `parentId` de ses enfants, le retire de toutes les journées, vide le cache | son entrée dans `transitSpotOrder` (nettoyée à la prochaine lecture), les `target` d'éventuels enfants devenus orphelins |
| Bon plan (`:649-665`) | retire la ligne, le retire de `dailyBonsPlans`, vide le cache | — |

### 6.4 Ce qui est dérivé à chaque lecture, et jamais stocké

**DON-28 — Aucune mémoïsation.** Les formes ci-dessous sont recalculées à chaque appel, parfois plusieurs fois dans la même passe de rendu : 13 appels à `getZoneComputedDates`, 17 à `getTransits`, 10 à `calculateDayRoute` et 9 à `haversineDistanceKm` dans les quatre fichiers chargés. La seule mise en cache du build porte sur les distances routières (DON-34).

**DON-29 — Chronologie par secteur** — `getZoneComputedDates()` (`state.js:650-717`), map `zoneId` → 7 champs recalculés :

| Champ | Calcul | Ligne |
|---|---|---|
| `checkinDay` | jour courant + nuits du trajet de nuit **arrivant** (`transit_dep_first` pour le premier secteur, `transit_<précédent>_<courant>` sinon) | `:662-677`, `:697` |
| `nights`, `rawNights` | `parseInt(hotel.nights) \|\| 0` du premier hébergement du secteur, 0 si aucun | `:659-660`, `:705-706` |
| `checkoutDay` | `checkinDay + rawNights` — le trajet de nuit **ne réduit pas** les nuits d'hôtel | `:699-700` |
| `nightTransitArrival`, `nightTransitDeparture` | nuits des trajets de nuit aux deux extrémités | `:663-694` |
| `nightTransitConsumed` | somme des deux, champ conservé « pour compatibilité avec `ui.js` » selon le commentaire | `:709-710` |
| (journal global) | `currentDay = checkoutDay + nightTransitDeparture`, puis passage au secteur suivant | `:714` |

**DON-30 — Trajet enrichi** — `getTransits()` (`state.js:728-774`) fabrique **n + 2 objets pour n ≥ 2 secteurs** (deux seulement quand il y a zéro ou un secteur) : départ vers le premier secteur (`:739`), départ vers arrivée quand il y a au moins deux secteurs (`:735`), chaque paire de voisins (`:751`), dernier secteur vers l'arrivée (`:768`). Chacun porte un gabarit par défaut `{ id, name, day, mode: 'Voiture', fromType/toType \| from/to, isNightTransit: false, nightCount: 1, desc: '', fromPoint: null, toPoint: null }` fusionné avec la surcouche du même `id` (`:741`, `:753`, `:770`). Le jour d'un trajet inter-secteurs est le `checkoutDay` du secteur de départ (`:750`), celui du retour le `checkoutDay` du dernier (`:767`). Ces objets **embarquent les objets secteur eux-mêmes** (`:739`, `:751`, `:768`) : ils portent la donnée de référence par valeur, et non par clé — autre raison pour laquelle rien de tout cela n'est stocké, alors que le cache, lui, est indexé par `id`. Les surcouches sans correspondant sont ajoutées en fin de liste (`:757-761`) : un trajet importé avec un `id` inventé survit donc au recalcul, mais sans extrémité, sans jour exploitable et sans mode calculable.

**DON-31 — Extrémité résolue.** Une extrémité de trajet est ramenée à `{ name, lat, lng }` par `getZoneGeoAnchor` (`state.js:391-399`) et `resolveTransitGeoPoint` (`:401-426`) : l'objet saisi pour le départ ou l'arrivée (`name` brut), un hébergement de secteur augmenté de « (Hébergement) », à défaut le premier point géolocalisé du secteur augmenté de « (Spot) », sinon `null`. Le type demandé (`departure`, `arrival`, `zone`, `custom_point`, `hotel`, `spot`) n'est pas stocké avec le résultat : **deux extrémités de nature différente sont indiscernables une fois résolues**.

**DON-32 — Trajet mesuré** — `calculateTransitDistances` (`state.js:801-846`) renvoie `null` si une extrémité manque ou si ses coordonnées ne sont pas numériques (`:804-806`), sinon 5 champs :

| Champ | Contenu |
|---|---|
| `originPoint`, `destPoint` | extrémités résolues (DON-31) |
| `transitSpots` | points affectés à la tournée du trajet, dans l'ordre retenu (`:826-831`) |
| `segments` | arêtes consécutives `{ fromName, toName, distanceKm }` — `distanceKm` en **kilomètres arrondis à 0,1** si le cache a répondu, en **mètres** sinon (`:835-842`) |
| `totalDist` | distance cumulée du trajet, convertie en kilomètres si le cache a répondu (`:833`) |

**DON-33 — Journée mesurée** — `calculateDayRoute` (`state.js:848-918`) renvoie `null` si aucune extrémité n'est atteignable ce jour-là (`:855`, `:894`), sinon 9 champs : `fullCoords` (tableau de paires `[lat, lng]` dans l'ordre de passage, `:896`), `segmentsDistances` (**mètres** sans cache, kilomètres avec, `:911-914`), `totalDist`, `originPoint`, `destPoint`, `spots` (y compris l'hôtel, remplacé par un objet `{ name: 'Hôtel : …', lat, lng }` construit à la volée, `:860`), `transits`, `transitSpots`, `activeHotel`. Trois retraits y sont appliqués silencieusement : journée de transit de nuit (aucun point, aucun bon plan, `:857`), hébergement de coordonnées invalides (sorti de la chaîne, `:859`), et la condition de non-calcul (ARC-26).

**DON-34 — Entrée de cache** — une clé de `routeCache` porte la valeur écrite par `fetchOsrmRoute` (`state.js:972-983`) : `{ distanceKm, durationMin, legs[], alternatives[] }`, avec les **conversions déjà appliquées** (mètres ÷ 1000, secondes ÷ 60, `:967-968`). `legs` contient une entrée par arête de la réponse, donc `points − 1` ; `alternatives` n'est réduit qu'à `{ distanceKm, durationMin }` par itinéraire. Les lecteurs qui n'ont pas les détails s'inventent des parts proportionnelles aux distances (`:1022-1026`, `:1052-1056`) — la répartition affichée n'est donc **pas** une mesure quand le cache a été atteint par la voie indirecte.

**DON-35 — Une lecture qui écrit.** Deux des fonctions de mesure modifient l'état à chaque appel : `calculateTransitDistances` réécrit `transitSpotOrder` après avoir purgé les identifiants de points disparus (`state.js:826-829`), et `getRouteFromTransit` / `getRouteForDay` écrivent dans `routeCache` après le contrôle d'obsolescence (`:987-1003`, `:1016-1017`). Aucun des deux ne déclenche `saveToLocalStorage` : **ces écritures ne partent ni dans le paquet exporté ni en base locale**, et disparaissent au rechargement.

### 6.5 Les deux formats d'échange

**DON-36 — `voyage.json`** (`modals.js:1476-1518`) : un **clone profond** de l'objet d'état (`JSON.parse(JSON.stringify(appState))`, `:1483`) **amputé de sa clé `routeCache`** (`:1487`), soit 17 clés ; aucune enveloppe, aucun descriptif de format, aucun numéro de version. Les photos sont sorties du JSON et posées dans un dossier `images/` du paquet sous le nom `spot_<id>.jpg`, le point gardant uniquement `imagePath` (`:1492-1501`). Le passage par `JSON.stringify` est ce qui **convertit `NaN` en `null`** et **provoque la perte pure et simple** de toute clé valant `undefined` : une entité dont `imageBase64` vaut `undefined` n'aura pas la clé dans le paquet, alors qu'elle l'aura en base locale. Le fichier est nommé d'après le nom du voyage passé en minuscules et débarrassé de tout caractère non alphanumérique, avec l'extension `.pvi` alors que le contenu est un ZIP (`:1507-1510`) — c'est ce paquet, et lui seul, que la fiche du guide et descriptif de la modale annoncent (« le carnet de voyage complet, au format `.pvi` », `help.html:193,223,227,258`).

**DON-37 — Ce qui revient de l'import** (`modals.js:1520-1582`) : seules **12 clés sont lues** — `name` (`:1550`), `pivotDate` (`:1551`), les quatre tableaux d'entités (`:1557-1560`), les deux affectations de journées (`:1561-1562`), les deux extrémités (`:1563-1564`), les surcouches de trajet et l'ordre des points-étapes (`:1565-1566`). Les cinq clés restantes du paquet (`currentSelectedDay`, `activeTab`, `viewMode`, `mapFocusMode`, `transitSpotOrder` est la seule reprise) sont **ignorées**, `routeCache` est vidé et `isCacheStale` relevé (`:1567-1568`). Les absences sont comblées par des collections vides, sauf les deux extrémités qui reçoivent **un défaut à Paris** (48.8566, 2.3522, nommées « Départ Initial » et « Arrivée Finale », `:1563-1564`) — le voyage importé change alors de borne de départ sans le signaler. Aucun contrôle de forme ni de référence n'est exercé : `zones`, `hotels`, `spots`, `bonsPlans` sont acceptés tels quels (`:1557-1560`), donc un `zoneId`, un `parentId` ou un `target` inventé produit les silences décrits en §5.1 (FON-069). Enfin, la boucle de réinjection des images (`:1540`) **itère sur `importedState.spots` sans test d'existence** : un paquet valide mais dépourvu de la clé `spots` lève une exception interceptée au `catch` global (`:1578-1580`), qui affiche « Échec de la lecture du fichier .pvi » — message qui ne dit rien de la cause réelle.

<!-- SUITE 11 -->


















