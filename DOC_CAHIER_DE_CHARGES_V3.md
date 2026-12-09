# DOC_CAHIER_DE_CHARGES_V3 — GeoVoyage v3.0

> **Cahier des charges cible (to-be)** produit par rétro-analyse fonctionnelle de GeoVoyage v2.4, révisé
> 1.1 sur la base **v2.6**.
> Il définit **ce que la v3 devra faire**, pas ce que la v2 fait. L'existant n'y sert que de source du
> besoin, de réservoir de mécanismes à préserver (§5), de liste d'interdits à ne pas reproduire (§7.5) et de
> registre de non-régression à solder (§13).
> Date : décembre 2026 · Version : **1.1** · Statut : **à arbitrager** (10 décisions ouvertes, §12).
> Documents sources : `DOC_RETRO_CONCEPTION.md` (état réel, constats A1…A31 dont 3 clos en v2.6),
> `DOC_REVERSE.md` (preuves d'exécution), `help.html` (besoin utilisateur), `prompt.txt` (intention et
> contrat de génération).

## Sommaire

| # | Partie | Nature | Identifiants |
|---|---|---|---|
| 0 | Objet, méthode, conventions | cadrage | — |
| 1 | Vision, objectifs, indicateurs | direction | OBJ-, KPI- |
| 2 | Périmètre et hypothèses | cadrage | PIN-, POUT-, HYP- |
| 3 | Acteurs et personas | contexte | PER- |
| 4 | Parcours cibles | utilisateurs | CJ- |
| 5 | Ce que la v3 doit préserver | contrat métier | PRES- |
| 6 | Exigences fonctionnelles | **cœur normatif** | EF-A…EF-W |
| 7 | Règles de gestion | **cœur métier** | RG- |
| 8 | Modèle de données cible | données | DON- |
| 9 | Contrats d'échange de fichiers | interopérabilité | CTR- |
| 10 | Exigences d'interface et d'ergonomie | écran | INT- |
| 11 | Exigences non fonctionnelles | qualité | ENF- |
| 12 | Arbitrages d'architecture | décisions | DR- |
| 13 | Traçabilité anti-régression | contrôle | A1…A31, EG- |
| 14 | Feuille de route et lots | planification | MST- |
| 15 | Recette et jeux d'essai | validation | TST-, FIX- |
| 16 | Risques, limites, annexes | recul | RIS-, GT- |

## 0. Objet, méthode et conventions

### 0.1 Objet

Permettre de développer **GeoVoyage v3.0 sans avoir à rouvrir le code de la v2** : périmètre borné,
exigences numérotées et testables, modèle de données et formats d'échange définis, seuils de qualité
mesurables, feuille de route découpée, plan de recette avec jeux d'essai fournis.

### 0.2 Sources d'expression du besoin

| Source | Statut dans ce cahier | Apport |
|---|---|---|
| `help.html` (v2.4, 442 l.) | **expression utilisateur du besoin** | 9 concepts, 7 étapes de méthode, 8 écrans de saisie, limites assumées, dépannage |
| `prompt.txt` | **intention d'origine + contrat de génération** | vocabulaire métier, structure JSON d'un voyage, critères de qualité d'un itinéraire |
| `DOC_RETRO_CONCEPTION.md` (v2.6) | **constat de réalisation** — 31 constats | ce qui marche et doit être préservé, ce qui casse et doit être interdit |
| `DOC_REVERSE.md` | **preuves d'efficacité** | mesures réelles de l'algorithme de palette (ΔE minimal 29,6 → 64,5) |
| Code v2 (`*.js`) | **référence d'implémentation** | cité pour localiser une règle, jamais pour la justifier |

### 0.3 Ce que ce document n'est pas

- pas une spécification de l'existant : la description *as-built* reste dans `DOC_RETRO_CONCEPTION.md` ;
- pas une conception technique : les structures internes relèvent des scénarios d'arbitrage (§12) ;
- pas une maquette : les écrans sont décrits en comportement (§10), pas en pixels ;
- **aucun code n'est modifié** par l'application de ce cahier : la mise en œuvre est un chantier distinct.

### 0.4 Conventions normatives

| Marque | Sens | Exigence de recette |
|---|---|---|
| **MUST** | bloquant : sans elle la v3 n'est pas livrable | obligatoire |
| **SHOULD** | fortement attendu : contournable par décision écrite (§12) | conseillée |
| **COULD** | désirable : traité si le lot a de la marge | optionnelle |
| **WON'T** | explicitement hors périmètre v3 | justifié en §2.2 |

Formulation attendue : « le système **devra** + verbe d'action + résultat observable ». Une exigence sans
critère d'acceptation observable est considérée comme **non rédigée** et doit être renvoyée à son auteur.

Colonne **Origine** des tableaux d'exigences :

| Code | Signification |
|---|---|
| `PRES-n` | reprise à l'identique d'un mécanisme validé par l'usage (§5) |
| `corrigé A-n` | la v2 produit un comportement défaut, la v3 doit l'empêcher (§13.1) |
| `écart EG-n` | la v2 contredit son propre guide utilisateur (§13.2) |
| `guide` | besoin exprimé par `help.html`, jamais contesté |
| `intention` | besoin exprimé par `prompt.txt`, non couvert par la v2 |
| `nouveau` | besoin identifié par l'analyse, hors engagement de la v2 |

### 0.5 Comment lire une ligne d'exigence

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-C-02 | Le système **devra** recalculer l'intégralité du calendrier à chaque modification de la date de départ J0 | MUST | Passer J0 du 22/11 au 05/07 redate tous les secteurs, la frise et le carnet, sans changer la structure ni les durées | `PRES-01` |

### 0.6 Journal des révisions

| Version | Date | Contenu |
|---|---|---|
| 1.0 | décembre 2026 | première édition complète : §§0 à 16, 23 constats de v2 tracés (§13.1), 6 écarts d'aide (§13.2), 7 lots de livraison (§14), 10 jeux d'essai et 23 cas de recette (§15) |
| 1.1 | décembre 2026 | réalignement sur la rétro-conception **v2.6** : §7.1 réécrit — le **comptage unique** de la nuit à bord devient opposable (`RG-05`) et la double écriture `RG-01` / `RG-03`, co-cause du défaut **A31**, est abrogée (`RG-03` conservé comme identifiant abrogé) ; ajout de `RG-34`, `INV-11`, `EF-J-07`, `EF-F-10` et de l'interdit §7.5-7 ; registre §13.1 complété de **A24…A31** et statut « clos en v2.6 » pour A2, A22, A31 ; ordre de traitement §13.1 et exigences closes §14.1 recalés ; ajout de `TST-24`, `TST-25` et `FIX-11` ; compteurs réels corrigés (§6 : 23 domaines / 173 exigences, §15.3 : 31 constats, 25 cas, 11 jeux) |

Les éditions ultérieures modifiant une exigence numérotée **doivent** ajouter une ligne ici et reprendre la
traçabilité correspondante en §13 ; une exigence supprimée conserve son identifiant, marqué « abrogée ».

## 1. Vision, objectifs et indicateurs

### 1.1 Déclaration de vision

GeoVoyage reste un **planificateur de voyage chronologique, local et autonome** : l'utilisateur décide
**combien de nuits** il passe dans chaque secteur, et l'application en déduit tout le reste — dates,
transits, distances, carnet de route. Aucune donnée ne quitte la machine par défaut, aucun compte n'est
requis, et le voyage se transporte dans **un seul fichier**.

La v3 ne change pas cette promesse, elle la **rend fiable** : une donnée entrée est une donnée valide,
un fichier reçu est un fichier sûr, le mode terrain fonctionne réellement hors connexion.

### 1.2 Objectifs

| ID | Objectif | Mesure de réussite |
|---|---|---|
| OBJ-1 | **Intégrité des données** : plus aucune écriture invalide ni perte silencieuse | 0 coordonnée `NaN`, 0 clé étrangère orpheline, 0 échec de sauvegarde non signalé |
| OBJ-2 | **Confiance dans l'échange** : un fichier tiers ne peut ni corrompre ni exécuter | 0 exécution de HTML ou de script issu d'une saisie ou d'un import (jeux d'essai §15) |
| OBJ-3 | **Usage terrain réel** : le mode Voyageur sert hors connexion | consultation, carte, photos et carnet disponibles à 100 % sans réseau |
| OBJ-4 | **Correction assistée** : signaler ne suffit plus | chaque anomalie expose au moins une action corrective en un clic |
| OBJ-5 | **Alignement documentaire** | 0 écart entre le guide embarqué et le comportement réel (registre §13.2 soldé) |
| OBJ-6 | **Maintenabilité** : une règle, un seul endroit | chaque règle `RG-` implémentée par une fonction unique et testée |

### 1.3 Indicateurs de suivi

| ID | Indicateur | Référence v2 | Cible v3 |
|---|---|---|---|
| KPI-1 | Champs obligatoires contrôlés à l'écriture | 1 seul champ obligatoire dans toute l'application | 100 % des champs déclarés obligatoires |
| KPI-2 | Écritures en base non attendues ni interceptées | 39 sites d'appel | 0 |
| KPI-3 | Accès réseau non maîtrisés | 9 URL construites en dur, aucun throttle ni cache | couche d'accès unique : throttle, cache, timeout, retry |
| KPI-4 | Code mort livré | 373 lignes jamais chargées | 0 |
| KPI-5 | Éléments interactifs dotés de sémantique d'accessibilité | 0 `aria-*`, 0 `role`, 0 `alt` | 100 % (WCAG 2.1 AA, §11) |
| KPI-6 | Tests automatisés du moteur métier | aucun | ≥ 90 % des règles `RG-` couvertes |
| KPI-7 | Ouverture du carnet imprimable (30 jours, 300 spots) | non mesurée, document construit d'un bloc | < 2 s (§11) |

### 1.4 « Definition of Done » d'une fonctionnalité v3

Une fonctionnalité n'est terminée que si : (1) son ID d'exigence est cité dans le code ; (2) ses critères
d'acceptation de §15 sont joués et consignés ; (3) les règles de gestion associées sont couvertes par un
test ; (4) le guide embarqué est mis à jour **dans le même lot** — un écart guide/réalisation est un défaut,
pas une dette documentaire.


## 2. Périmètre et hypothèses

### 2.1 Dans le périmètre (PIN)

| ID | Élément | Précision |
|---|---|---|
| PIN-1 | Chaîne complète **conception → distribution → consultation → édition imprimable → archivage** | comme en v2, sans quoi la v3 régresse |
| PIN-2 | Deux modes : **Concepteur** (saisie) et **Voyageur** (consultation terrain), sur les mêmes données | identité historique du produit |
| PIN-3 | Stockage local persistant + fichier d'échange unique (`.pvi`) | sans serveur obligatoire |
| PIN-4 | Carte interactive, recherche d'adresse, calcul de distances et durées par service public | avec repli hors connexion |
| PIN-5 | Photos de spots (réduction, géolocalisation EXIF) | dans la limite de place du navigateur |
| PIN-6 | Contrôle de cohérence **et** assistant de correction | extension de la v2 (§6-Q) |
| PIN-7 | Aide intégrée, diagnostic exportable, migration des fichiers v2 | condition d'une mise à jour sans perte |
| PIN-8 | Génération d'un voyage par modèle externe puis import | contrat formalisé (§9), intention `prompt.txt` |

### 2.2 Hors périmètre (POUT) — et pourquoi

| ID | Exclu | Motif | Réévaluation |
|---|---|---|---|
| POUT-1 | Compte utilisateur, authentification, synchronisation par service | la valeur du produit est « mes données chez moi » ; une sync impose un backend et un niveau de confidentialité nouveau | si DR-05 retient l'option serveur |
| POUT-2 | Collaboration simultanée à plusieurs | découle de POUT-1, plus verrous temps réel | v4 |
| POUT-3 | Réservation, prix, disponibilité, horaires réels de transport | hors métier de l'outil ; traité par lien externe et note libre | non |
| POUT-4 | Application native iOS / Android | le web local suffit si installation et hors-ligne réels sont corrigés (§11) | après DR-01 |
| POUT-5 | Traduction complète de l'interface | coût pour un produit à usage personnel | la structure doit le permettre (ENF-L10N-01) |
| POUT-6 | Gestion de **plusieurs voyages** à la fois | vrai arbitrage : voir **DR-03**, dont la recommandation est de l'inclure en `COULD` | à trancher |
| POUT-7 | Traceurs, mesure d'audience, publicité | incompatibles avec PIN-3 et la confidentialité annoncée | non |
| POUT-8 | Partage social, affichage public d'un voyage | hors besoin exprimé | non |

### 2.3 Hypothèses et contraintes de contexte

| ID | Hypothèse / contrainte | Conséquence si fausse |
|---|---|---|
| HYP-1 | Navigateur récent (2 dernières versions majeures) | sinon dégradation en mode texte (§11) |
| HYP-2 | Voyage moyen : 5 à 20 secteurs, 7 à 30 jours, 30 à 300 spots, 0 à 40 photos | seuils de performance §11 à recalibrer |
| HYP-3 | L'usage terrain se fait sur téléphone, réseau instable ou absent | OBJ-3 devient critique |
| HYP-4 | Services publics (annuaire d'adresses, routage, tuiles) restent gratuits et accessibles, à débit limité | fournisseurs rendus substituables (§9, DR-07) |
| HYP-5 | Distribution en fichiers, y compris ouvert depuis le disque (`file://`) | imposer un serveur local change la distribution : DR-02 |
| HYP-6 | Les fichiers échangés peuvent venir d'un tiers | le traitement d'import est une frontière de confiance (OBJ-2) |
| HYP-7 | Un seul utilisateur par navigateur ; une purge de données doit rester réparable par fichier | la sauvegarde portable `CTR-06` devient bloquante |

## 3. Acteurs et personas

| ID | Acteur | Contexte d'usage | Attentes premières | Ce que la v2 ne lui donne pas |
|---|---|---|---|---|
| PER-1 | **Le Concepteur** | Bureau, écran large, 1 à 4 longues séances de préparation, réseau disponible | saisie rapide et **sûre**, vision d'ensemble, correction du parcours | aucune validation de saisie, pas d'annulation, focus perdu à chaque clic, aucune assurance qu'une sauvegarde a réussi |
| PER-2 | **Le Voyageur** | Téléphone, en déplacement, réseau faible ou payant, une main | lire la journée, aller à l'étape, fonctionner **sans réseau** | pas de géolocalisation de l'utilisateur, tuiles et bibliothèques dépendantes du réseau, alertes figées depuis le mode Concepteur |
| PER-3 | **Le Destinataire** (reçoit un `.pvi`) | Ouvre le fichier d'un tiers, souvent moins expert que l'expéditeur | ouvrir sans risque, voir exactement le voyage envoyé, comprendre ce qui manque | import destructif sans confirmation, message d'échec unique et trompeur, contenu du fichier interprété comme du HTML, aucun rapport d'import |
| PER-4 | **Le Mainteneur** (réutilise son outil des mois plus tard) | Revient sans souvenir des choix | savoir où changer une règle, retrouver un voyage antérieur | aucune version de schéma ni migration, fonctions homonymes, aucune journalisation exploitable |
| PER-5 | **L'Utilisateur d'assistance technique** (lecteur d'écran, clavier seul, vision basse) | Zoom, contraste, navigation clavier | tout atteindre au clavier, entendre le sens de chaque commande | interface dépourvue de sémantique : 0 rôle, 0 étiquette programmée, 0 fermeture par Échap |

**Règle de préséance en arbitrage** : PER-1 et PER-2 priment (cœur du produit) ; **PER-3 ne peut jamais être
perdant** — une exigence qui dégraderait la sûreté ou la fiabilité de l'import au profit du confort de saisie
est refusée (OBJ-2).

## 4. Parcours cibles

Chaque parcours est décrit **en intention** (ce que l'utilisateur veut obtenir) ; les écrans suivent en §10.
« Exceptions » = ce que la v3 doit faire quand cela se passe mal.

### CJ-1 — Créer un voyage de zéro (PER-1)

*Précondition* : aucun voyage en mémoire, ou voyage vierge explicitement demandé.

1. Nommer le voyage, choisir la **date de départ J0**, définir départ et arrivée (adresse, coordonnées ou pointage sur la carte).
2. Découper en **secteurs** selon l'ordre réel du parcours ; ordonner, nommer, colorer.
3. Ancrer les nuits : un **hébergement** par secteur avec son nombre de nuits — le calendrier se remplit.
4. Décrire les **transits** : mode, éventuellement nuit à bord, points de départ et d'arrivée personnalisés.
5. Capturer les idées **sans les dater** : spots, bons plans, photos ; regroupement automatique si le volume le justifie.
6. **Distribuer jour par jour** et ordonner les étapes ; poser des points sur un transit.
7. **Fiabiliser** : lever les anomalies une à une grâce aux corrections proposées, lancer le calcul des distances, relire en mode Voyageur.
8. **Transmettre / archiver** : carnet imprimable, puis fichier `.pvi`.

*Exceptions* : secteur sans hébergement → proposition « créer l'hébergement » ou « déclarer une nuit à bord » ;
point sans coordonnées → l'affectation à un jour est refusée avec explication ; quota de stockage saturé →
message explicite et proposition d'alléger les médias.
*Exigences* : EF-C, EF-D, EF-E, EF-F, EF-G, EF-I, EF-Q, EF-T, RG-01…RG-12.

### CJ-2 — Reprendre un voyage interrompu (PER-1, PER-4)

À l'ouverture, le dernier voyage est rechargé, sur la dernière journée consultée, avec un état de cohérence
**à jour**. La v3 affiche la date et l'heure de la dernière sauvegarde réussie et, si l'état local est plus
ancien que le dernier fichier utilisé, propose de le réimporter.
*Exigences* : EF-A-02, EF-S-03, EF-S-05, EF-T-04.

### CJ-3 — Importer un voyage généré par un modèle externe (PER-1, PER-3)

L'utilisateur ouvre le JSON ou l'archive produits par un générateur. La v3 **valide** le document contre le
contrat §9, présente un **rapport** (entités reconnues, champs ignorés, corrections automatiques, anomalies
bloquantes), puis demande confirmation **avant** de remplacer quoi que ce soit. Les identifiants non conformes
sont réécrits ; les coordonnées manquantes sont marquées à saisir.
### CJ-4 — Corriger un parcours incohérent (PER-1)

Depuis la liste des anomalies, chaque ligne donne : le contexte (jour, secteur, hébergement concerné), la
cause déduite, **une ou deux actions correctives** (rapprocher le point, changer de secteur, créer
l'hébergement, augmenter le rayon de confort, déplacer au lendemain), un lien vers l'élément fautif, et
l'annulation en un clic de l'action effectuée. Aucune anomalie ne bloque la saisie.
*Exigences* : EF-Q-03…EF-Q-07, EF-S-04, RG-26…RG-34.

### CJ-5 — Consulter sur place, sans réseau (PER-2)

Ouverture en mode Voyageur : la journée affiche les horaires de soleil, l'hébergement, les étapes numérotées
et les distances **déjà calculées**. L'utilisateur recentre la carte, demande l'itinéraire vers une étape
(liaison vers une application extérieure) et voit **où il se trouve** par rapport au parcours. Tout fonctionne
hors connexion, photos et carnet compris ; seules l'actualisation du fond de carte au-delà de la zone
préchargée et la recherche d'adresse sont annoncées comme indisponibles.
*Exigences* : EF-B-05, EF-K-04, EF-K-06, EF-O-05, ENF-OFF-01…ENF-OFF-04, RG-15.

### CJ-6 — Archiver, transférer, retrouver (PER-1, PER-3)

L'export produit un fichier autonome (données + médias), nommé d'après le voyage. Le destinataire retrouve le
voyage **sans les calculs mis en cache**, avec un bandeau indiquant que durées et tracés doivent être
recalculés. Côté émetteur, la v3 conserve un **jeu de restaurations** locales (derniers états connus) permettant
d'annuler un import destructif ou une suppression massive.
*Exigences* : CTR-01, CTR-04, EF-T-01, EF-T-06, EF-S-06, EF-S-07.

## 5. Ce que la v3 doit préserver (contrat métier)

Ces mécanismes sont validés par l'usage et par l'analyse ; la v3 **devra** les reproduire au moins aussi bien.
Une modification de l'un d'eux exige une décision écrite (§12) et une note de compatibilité (§9.4).

| ID | Mécanisme à préserver | Formulation opposable de la v3 |
|---|---|---|
| PRES-01 | **Aucune date saisie ailleurs que J0** : tout le calendrier est dérivé | le système stocke une date de départ et des nombres de nuits, et **rien d'autre** ; modifier J0 reprogramme le voyage sans jamais altérer la structure |
| PRES-02 | **Le nombre de nuits est le moteur** de la durée du voyage | la durée totale vaut dernier départ + 1 jour ; ajouter des points d'intérêt ne change jamais la durée |
| PRES-03 | **Ordre de la liste des secteurs = ordre du parcours** | réordonner un secteur décale en cascade tout ce qui suit, dates, distances, alertes et carnet |
| PRES-04 | **Transits calculés, édités par surcouche** | les liaisons obligatoires (départ→1er, secteur→secteur, dernier→arrivée) ne peuvent être supprimées ni corrompues ; l'édition écrit une exception, jamais la structure |
| PRES-05 | **Nuit à bord** : un transport de nuit ajoute des jours sans consommer les nuits d'hôtel | chaque nuit à bord ne compte **qu'une seule fois**, imputée au **départ** de la zone d'origine, jamais à l'arrivée de la zone suivante ; elle décale les secteurs suivants et dispense le secteur concerné de l'alerte « hébergement manquant », sans jamais effacer ni réduire une nuit d'hôtel (`RG-05`, `corrigé A31`) |
| PRES-06 | **Exclusivité du rattachement** : un point est soit dans une journée, soit sur un transit, soit libre | la v3 doit conserver cette invariant **y compris** après import, et le vérifier (§7 RG-21) |
| PRES-07 | **Rattachement spatial implicite par proximité** (aucun périmètre à dessiner) | le plus-proche-voisin des ancres de secteur reste le mécanisme, avec seuil **explicite** et signalé (RG-13) |
| PRES-08 | **Distance à vol d'oiseau comme socle, routage réel comme amélioration** | toute fonction reste utilisable sans réseau : le calcul précis est optionnel et son absence n'est jamais bloquante |
| PRES-09 | **Couleur de secteur comme fil conducteur** (frise, carte, liste, carnet) | la couleur est unique par secteur, accessible en contraste, et reprise partout où le secteur est mentionné |
| PRES-10 | **Palette de couleurs accessible générée automatiquement** | conservation de l'approche : grille de teintes, filtre de contraste avec le fond clair **et** sombre, écart minimal entre couleurs voisines géographiquement |
| PRES-11 | **Rendu sans état désynchronisé** : l'affichage est reconstruit à partir de la seule source de vérité | la v3 peut différer le rendu pour la performance, mais ne doit jamais conserver d'affichage non dérivé de l'état |
| PRES-12 | **Aucune sauvegarde manuelle à demander** | toute action est persistée ; l'utilisateur voit néanmoins clairement **quand** la persistance a réussi ou échoué |
| PRES-13 | **Archive d'échange autonome** (données + images dans un seul fichier, calculs exclus) | le format reste un conteneur ouvert et inspectable, sans dépendance à un service tiers |

*Exigences* : CTR-02, CTR-03, EF-T-02, EF-T-05, EF-V-03.


## 6. Exigences fonctionnelles

23 domaines, 173 exigences (au 1.1, hors exemple de §0.5). Les ID sont opposables : code, tests et guide
utilisateur doivent les citer.

### 6-A Amorçage et reprise de session

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-A-01 | Le système **devra** démarrer hors connexion en affichant le dernier voyage connu, sans aucun appel réseau obligatoire | MUST | En réseau coupé : la page s'affiche, le voyage est chargé, aucune erreur bloquante, aucune requête échouée non signalée | `corrigé A12` |
| EF-A-02 | Le système **devra** restaurer l'état de consultation du dernier usage : mode, onglet, journée active, éventuellement zoom de carte | SHOULD | Fermer sur la journée 12 en mode Voyageur, rouvrir → journée 12 en mode Voyageur | `guide` |
| EF-A-03 | Le système **devra** distinguer trois états de chargement local : absent, illisible, partiellement valide — et ne jamais écraser un état illisible sans y avoir consenti | MUST | Base corrompue : message nommant la cause, proposition d'import ou de voyage vierge, aucune réécriture automatique | `corrigé A3`, `corrigé A4` |
| EF-A-04 | Le système **ne devra** dépendre ni de l'ordre implicite de fichiers scripts, ni de la présence de noms globaux, ni d'un contrôle d'existence de fonction avant appel | MUST | Le renommage d'une fonction interne provoque une erreur de compilation ou de test, jamais un silence | `corrigé A10`, `corrigé A15` |
| EF-A-05 | Au premier lancement, le système **devra** proposer explicitement : nouveau voyage, ouverture d'un fichier, voyage d'exemple | MUST | Aucune donnée de démonstration n'arrive sans que l'utilisateur ait choisi un parcours | `nouveau` |

### 6-B Modes, onglets et frise des jours

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-B-01 | Le système **devra** offrir deux modes sur la **même** source de données, la bascule étant immédiate et sans perte de saisie en cours | MUST | Basculer pendant une édition ouverte : rien n'est perdu, rien n'est dupliqué | `guide`, `PRES-11` |
| EF-B-02 | En mode Voyageur, toute commande de modification **devra** être réellement indisponible, et pas seulement masquée | MUST | Une commande d'écriture invoquée programmatiquement en mode Voyageur est refusée et journalisée | `corrigé A16` |
| EF-B-03 | La frise **devra** présenter une pastille par jour du voyage, au minimum une, colorée par le secteur fréquenté, la journée active étant marquée sans ambiguïté | MUST | Aucun hébergement doté de nuits → une seule pastille J+0 ; 12 nuits → 13 pastilles | `guide`, `PRES-09` |
| EF-B-04 | La frise **devra** rester accessible pendant le défilement et se recentrer automatiquement sur la journée active dès qu'elle sort du champ | SHOULD | Défiler 40 jours, sélectionner le jour 37 → la pastille est visible sans recherche manuelle | `guide` |
| EF-B-05 | La navigation par jour **devra** être possible à la souris, au clavier (flèches) et au pouce, et mémoriser la journée consultée **par mode** | MUST | Le Voyageur retrouve sa journée du matin après un passage en Concepteur | `guide`, PER-2 |
| EF-B-06 | Trois espaces de travail (structure, journée, réservoir de points) **devront** être accessibles avec un résumé permanent : durée, distance, nombre d'anomalies | SHOULD | Le résumé est visible quel que soit l'onglet et se met à jour sans rechargement | `guide` |
| EF-B-07 | Le mode carte plein écran **devra** être réversible et conserver l'état de la carte (centre, zoom, journée tracée) | SHOULD | Entrer, déplacer la carte, sortir → le panneau revient avec le même cadrage | `guide`, `corrigé` (cadrage écrit, jamais relu) |
| EF-B-08 | L'état d'interface (mode, onglet, journée, plein écran) **ne devra** jamais être imposé par un fichier importé | MUST | Import d'un `.pvi` créé en mode Voyageur sur l'écran 7 : l'interface de destination garde son propre état | `corrigé` (écart écriture/lecture v2) |
| EF-B-09 | Le changement d'onglet ou de mode **ne devra** pas déclencher d'écriture en base par lui-même | SHOULD | Changer cinq fois d'onglet sans rien modifier → aucune écriture de sauvegarde dans le journal | `corrigé A14` |

### 6-C Cadrage du voyage : nom, date de départ, extrémités

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-C-01 | Le nom du voyage **devra** être modifiable à tout moment et servir de titre au carnet ainsi que de nom du fichier exporté (caractères autorisés normalisés) | MUST | Renommer après export → l'export suivant porte le nouveau nom, sans caractère interdit par le système de fichiers | `guide` |
| EF-C-02 | Le système **devra** recalculer l'intégralité du calendrier à chaque modification de la date de départ J0 | MUST | Changer J0 redate secteurs, frise et carnet, sans modifier la structure ni les durées | `PRES-01` |
| EF-C-03 | La date de départ **devra** être comprise et rendue dans le calendrier civil local, indépendamment du fuseau de la machine | MUST | Même fichier ouvert sur machine UTC-5 et UTC+8 → mêmes dates affichées pour chaque journée | `corrigé A11` |
| EF-C-04 | Une extrémité (départ ou arrivée) **ne devra** participer à un calcul de distance que si ses coordonnées sont valides ; sinon elle sera marquée « à compléter » | MUST | Extrémité sans coordonnées : distance du transit concerné annoncée comme indisponible, jamais affichée 0 km comme un résultat | `corrigé A5` |
| EF-C-05 | Chaque extrémité **devra** pouvoir être positionnée par recherche d'adresse, saisie manuelle de coordonnées ou pointage sur la carte, avec confirmation visuelle du point posé | MUST | Les trois voies produisent le même résultat et sont révocables par annulation | `guide` |
| EF-C-06 | Le remplacement ou l'effacement d'une extrémité **ne devra** laisser aucun rattachement orphelin (points, transits, ordres de passage) | MUST | Après effacement, aucun point ne référence l'ancienne extrémité ; le contrôle de cohérence ne signale rien de fantôme | `PRES-04`, `corrigé A8` |
| EF-C-07 | La durée totale du voyage **devra** rester visible et se lire comme « nombre de jours = dernier départ + 1 », nuits à bord comprises | SHOULD | Ajouter une nuit à bord dans un transit allonge la durée affichée du voyage | `guide` |

### 6-D Secteurs (étapes géographiques)

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-D-01 | La création d'un secteur **devra** exiger un nom non vide ; la description et la couleur sont optionnelles | MUST | Valider sans nom : message près du champ, focus envoyé sur celui-ci, rien n'est enregistré | `corrigé` (validations partielles), KPI-1 |
| EF-D-02 | L'ordre de la liste des secteurs **devra** être l'ordre réel du parcours ; tout réordonnancement **devra** être annulable en un clic | MUST | Inverser deux secteurs puis annuler : dates, distances et couleurs revenues à l'identique | `PRES-03` |
| EF-D-03 | Chaque secteur **devra** porter une couleur unique, choisie librement ou issue de la palette automatique, avec contraste suffisant sur fond clair **et** sur fond sombre | MUST | Aucune couleur enregistrée ne descend sous le contraste minimal fixé en ENF-A11Y-02, y compris couleur choisie par l'utilisateur (sinon avertissement) | `PRES-09`, `PRES-10` |
| EF-D-04 | Le système **devra** pouvoir redistribuer une palette complète et distincte pour tous les secteurs du voyage, en tenant compte du voisinage géographique | SHOULD | Après uniformisation, deux secteurs géographiquement proches n'ont pas deux couleurs visuellement proches | `guide`, `PRES-10` |
| EF-D-05 | La suppression d'un secteur **devra** supprimer ses hébergements, **détacher** ses points sans les détruire, être confirmée, puis être annulable | MUST | Supprimer un secteur de 6 spots : les 6 spots restent accessibles en « libre » ; après annulation, hébergements et rattachements revenus | `guide`, INV-7 |
| EF-D-06 | Chaque secteur **devra** exposer en liste : dates calculées, hébergement retenu, nombre de nuits, kilomètres, nombre de points rattachés | SHOULD | Sans ouvrir de fiche, l'utilisateur sait si un secteur est vide, et pourquoi | `guide` |
| EF-D-07 | Au-delà d'un seuil de 12 secteurs, le système **devra** avertir que la distinction des couleurs sature et proposer le regroupement ou le renommage | SHOULD | Créer 13 secteurs → avertissement non bloquant, avec bouton « uniformiser les couleurs » | `guide`, `PRES-10`, `corrigé A23` |
| EF-D-08 | Un secteur sans hébergement **devra** rester licite (traversée, nuit à bord) : signalé comme anomalie, jamais bloqué | MUST | Créer un secteur nu : le voyage reste utilisable, une alerte rouge propose de créer l'hébergement | `guide`, EF-Q |

### 6-E Hébergements (le moteur du calendrier)

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-E-01 | Un hébergement **ne devra** pouvoir être enregistré sans secteur de rattachement existant | MUST | La liste des secteurs vide (aucun secteur) bloque l'ouverture de la fiche avec une explication et un bouton « créer le secteur » | `guide` |
| EF-E-02 | Le nombre de nuits **devra** être réglable par incrémentation et par saisie directe, en entier positif ou nul ; toute modification redécale le calendrier en cascade | MUST | Passer de 3 à 4 nuits décale de +1 jour tout ce qui suit ; une valeur non entière ou négative est refusée | `PRES-02`, `guide` |
| EF-E-03 | Quand un secteur comporte plusieurs hébergements, le système **devra** désigner explicitement **l'hébergement retenu** pour les nuits et l'ancre, et l'afficher comme tel | MUST | Deux hébergements dans un secteur, nuits modifiées sur le second : le comportement et l'affichage changent, contrairement à la v2 qui ignorait le second | `corrigé A9` |
| EF-E-04 | Chaque hébergement **devra** porter un rayon de confort modifiable (50 km par défaut) utilisé par le contrôle de cohérence | MUST | Un point à 62 km d'un hébergement à rayon 50 déclenche une anomalie ; passer le rayon à 70 l'éteint | `guide`, RG-28 |
| EF-E-05 | Un hébergement sans position valide **devra** être signalé, et le secteur concerné affiché « sans ancre » plutôt que de produire des distances fausses | MUST | Aucun 0 km mensonger ; l'ancre manquante apparaît dans la liste des anomalies | `corrigé A5`, RG-13 |
| EF-E-06 | Les champs « lien de réservation » et « notes » **devront** être validés (URL http/https pour le lien) et ouverts avec cloisonnement de la navigation | MUST | Une valeur non URL est refusée à l'enregistrement ; le lien ouvert depuis un fichier importé ne peut pas exécuter de code de page | `guide`, `corrigé A1` |
| EF-E-07 | Pour chaque nuit du voyage, l'hébergement occupé **devra** être déterminable sans ambiguïté | SHOULD | La fiche d'une journée indique au plus un hébergement « où l'on dort », ou « nuit à bord », ou « non défini » | `nouveau` |
| EF-E-08 | La suppression d'un hébergement **devra** conserver les points du secteur et réévaluer l'ancre du secteur | MUST | Supprimer l'hébergement unique d'un secteur : les points restent, l'ancre bascule sur le transit ou le premier point, l'anomalie « sans hébergement » apparaît | `guide`, RG-13 |

### 6-F Transits (liaisons)

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-F-01 | Les liaisons obligatoires (départ→premier secteur, secteur→secteur consécutifs, dernier secteur→arrivée) **devront** être générées automatiquement et ne pouvoir être ni supprimées, ni doublonnées | MUST | Aucun moyen d'obtenir un parcours sans liaison entre deux secteurs adjacents | `PRES-04`, `guide` |
| EF-F-02 | L'édition d'un transit **devra** s'écrire comme une **exception** (surcouche) et non comme une modification de la structure générée | MUST | Supprimer le secteur amont fait disparaître la liaison et son exception associées, sans résidu affiché | `PRES-04`, `corrigé` (résidus d'exception) |
| EF-F-03 | La routabilité d'un mode **devra** être décidée à un **seul** endroit, appliqué identiquement au calcul, à l'affichage des durées et au carnet | MUST | Le mode « Train » a le même comportement partout : soit routé (profil route), soit annoncé comme non routé — jamais l'inverse selon l'écran | `écart EG-1` |
| EF-F-04 | Une nuit à bord **devra** ajouter des jours au voyage, ne jamais consommer les nuits d'un hébergement, **être comptée une seule fois** (au départ de la zone d'origine), et dispenser le secteur d'arrivée de l'anomalie « hébergement manquant » | MUST | Transit de nuit de 2 nuits entre deux secteurs : durée **+2 jours, pas +4** ; nuits d'hôtel inchangées ; aucune alerte rouge sur le secteur d'arrivée ; le jour suivant le train n'est jamais « hors secteur » | `PRES-05`, `guide`, `corrigé A31` |
| EF-F-05 | Un point de départ ou d'arrivée personnalisé **ne devra** pouvoir être enregistré qu'avec des coordonnées valides | MUST | Saisir un nom sans position : refus motivé ou position déduite et affichée, jamais de coordonnées nulles silencieuses | `corrigé A5` |
| EF-F-06 | Le système **devra** signaler (ou nettoyer après confirmation) les exceptions de transit dont la liaison d'origine n'existe plus | SHOULD | Après suppression d'un secteur, aucune ligne de transit fantôme dans les listes, le carnet ou le calcul de distance | `corrigé` (v2 affiche le fantôme) |
| EF-F-07 | Chaque transit **devra** exposer : mode et icône, jour d'exécution, distance et durée avec **l'origine de la valeur** (calcul route ou vol d'oiseau), points-étapes rattachés | MUST | La provenance d'une durée est lisible sans ouvrir d'autre écran ; deux valeurs de natures différentes ne se ressemblent pas | `écart EG-2`, `guide` |
| EF-F-08 | L'ordre de passage des points-étapes d'un transit **devra** être modifiable et se répercuter sur la distance et le carnet | MUST | Inverser deux étapes change la distance cumulée affichée et l'ordre numéroté du carnet | `guide` |
| EF-F-09 | Le jour d'exécution d'une liaison **devra** rester déduit du calendrier après tout réordonnancement de secteurs, sans écriture manuelle de date | SHOULD | Inverser deux secteurs : les transits suivent les nouvelles dates, aucune date n'a été saisie | `PRES-01`, `PRES-03` |
| EF-F-10 | Le système **devra** refuser à l'écriture plus d'une liaison exécutée le même jour, et **appliquer** tout seuil annoncé par le guide (points par jour, distance maximale entre secteurs) ou le retirer du guide | MUST | Poser deux liaisons le même jour : refus motivé avec proposition de décaler au lendemain ; un seuil annoncé jamais vérifié est un défaut (EF-U-02) | `corrigé A26`, `prompt.txt` |

### 6-G Points d'intérêt (spots) et sous-points

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-G-01 | Un point **ne devra** être affectable à une journée ou à un transit que s'il porte un nom non vide et des coordonnées valides | MUST | Créer un point sans position : possible, mais marqué « à situer », exclu des calculs et listé comme anomalie | `corrigé A5`, RG-13 |
| EF-G-02 | Le point **devra** porter : typologie, description, note personnelle, durée de visite, lien externe, photos | MUST | Tous les champs enregistrés, relus, exportés et réimportés à l'identique | `guide` |
| EF-G-03 | La description et les notes **devront** être rendues comme **texte**, toute mise en forme éventuelle étant produite par le moteur de rendu après assainissement, jamais par injection directe | MUST | Une valeur contenant du balisage s'affiche comme du texte lisible et ne modifie pas la page | `corrigé A1`, `corrigé A21` |
| EF-G-04 | La durée de visite **devra** être exprimée en minutes entières positives et concourir à la plage horaire calculée de la journée | MUST | 90 minutes saisies → la plage de la journée s'allonge d'autant, en tenant compte des durées de trajet | `guide`, RG-16 |
| EF-G-05 | Un sous-point **devra** être rattaché à un point parent, suivre son rattachement (jour ou transit) et rester distinct dans la carte et le carnet | MUST | Une abbaye et ses trois bâtiments : un seul marqueur parent sur la frise, trois lignes numérotées dans le carnet | `guide`, `PRES-06` |
| EF-G-06 | Le réservoir de points **devra** permettre recherche plein texte, filtres (typologie, secteur, affecté ou non, à situer) et tri | SHOULD | Retrouver en moins de trois actions un point créé il y a 200 lignes ajoutées | `guide`, PER-1 |
| EF-G-07 | La suppression d'un point **devra** retirer ses rattachements, ses occurrences dans les ordres de passage, ses occurrences sur un transit et ses photos | MUST | Après suppression, aucun vestige dans le carnet, la carte, le compteur de kilomètres ou le stockage de photos | `corrigé` (vestiges de suppression) |
| EF-G-08 | La duplication d'un point **devra** être possible, avec ou sans ses photos et ses sous-points | COULD | Dupliquer un point parent emporte, au choix, uniquement le parent ou l'arbre complet | `nouveau` |
| EF-G-09 | La fusion de deux points **devra** être possible et reporter rattachements, ordre, photos et sous-points sur le point conservé | SHOULD | Fusionner un doublon issu d'un import : une seule entité, aucun rattachement perdu | `nouveau`, CTR-03 |

### 6-H Bons plans (non programmés)

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-H-01 | Un bon plan **devra** porter un nom non vide et un type (hébergement, restauration, autre) | MUST | Enregistrement refusé sans nom, avec message à côté du champ | `corrigé A5` |
| EF-H-02 | Un bon plan sans coordonnées **devra** rester enregistré, listé « à situer » et absent de la carte | MUST | Aucune erreur de carte, aucune mention « undefined » dans les listes | `corrigé A5` |
| EF-H-03 | Un bon plan **ne devra** jamais être affectable à une journée ; il **devra** être trouvable « à proximité » de l'étape courante | MUST | Depuis la fiche d'un hébergement, liste des bons plans dans le rayon de confort | `guide` |
| EF-H-04 | La suppression d'un bon plan **ne devra** avoir aucun effet sur le parcours, les distances ou le calendrier | MUST | Supprimer 5 bons plans ne change aucune date ni aucun kilomètre | `guide` |
| EF-H-05 | Les bons plans **devront** se distinguer des points d'intérêt sur la carte, dans les listes et dans le carnet, y compris en noir et blanc | SHOULD | Le carnet imprimé porte une mention textuelle du type, pas seulement une couleur | `guide`, ENF-A11Y-03 |

### 6-I Affectations et ordonnancement des étapes

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-I-01 | L'affectation d'un point à une journée, à un transit ou au réservoir **devra** être une action explicite de l'utilisateur ; aucune affectation automatique silencieuse | MUST | L'aide à la répartition propose, l'utilisateur applique ; une proposition refusée laisse l'état inchangé | `guide`, EF-P |
| EF-I-02 | L'ordre de passage **devra** être modifiable par glisser-déposer **et** par commande clavier équivalente (déplacer avant/après) | MUST | Au clavier seul, un point peut être déplacé en tête de journée | `guide`, ENF-A11Y-01 |
| EF-I-03 | Toute modification d'ordre **devra** recalculer la distance de la journée et proposer, si l'ordre obtenu est pire qu'une permutation simple, l'ordre amélioré | SHOULD | Après un changement d'ordre, une proposition « ordre optimisé : −18 km » apparaît avec bouton Appliquer | `guide`, `intention`, RG-18 |
| EF-I-04 | L'ordre de passage **devra** être conservé par journée, stable après enregistrement, export, import et changement de mode | MUST | Un ordre défini puis réimporté revient identique, sans re-numérotation | `guide`, CTR-01 |
| EF-I-05 | L'exclusion mutuelle (un point : une journée **ou** un transit **ou** rien) **devra** être garantie à l'écriture **et** vérifiée après import | MUST | Un fichier qui tente de placer un point sur un jour et un transit : import signalé, puis correction proposée | `PRES-06`, RG-21 |
| EF-I-06 | Le retrait d'une affectation **devra** replacer le point dans le réservoir du secteur pertinent, sans perte | SHOULD | Retirer un point de la journée 7 → il reste visible dans le secteur d'origine, marqué non affecté | `guide` |
| EF-I-07 | Un même point **ne devra** pas pouvoir figurer sur deux journées distinctes ; le système devra détecter et proposer de dupliquer ou d'arbitrer | SHOULD | Doublon détecté → deux actions proposées, aucune destruction silencieuse | `corrigé` (v2 l'autorise et n'affiche que la première) |
| EF-I-08 | Les actions d'affectation **devront** pouvoir s'appliquer en lot (sélection multiple → affecter, changer de secteur, marquer non affecté) | SHOULD | Sélectionner 12 points et les affecter à la journée 9 en une action, annulable | `nouveau`, PER-1 |
| EF-I-09 | La réduction du nombre de nuits **devra** replacer les points des journées supprimées dans le réservoir et le signaler explicitement | MUST | Passer de 5 à 2 nuits : les points des jours 3 à 5 sont récupérés, avec notification chiffrée | `corrigé` (v2 les rend invisibles) |

### 6-J Moteur de calendrier

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-J-01 | Les dates et journées **ne devront** jamais être stockées : elles **devront** être dérivées de J0, des nuits et des nuits à bord, par un **unique** moteur | MUST | Le calcul d'une date de départ de secteur n'existe qu'à un seul endroit du code, appelé par toutes les vues | `PRES-01`, `corrigé A10` |
| EF-J-02 | Le moteur **devra** exposer les deux lectures inverses : « que se passe-t-il le jour *i* » et « à quel jour appartient l'entité *x* », cohérentes entre elles | MUST | Pour tout *i* et toute entité, les deux lectures se confirment mutuellement sur 100 % des journées d'un jeu d'essai | `corrigé A10` |
| EF-J-03 | Le recalcul complet du calendrier **devra** être déclenché par toute écriture structurante et se terminer avant le rendu suivant | MUST | Aucune vue n'affiche une date antérieure au changement appliqué (pas de double rendu désynchronisé) | `PRES-11` |
| EF-J-04 | Un secteur sans hébergement **devra** être traité comme une journée de passage : le parcours avance d'un jour et le secteur occupe la journée suivante | MUST | Trois secteurs sans hébergement → trois jours de transit distincts, dans l'ordre de la liste | `guide`, RG-06 |
| EF-J-05 | Un voyage minimal (nom, J0, extrémités, aucun secteur) **devra** rester ouvrable, affichable et exportable | MUST | Le carnet d'un voyage sans secteur s'imprime avec la liaison départ→arrivée | `corrigé` (robustesse) |
| EF-J-06 | Chaque journée **devra** être identifiable par son numéro relatif (J+0…J+n) **et** sa date civile, dans la frise, les listes et le carnet | MUST | Aucun affichage de « undefined » ni de numéro de jour absent, y compris pour le dernier jour | `guide`, `corrigé` (numéros de jour non définis) |
| EF-J-07 | Le moteur **devra** garantir que chaque journée du voyage est imputée à **un et un seul** secteur, et le vérifier après toute écriture structurante **comme après tout import** | MUST | Chaîne de 6 secteurs (6/3/1/1/1/1 nuits) avec un train d'une nuit entre Z0 et Z1 : Z1 démarre J+7, le voyage compte 15 journées, chacune de J+0 à J+14 porte exactement un secteur, aucune journée « hors secteur » | `corrigé A31`, INV-11, RG-34 |

### 6-K Carte et géovisualisation

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-K-01 | La carte **devra** afficher les quatre familles (liaisons, hébergements, points, bons plans) avec des symboles distincts et la couleur du secteur pour tout ce qui appartient à un secteur | MUST | Sans légende ouverte, un utilisateur distingue un hébergement d'un point d'intérêt | `guide`, `PRES-09` |
| EF-K-02 | La carte **devra** tracer **l'itinéraire de la journée sélectionnée** de façon visible, séparément de la chaîne globale du voyage | MUST | Sélectionner le jour 8 met en évidence le tracé de ce jour ; le tracé global reste en retrait | `écart EG-3` |
| EF-K-03 | Quand une géométrie de route a été calculée, le tracé **devra** suivre cette géométrie ; à défaut, le tracé par segments droits **devra** être annoncé comme approximatif | MUST | Le tracé après un calcul de distances épouse la route ; sans calcul, il reste droit et l'estampille « à vol d'oiseau » apparaît | `écart EG-3`, RG-15 |
| EF-K-04 | Depuis n'importe quelle liste, la commande « centrer » **devra** amener la carte sur l'élément et le mettre en évidence temporairement, y compris en changeant de journée si nécessaire | MUST | Centrer depuis la liste des réservoirs sur un point d'un autre jour : le jour s'ouvre et le marqueur clignote | `guide` |
| EF-K-05 | La carte **devra** permettre de définir ou corriger la position d'un élément par pointage, avec aperçu permanent du point en cours de placement | MUST | Un pointage annulé ne modifie pas la position enregistrée | `guide` |
| EF-K-06 | Chaque étape, hébergement et bon plan **devra** proposer une commande « y aller » ouvrant une **application de navigation extérieure** sur un itinéraire (et non une simple recherche de point) | MUST | Le lien produit transmet le point de départ courant et la destination, dans l'application de navigation du téléphone | `écart EG-4`, PER-2 |
| EF-K-07 | Le système **devra** proposer la position de l'utilisateur (avec consentement explicite, réversible) et l'afficher distinctement des étapes du voyage | SHOULD | Une géolocalisation refusée ou indisponible est signalée sans bloquer la consultation | `écart EG-4`, PER-2 |
| EF-K-08 | Le rayon de confort de l'hébergement retenu **devra** être matérialisé, et le survol d'un marqueur afficher un condensé lisible (nom, type, jour, horaires, distance) | SHOULD | Le rayon apparaît dès qu'un hébergement est sélectionné ; le survol ne déclenche aucun appel réseau | `guide` |
| EF-K-09 | Le fond de carte **devra** rester lisible en thème sombre et disposer d'une réserve locale permettant de consulter la zone préparée hors connexion | MUST | Hors connexion, la zone du voyage reste affichée ; seule la couverture au-delà est annoncée indisponible | `corrigé A13`, ENF-OFF-02 |

### 6-L Recherche d'adresses et qualification géographique

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-L-01 | La recherche d'adresse **devra** proposer des résultats nommés et localisables, et permettre d'enregistrer le résultat choisi en une action | MUST | Chercher « Gare de Lyon » → sélectionner → nom, adresse et coordonnées remplis | `guide` |
| EF-L-02 | Toute saisie manuelle de coordonnées **devra** être contrôlée (domaines latitude et longitude, précision, inversion probable) et refusée si invalide | MUST | 91° de latitude, ou latitude/longitude inversées plausibles : refus avec explication et proposition de correction | `corrigé A5` |
| EF-L-03 | Le système **devra** limiter la fréquence des demandes à l'annuaire d'adresses, les mettre en cache et n'envoyer aucune requête en cours de frappe | MUST | Tapez 12 caractères sans valider → aucune requête ; deux recherches identiques → une seule requête réseau | `corrigé A15` |
| EF-L-04 | En cas d'échec, de délai dépassé ou de limitation de débit du service, le système **devra** expliquer le cas et proposer le pointage manuel | MUST | Service indisponible : message « annuaire indisponible, placez le point sur la carte », sans erreur muette | `corrigé A15` |
| EF-L-05 | Une recherche ne doit jamais remplacer une position déjà validée sans confirmation visible | SHOULD | Un résultat sélectionné par erreur est annulable et la position précédente restaurée | `nouveau` |
| EF-L-06 | Les coordonnées obtenues **devront** être conservées avec une précision annoncée (nombre de décimales) et un moyen de les revérifier | COULD | La fiche d'un point indique d'où vient sa position (recherche, carte, import, saisie) | `nouveau` |

### 6-M Distances, durées et cache de calcul

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-M-01 | La distance **à vol d'oiseau** **devra** rester le socle : calculable sans réseau, pour tous les modes, instantanée | MUST | Réseau coupé : tous les kilomètres restent affichés, aucune liste vide | `PRES-08` |
| EF-M-02 | La décision « ce mode est routable ou non » **devra** vivre dans **une seule** table, consultée par le calcul, l'affichage et le carnet | MUST | Ajouter un mode (ex. « Moto ») ne demande de toucher qu'une seule définition de données | `écart EG-1`, OBJ-6, RG-14 |
| EF-M-03 | Le calcul précis **devra** rester à la demande de l'utilisateur, avec estimation annoncée **avant** lancement (nombre de trajets, durée probable) et progression pendant l'exécution | MUST | Avant de lancer : « 34 trajets, environ 2 minutes » ; pendant : barre et compteur ; fin : récapitulatif | `guide`, `corrigé A6` |
| EF-M-04 | Le système **devra** tenir compte des limites du service de calcul : intervalle minimal entre demandes, regroupement, délai dépassé, tentatives bornées, annulation propre | MUST | Annuler en cours de calcul : plus aucune requête partielle ne s'exécute après l'annulation | `corrigé A6` |
| EF-M-05 | Chaque résultat **devra** être mis en cache sous l'empreinte exacte du trajet (mode, profil, suite de coordonnées) et réutilisé tant que l'empreinte ne change pas | MUST | Deux calculs successifs sans changement de parcours : aucune requête réseau la seconde fois | `guide`, `corrigé A6`, RG-17 |
| EF-M-06 | Toute valeur affichée **devra** porter sa provenance (calcul route, vol d'oiseau, valeur en cache datée) et, en cas d'incertitude, une indication textuelle | MUST | Un trajet non routable (avion) n'apparaît jamais comme une durée routière ; le mode de calcul est lisible | `écart EG-2`, RG-15 |
| EF-M-07 | Le total de kilomètres **devra** agréger transits, journées et points posés sur un transit, sans double comptage ni omission | MUST | Le total du résumé, celui de la frise et celui du carnet sont identiques au kilomètre près | `guide`, `corrigé A18`, RG-20 |
| EF-M-08 | Le cache de calcul **devra** pouvoir être vidé par l'utilisateur, avec annonce de la place récupérée | SHOULD | Vider le cache : les valeurs redeviennent « à calculer », le voyage n'est pas altéré | `nouveau` |
| EF-M-09 | Le profil de calcul **devra** correspondre au mode choisi, y compris pour les modes doux, et être nommé dans le résultat | COULD | Un trajet « Vélo » est calculé avec le profil cyclable, et l'affiche | `intention`, RG-14 |

### 6-N Temps astronomiques (lever, coucher, crépuscule)

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-N-01 | Le système **devra** calculer heure de lever, heure de coucher et crépuscule civil du jour considéré, pour n'importe quelle position sur la planète, **sans trou ni décalage d'un jour** | MUST | Aucun jour de l'année, aucune latitude du jeu d'essai ne produisent une valeur vide ; les dates limites (31 décembre, 1er janvier) sont justes | `corrigé A11` (temps universel) |
| EF-N-02 | Ces horaires **devront** être visibles dans les trois contextes : fiche de la journée en mode Concepteur, fiche du jour en mode Voyageur, ligne d'en-tête du carnet | MUST | Les trois affichages donnent les mêmes heures pour le même jour et le même lieu | `guide` |
| EF-N-03 | Quand le calcul n'est pas possible (position absente), la mention **« non calculable »** **devra** s'afficher à la place des horaires | MUST | Aucune case vide, aucun « undefined » dans les trois contextes | `corrigé` (valeurs non définies rendues telles quelles) |
| EF-N-04 | Les horaires **devront** être affichés dans le fuseau horaire du **lieu** visité lorsque celui-ci est déterminable, avec mention du fuseau ; à défaut, fuseau de l'appareil annoncé | SHOULD | Un voyage au Japon affiche des heures JST, avec la mention du fuseau | `nouveau`, PER-2 |
| EF-N-05 | Le calcul **devra** être local, déterministe et comparé à des éphémérides de référence dans les tests | MUST | L'écart maximal admis avec la référence est de 2 minutes sur le jeu d'essai FIX-07 | `nouveau`, KPI-6 |

### 6-O Photos et médias

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-O-01 | L'ajout de photos à un point **devra** accepter plusieurs fichiers à la fois, après réduction locale (côté appareil de l'utilisateur) à une dimension maximale annoncée (1600 px par défaut) et une qualité réglable | MUST | Une photo de 12 Mpx est stockée réduite, avec l'annonce de la place gagnée | `guide`, `intention` |
| EF-O-02 | Un échec d'enregistrement de photo **devra** être signalé, non destructif, et accompagné d'une action (alléger, supprimer d'autres médias, exporter) | MUST | Quota saturé : aucune photo « perdue silencieusement », le compteur de place reste juste | `corrigé A4`, `corrigé A17` |
| EF-O-03 | Les photos **devront** s'afficher dans l'orientation de prise de vue (métadonnées d'orientation respectées) | SHOULD | Une photo prise en portrait s'affiche en portrait, avant comme après enregistrement | `corrigé` (métadonnées lues partiellement) |
| EF-O-04 | La commande « utiliser la position de la photo » **devra** proposer une position uniquement si une coordonnées de prise de vue est réellement présente, et la faire confirmer | MUST | Photo sans métadonnée de position : message explicite, aucune position à zéro enregistrée | `écart EG-5`, `corrigé A5` |
| EF-O-05 | Les photos **devront** être consultables hors connexion, en vignette dans les listes et en grand dans un visualiseur **réellement branché** sur la commande d'ouverture | MUST | Cliquer sur une vignette en mode Voyageur hors connexion ouvre l'image | `corrigé A12`, ENF-OFF-03 |
| EF-O-06 | Le système **devra** indiquer la place occupée par les médias du voyage et permettre la suppression unitaire ou groupée avec libération effective | SHOULD | Supprimer 10 photos fait baisser le compteur de place de la valeur annoncée | `nouveau` |
| EF-O-07 | Si une archive dépasse la limite de fabrication, l'export **devra** indiquer ce qui est écarté et proposer une variante sans médias | MUST | Aucun export tronqué silencieux ; l'utilisateur choisit « avec ou sans photos » | `corrigé` (v2 retire les images en dernier recours sans le dire) |
| EF-O-08 | L'utilisateur **devra** être informé que les coordonnées de prise de vue peuvent être conservées et transmises dans l'archive | COULD | Une case d'information, ou une option « retirer les coordonnées des photos exportées » | `nouveau`, ENF-PRIV-02 |

### 6-P Aide à la répartition (regroupement de points)

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-P-01 | Au-delà d'un seuil de points non affectés dans un même secteur (30 par défaut), le système **devra** proposer un regroupement automatique par proximité, sans jamais l'appliquer seul | MUST | 40 points libres dans un secteur : une proposition apparaît, avec le détail des futurs groupes avant application | `guide`, EF-I-01 |
| EF-P-02 | Le regroupement **devra** rester réversible en bloc (dissoudre) et créer des groupes qui se comportent comme de simples points | MUST | Un groupe est ordonnable sur une journée, affectable à un secteur, supprimable sans perdre ses membres | `guide` |
| EF-P-03 | Le renommage d'un groupe **devra** se faire dans une fenêtre de saisie de l'interface, et non par une boîte native du navigateur | MUST | Aucun usage de boîte système pour saisir une donnée métier | `corrigé` (saisies par `prompt`) |
| EF-P-04 | Tout nouveau point non affecté **devra** rejoindre le groupe le plus proche s'il en est à portée, sinon créer un nouveau groupe | MUST | Ajouter un point à 300 m d'un groupe : il y est rattaché et notifié | `guide` |
| EF-P-05 | La composition d'un groupe **devra** être consultable, modifiable (sortir un point), et le groupe doit pouvoir être scindé | SHOULD | Sortir un membre laisse le groupe cohérent et le membre disponible dans le réservoir | `guide` |

### 6-Q Contrôle de cohérence et assistant de correction

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-Q-01 | Le système **devra** contrôler en permanence les neuf familles de règles du §7 (RG-26…RG-34), sans jamais bloquer la saisie | MUST | Aucune anomalie n'empêche d'enregistrer ; le résumé affiche le nombre d'anomalies par gravité | `guide` |
| EF-Q-02 | Le résultat du contrôle **devra** être recalculé après toute modification structurante et après tout import, jamais figé à l'ouverture | MUST | Créer un secteur sans hébergement met le compteur à jour immédiatement, dans les deux modes | `corrigé` (alertes figées en mode Voyageur) |
| EF-Q-03 | Chaque anomalie **devra** porter : gravité, type, entité concernée, contexte (jour, secteur, hébergement) et cause déduite | MUST | Lire la liste sans ouvrir les fiches permet de comprendre quoi corriger et où | `guide` |
| EF-Q-04 | Chaque anomalie **devra** proposer au moins une action corrective en un clic, adaptée au cas (changer de secteur, créer l'hébergement, augmenter le rayon, déplacer au lendemain, rattacher) | MUST | 100 % des types d'anomalies exposent une action ; aucune ligne « à corriger manuellement » sans bouton | OBJ-4, `nouveau` |
| EF-Q-05 | Toute action corrective **devra** être annulable et faire apparaître le résultat attendu dans la liste | MUST | Appliquer puis annuler une correction ramène l'anomalie, à l'identique | `nouveau` |
| EF-Q-06 | Le système **devra** permettre de corriger en lot (« appliquer toutes les corrections sûres ») avec rapport détaillé et annulation globale | SHOULD | Un lot de 14 corrections s'annule en une seule action | `nouveau`, PER-1 |
| EF-Q-07 | Une anomalie **devra** pouvoir être mise de côté avec un motif, rester visible dans une liste « ignorées » et être réactivable | COULD | Ignorer « hors secteur » pour un point voulu : la ligne disparaît du compteur, reste retrouvable | `nouveau` |
| EF-Q-08 | Le même jeu d'anomalies **devra** être présenté en mode Concepteur et en mode Voyageur | MUST | Passer d'un mode à l'autre ne change ni le nombre ni le contenu des alertes | `corrigé A16` |
| EF-Q-09 | Les seuils utilisés (rayon de confort, saturation de couleurs, distance maximale d'un jour) **devront** être paramétrables au niveau du voyage | SHOULD | Modifier le rayon global à 30 km requalifie les anomalies concernées | `guide` |

### 6-R Carnet de route et édition imprimable

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-R-01 | Le carnet **devra** contenir : titre du voyage, synthèse (durée, distance, secteurs), liste des hébergements, liste des points d'intérêt, sections journalières, conseils pratiques | MUST | Les six rubriques sont présentes, y compris pour un voyage partiel | `guide` |
| EF-R-02 | Le carnet **devra** s'ouvrir comme document autonome en moins de 2 secondes sur le jeu d'essai de référence (30 jours, 300 points) | MUST | Mesure consignée dans la recette TST-19 | OBJ-6, KPI-7 |
| EF-R-03 | Le contenu du carnet **devra** être produit par le **même** moteur que l'affichage écran : même calendrier, mêmes distances, mêmes totaux | MUST | Aucun écart entre « 2 314 km » à l'écran et le total du carnet | `corrigé A19`, OBJ-6 |
| EF-R-04 | Les horaires estimés de chaque journée **devront** être cohérents avec les heures de départ, durées de trajet et durées de visite ; aucune heure aberrante ou inversée | MUST | Une étape de 8 h saisie en minutes produit +8 h, jamais +480 h ; aucune heure `NaN` | `corrigé` (heures du carnet) |
| EF-R-05 | Toute valeur indisponible **devra** être typographiée « — » et non 0, vide ou « undefined » | MUST | Voyage sans calcul de distances effectué : le carnet affiche « — » et la mention « à calculer » | `corrigé A5`, `écart EG-2` |
| EF-R-06 | L'édition imprimée **devra** rester compréhensible en noir et blanc (couleurs redondantes avec du texte) et tenir sur une seule colonne | SHOULD | Impression monochrome : chaque section est identifiable sans la couleur | ENF-A11Y-03 |
| EF-R-07 | Le carnet **devra** pouvoir être enregistré comme fichier autonome pour consultation différée hors connexion | SHOULD | Le fichier enregistré s'ouvre sans réseau et sans l'application | `nouveau`, PER-2 |

### 6-S Persistance, historique et annulation

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-S-01 | Toute action **devra** être persistée automatiquement, sans bouton « enregistrer » à demander | MUST | Fermer l'onglet après une modification : la reprise la retrouve | `PRES-12`, `guide` |
| EF-S-02 | Toute écriture en stockage **devra** être attendue jusqu'à son terme et ses erreurs interceptées ; l'état en mémoire reste utilisable en cas d'échec | MUST | Simuler un quota saturé : aucune promesse non tenue, aucune perte de la modification en cours | `corrigé A4` |
| EF-S-03 | Un indicateur permanent **devra** distinguer : enregistré à HH:MM · en cours · échec avec action « réessayer » | MUST | L'utilisateur peut toujours répondre « mes dernières modifications sont-elles sauvées ? » | `corrigé A4`, CJ-2 |
| EF-S-04 | Le système **devra** offrir l'annulation et le rétablissement des 50 dernières actions, au clavier et par commande visible, pendant toute la session | MUST | Annuler une suppression de secteur, un réordonnancement et un changement de J0, dans l'ordre inverse | `nouveau`, PER-1 |
| EF-S-05 | Un journal local horodaté des 200 derniers événements (actions, échecs d'écriture, échecs réseau) **devra** être consultable et exportable | SHOULD | Reproduire un comportement douteux puis lire le journal : la cause est identifiable | `nouveau`, PER-4 |
| EF-S-06 | Le système **devra** conserver les 5 derniers états sains (points de restauration) et permettre d'y revenir avec rapport de la différence | SHOULD | Revenir au point de restauration précédent après un import destructif | `nouveau`, CJ-6 |
| EF-S-07 | Toute suppression massive **devra** être précédée d'une confirmation nommant ce qui sera perdu (points, hébergements, photos, place libérée) | MUST | Vider le voyage : la confirmation énumère « 12 secteurs, 148 points, 23 photos » | `corrigé A3` |
| EF-S-08 | Le système **devra** détecter une pression sur le quota de stockage et inciter à l'export, avant toute écriture perdue | SHOULD | Approche de la limite : avertissement unique avec bouton « exporter maintenant » | `corrigé A4` |

### 6-T Import, export et compatibilité

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-T-01 | L'export **devra** produire un fichier d'archive **versionné** (version de schéma, date, application, identifiant du voyage) contenant données et médias | MUST | Ouvrir l'archive avec un outil d'archivage : les fichiers internes sont nommés et lisibles | `PRES-13`, `corrigé` (absence de version) |
| EF-T-02 | L'import **devra** accepter : archive v3, archive v2, document JSON nu, et texte JSON collé | MUST | Les quatre voies ouvrent le même voyage de test | `corrigé A2`, `corrigé A22` |
| EF-T-03 | Aucune écriture **ne devra** précéder la validation complète du document, la présentation du rapport et la confirmation explicite de l'utilisateur | MUST | Import refusé ou abandonné : l'état précédent est intact, à l'octet près | `corrigé A3` |
| EF-T-04 | Le système **devra** détecter la version de schéma du document et appliquer une **migration déterministe**, avec rapport des transformations effectuées | MUST | Un fichier v2 importé en v3 est transformé selon la table §8.4, et le rapport liste chaque transformation | `nouveau`, PER-4 |
| EF-T-05 | Une entité invalide **devra** pouvoir être écartée et listée sans empêcher l'import du reste ; un document structurellement invalide **devra** être refusé en bloc, avec la raison | MUST | 3 points sur 150 sans coordonnées : 147 importés, 3 listés « à situer » ; JSON incomplet : refus motivé | `corrigé A22` |
| EF-T-06 | Le cache de calculs **ne devra** jamais être exporté ; après import, un bandeau **devra** annoncer « durées et tracés à recalculer » | MUST | Aucun résultat de calcul présent dans l'archive ; bandeau visible à l'ouverture d'un fichier importé | `PRES-13`, `corrigé A7`, RG-17 |
| EF-T-07 | Les identifiants non conformes au format interne **devront** être réécrits, et la table de correspondance conservée pendant la session | MUST | Un import contenant « zone-paris » produit un identifiant valide, et les rattachements suivent | `corrigé A8`, RG-25 |
| EF-T-08 | L'export **sans médias** et le retour de ce même fichier **devront** être pris en charge | MUST | Un aller-retour sans photos conserve la liste des points avec la mention « photo non incluse » | `nouveau` |
| EF-T-09 | L'aller-retour export → import **devra** être idempotent (aucune dérive de dates, ordres, couleurs, rattachements) | MUST | Trois allers-retours successifs produisent un document équivalent au premier | OBJ-1, TST-13 |
| EF-T-10 | L'import **devra** pouvoir se faire en mode **fusion** (ajouter les points d'un fichier au voyage courant) plutôt que remplacement | COULD | Importer un voyage généré par modèle dans le voyage en cours, en choisissant les points à conserver | `intention`, DR-03 |

### 6-U Aide, accompagnement et diagnostic

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-U-01 | L'aide **devra** être accessible depuis n'importe quel écran, chargée sans réseau, fermable par la touche Échap et par un bouton nommé | MUST | Hors connexion, ouvrir l'aide puis la fermer au clavier | `guide`, `corrigé A12` |
| EF-U-02 | Le contenu de l'aide **devra** être vérifié contre le comportement réel à chaque livraison (registre d'alignement du §13.2) | MUST | Aucun point de contrôle en échec au moment de la publication | OBJ-5 |
| EF-U-03 | Le premier lancement **devra** proposer un parcours guidé en 5 étapes maximum, réversible et rejouable | SHOULD | Terminer le parcours guidé laisse un voyage vierge utilisable ; « rejouer la visite » est disponible | `nouveau` |
| EF-U-04 | Chaque commande représentée par une icône **devra** porter un nom accessible et une infobulle utile | MUST | Un lecteur d'écran énonce une action (« Supprimer le secteur Bordeaux »), pas un pictogramme | `corrigé A20`, ENF-A11Y-01 |
| EF-U-05 | Un **diagnostic** exportable en un fichier **devra** regrouper : versions de l'application et du schéma, place utilisée, nombre d'entités, anomalies, extraits du journal | SHOULD | Le fichier est prévisualisable avant envoi et ne contient aucune donnée masquée à l'insu de l'utilisateur | `nouveau`, PER-4 |
| EF-U-06 | Tout message d'erreur **devra** nommer la cause probable et proposer une action ; les formulations générales vagues sont proscrites | MUST | Aucun message du type « Fichier invalide » sans détail ; chaque message est référencé par un code | `corrigé A22` |

### 6-V Sûreté de fonctionnement et confidentialité

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-V-01 | Aucune donnée saisie, importée ou reçue **ne devra** être interprétée comme du code ou du balisage : le rendu passe par des sorties échappées ou construite en nœuds de texte | MUST | Le jeu d'essai FIX-05 (contenu piégé) ne modifie ni la page, ni le carnet, ni les infobulles de carte | `corrigé A1`, `corrigé A21` |
| EF-V-02 | Les liens externes **devront** être limités aux schémas http et https, ouverts dans un contexte cloisonné, et annoncés comme quittant l'application | MUST | Un lien `javascript:` est refusé à l'enregistrement et neutralisé à l'affichage | `corrigé A1` |
| EF-V-03 | Un document importé **devra** être traité comme non fiable : tailles maximales, nombre maximal d'entités, champs inconnus ignorés et listés | MUST | Un fichier de 200 Mo ou 100 000 points est refusé avec message explicite, sans geler l'interface | OBJ-2, `corrigé A22` |
| EF-V-04 | Le partage de données **devra** rester un choix explicite et réversible ; aucune lecture automatique du presse-papiers au démarrage | MUST | Au chargement, le presse-papiers n'est jamais consulté sans demande ; l'autorisation est révocable | `corrigé`, ENF-PRIV-01 |
| EF-V-05 | Toutes les bibliothèques et ressources nécessaires **devront** être livrées avec l'application, avec version épinglée et empreinte vérifiée ; aucun chargement non nécessaire au démarrage | MUST | L'application fonctionne sans aucun domaine tiers joignable ; la liste des domaines contactés est publiée | `corrigé A12`, ENF-OFF-01 |
| EF-V-06 | Les seuls appels réseau **devront** être ceux d'une liste blanche documentée (fond de carte, annuaire d'adresses, calcul d'itinéraire), avec finalité annoncée à l'utilisateur | MUST | Aucune requête non listée dans le journal réseau pendant une session complète | ENF-PRIV-01 |
| EF-V-07 | Une politique de sécurité restrictive **devra** être déclarée et testée (aucun script externe non déclaré, aucune injection de style) | SHOULD | Toute tentative d'exécution de script issu d'un contenu de données est bloquée et remontée dans le diagnostic | `nouveau` |

### 6-W Accessibilité et préparation à la multi-langue

| ID | Exigence | Prio | Critère d'acceptation | Origine |
|---|---|---|---|---|
| EF-W-01 | Toute fonction **devra** être atteignable au clavier, avec ordre de tabulation logique, focus visible et absence de piège de focus | MUST | Parcourir la création complète d'un secteur sans souris | `corrigé A20` (0 commande accessible nommée en v2) |
| EF-W-02 | Le focus **ne devra** jamais être perdu après un rafraîchissement d'affichage ; s'il doit bouger, le nouvel emplacement est annoncé | MUST | Saisir trois champs d'affilée dans une fiche sans que le curseur saute | `corrigé A14` |
| EF-W-03 | Chaque fenêtre de dialogue **devra** être annoncée (rôle, titre), piéger le focus, se fermer par Échap et rendre le focus à l'élément d'origine | MUST | Ouvrir, valider, fermer trois dialogues au clavier seul | `corrigé A20` |
| EF-W-04 | Les couleurs porteuses de sens **devront** être doublées par un indice textuel et respecter les contrastes minimaux (§11 ENF-A11Y-02) | MUST | Une frise et une carte compréhensibles en simulation de deutéranopie et en niveaux de gris | `PRES-10`, preuves `DOC_REVERSE.md` |
| EF-W-05 | Le thème **devra** suivre le réglage système par défaut avec bascule manuelle mémorisée, et respecter la préférence de mouvement réduit | SHOULD | Changer le thème du système avant l'ouverture change le thème de l'application | `guide` |
| EF-W-06 | Tous les textes de l'interface **devront** être adressés par clé depuis un fichier de vocabulaire, sans chaîne collée dans la logique | SHOULD | Une nouvelle langue se traduit sans toucher au moteur métier | POUT-5, OBJ-6 |
| EF-W-07 | La langue du document **devra** être déclarée, et les dates, nombres et unités formatés selon la locale du navigateur | MUST | Un appareil réglé sur une autre locale affiche des dates et distances compréhensibles pour lui | `corrigé` |

## 7. Règles de gestion

Les règles sont exprimées en pseudo-formules **indépendantes du langage**. Elles constituent le contrat du
moteur métier : une seule implémentation, un jeu d'essai par règle (KPI-6, §15).

Notations : `J0` = date de départ ; `Z[i]` = i-ème secteur dans l'ordre de la liste ; `nuits(Z)` = nuits de
l'hébergement retenu du secteur ; `L_i` = **liaison exécutée pour quitter** `Z[i]` (donc `Z[i]` → `Z[i+1]`) ;
`nab(L)` = nuits à bord de la liaison `L` (0 si transit de jour) ; `journee(x)` = index de journée
(0 = jour de départ). Une liaison est **nommée par sa zone d'origine** : `L_{i-1}` est la liaison qui
**arrive** dans `Z[i]`.

### 7.1 Construction du calendrier (RG-01…RG-12)

```
RG-01  arrivée(Z[0])            = J0 + nab(liaison d'accès à Z[0])
       arrivée(Z[i>0])          = départ(Z[i-1]) + nab(L_{i-1})
                                  # un transit de jour (nab = 0) n'ajoute ni ne retranche de journée :
                                  # on est arrivé le jour même où l'on est reparti
RG-02  départ(Z[i])             = arrivée(Z[i]) + max(1, nuits(Z[i]))
                                  # une nuit à bord ne RETRANCHE jamais une nuit d'hôtel (PRES-05, EF-F-04)
RG-03  abrogée (v1.1) — seuil plancher « départ = arrivée si nuit à bord >= nuits » : substituait les nuits
       à bord aux nuits d'hôtel (contraire de PRES-05 et EF-F-04) et écrivait une seconde fois la règle de
       RG-02 ; l'ambiguïté des deux écritures est la co-cause du défaut A31. Identifiant réservé, ne doit
       pas être réemployé.
RG-04  durée_voyage             = (départ(Z[dernier]) + 1 jour) - J0        # en jours, J+0 compris
                                  la nuit à bord de la liaison de RETOUR n'ajoute pas de journée :
                                  le voyage s'arrête au jour où l'on remonte à bord
RG-05  comptage unique d'une nuit à bord : nab(L_i) n'entre dans le calendrier qu'au titre du DÉPART de
       Z[i], zone d'origine de la liaison ; la zone d'arrivée ne l'additionne jamais une seconde fois.
       exécution(L_i)           = départ(Z[i])
       réveil après L_i         = départ(Z[i]) + nab(L_i) = arrivée(Z[i+1])
       nuits_imputées(Z[i])     = nab(L_{i-1}) + nab(L_i)
                                  # champ d'AFFICHAGE et de dispense d'anomalie (RG-22),
                                  # jamais un incrément de date
RG-06  secteur sans hébergement : nuits = 0 -> max(1, nuits) = 1 (RG-02) ; le secteur occupe une seule
       journée, celle du lendemain de son arrivée (journée de passage, EF-J-04), et décale d'autant tous
       les secteurs suivants. Écart assumé avec la v2.6, où un secteur à 0 nuit ne règne sur aucune
       journée de la frise (il n'avance pas le calendrier)
RG-07  ancre(Z[i])              = position(hébergement_retenu(Z[i]))
                                 sinon position(premier_point(Z[i]))
                                 sinon "secteur sans ancre" (aucune valeur par défaut)
RG-08  journées(Z[i])           = [arrivée(Z[i]) .. départ(Z[i])]
       jour partagé             : lorsque départ(Z[i-1]) = arrivée(Z[i]) (transit de jour), la journée est
                                  imputée au secteur SORTANT Z[i-1] ; Z[i] l'affiche comme « jour d'arrivée »
RG-09  journées du voyage       = J0 .. départ(Z[dernier])          # J+0 .. J+n
                                  chaque j de 0..n est imputé à un et un seul secteur (INV-11, RG-34)
RG-10  date(j)                  = J0 + j jours, en calendrier civil local
RG-11  plage(j)                 = départ_effectif(j) .. (départ_effectif(j)
                                 + durées_transit(j) + durées_visite(j))
RG-12  ordre_initial(j)         = ordre d'ajout des points à la journée, inchangé
                                 tant que l'utilisateur ne déplace rien
```

Quatre conséquences opposables :

1. la durée du voyage ne dépend **jamais** du nombre de points d'intérêt (RG-04, `PRES-02`) ;
2. changer `J0` ne touche aucune donnée structurelle (RG-10, `PRES-01`) ;
3. **une nuit à bord est comptée une seule fois**, au départ de sa zone d'origine : elle ne se substitue à
   aucune nuit d'hôtel, ne se retranche d'aucune d'elles, et ne décale jamais deux fois le calendrier
   (RG-02, RG-05, `PRES-05`, `corrigé A31`) ;
4. le calendrier est **dense** : aucune journée ne reste sans secteur et aucune n'en porte deux
   (RG-08, RG-09, `INV-11`, `RG-34`, `EF-J-07`).

Le passage de `+1 jour` par transit (v1.0, `RG-01`) à `+ nab` (v1.1) est **volontaire** : la convention du
jour partagé est la seule qui rende un aller-retour export → import idempotent (`EF-T-09`) et qui n'invente
aucun jour à la migration (`§8.4`).

### 7.2 Géographie, routage et valeurs affichées (RG-13…RG-20)

```
RG-13  secteur(p) = argmin_sur_ancres(distance(p, ancre)) sous condition
                    distance(p, ancre) <= rayon_confort(ancre)   [50 km par défaut]
                    égalité parfaite -> plus petit index de secteur, mention "à départager"
                    hors rayon        -> "hors secteur" (anomalie RG-28), rattachement conservé
RG-14  routabilité(mode) : voir table 7.2.1 (source unique pour calcul, affichage, carnet)
RG-15  valeur_affichée = cache[empreinte] si présente
                        sinon calcul si l'utilisateur l'a demandé
                        sinon distance à vol d'oiseau
       mention obligatoire : "calculée" | "estimée (vol d'oiseau)" | "à calculer"
RG-16  lever/coucher/crépuscule = calcul local pour (ancre de la journée, date de la journée)
       position absente -> "non calculable"     date absente -> jour courant
RG-17  empreinte = empreinte_de(profil, suite_ordonnée_de(lat,lon arrondis à 1e-4), version_service)
       aucune date d'expiration ; invalidation uniquement par changement d'empreinte
       le cache n'est jamais exporté ni importé
RG-18  distance(journée j) = ancre -> p1 -> p2 -> ... -> pN -> ancre   (N points ordonnés)
       N = 1 -> 0 (aller simple non compté) ; points sans position exclus et comptés à part
RG-19  distance(transit) = départ_effectif -> points-étapes ordonnés -> arrivée_effective,
       départ/arrivée = points personnalisés si définis, sinon ancres des secteurs
RG-20  total_km = Σ distance(transit) + Σ distance(journée)
       sans double comptage : le trajet "ancre -> premier point" appartient à la journée,
       jamais au transit
```

#### 7.2.1 Table de routabilité (source unique — remplace les deux portails divergents de la v2)

| Mode | Profil de calcul | Distance à vol d'oiseau | Durée routière | Tracé sur la carte | Mention obligatoire |
|---|---|---|---|---|---|
| Voiture | route | oui | oui | géométrie de route | — |
| Autocar / Bus | route | oui | oui | géométrie de route | « durée indicative (profil routier) » |
| Vélo | cyclable | oui | oui | géométrie de route | — |
| À pied | pédestre | oui | oui | géométrie de route | — |
| Train | **aucun** | oui | **non** | segments droits | « distance à vol d'oiseau, durée non calculée » |
| Bateau | **aucun** | oui | **non** | segments droits | idem |
| Avion | **aucun** | oui | **non** | segments droits | idem |
| Transports en commun | transport en commun (si service disponible) | oui | conditionnelle | segments droits sinon | « selon service disponible » |

Interdit en v3 (anti-régression `écart EG-1`) : qu'une vue présente une durée calculée pour un mode que le
moteur refuse de router, ou l'inverse. La table est **déclarative** et testée (TST-08).

### 7.3 Affectations, ordres et identifiants (RG-21…RG-25)

```
RG-21  un point appartient à : une journée  OU  un transit  OU  rien   (exclusion stricte)
       un sous-point hérite du rattachement de son parent ; un parent peut être sur un transit
       et ses sous-points répartis sur des journées -> interdit, anomalie RG-32
RG-22  aucun hébergement retenu dans Z[i]  ET  nuits_imputées(Z[i]) = 0  -> anomalie "hébergement
       manquant" pour Z[i] ; nuits_imputées(Z[i]) > 0 la dispense (RG-05)
       la dispense n'efface et ne réduit AUCUNE nuit d'hôtel (RG-02) : elle ne concerne que l'anomalie
RG-23  numérotation : parent = numéro d'ordre ; sous-points = "ordre.lettre" dans l'ordre
       d'enregistrement ; un sous-point affecté seul garde son numéro avec mention
       "(parent : n)"
RG-24  nouveau point libre -> secteur selon RG-13 ; hors rayon -> réservoir "non affecté"
       avec proposition du secteur le plus proche (action en un clic)
RG-25  identifiant interne : 13 caractères alphanumériques minuscules, unique dans le voyage,
       non réutilisé après suppression pendant la session
       import : identifiant absent -> attribué ; non conforme -> réécrit et consigné (EF-T-07)
```

### 7.4 Anomalies de cohérence (RG-26…RG-34)

Trois gravités : **bloquante** (rouge, le résultat est faux), **à vérifier** (orange, le résultat est
doutant), **information** (bleue, marge de progression). Chaque ligne **doit** exposer au moins une action
corrective (EF-Q-04).

| ID | Anomalie | Gravité | Déclencheur exact | Corrections proposées en un clic |
|---|---|---|---|---|
| RG-26 | Secteur sans hébergement | bloquante | aucun hébergement retenu **et** `nuits_imputées(Z[i]) = 0` (RG-22) | créer l'hébergement · déclarer une nuit à bord · supprimer le secteur |
| RG-27 | Hébergement à zéro nuit | à vérifier | `nuits = 0` sur un secteur qui en attend au moins une | régler les nuits · basculer le secteur en passage · supprimer l'hébergement |
| RG-28 | Point hors secteur | à vérifier | `distance(p, ancre) > rayon_confort` (RG-13) | rattacher au secteur le plus proche · augmenter le rayon · créer un secteur |
| RG-29 | Point sans position | bloquante | coordonnées absentes ou hors domaine | rechercher l'adresse · pointer sur la carte · garder non affecté |
| RG-30 | Transit sans position d'extrémité | bloquante | ancre ou extrémité manquante (RG-07) | définir l'extrémité · définir l'hébergement du secteur |
| RG-31 | Journée surchargée | à vérifier | `durée_transit + Σ durées_visites > amplitude_disponible` (RG-16) | reporter une étape au lendemain · retirer une étape · avancer le départ · réduire une durée |
| RG-32 | Rattachement double | bloquante | un point sur une journée **et** un transit, ou sur deux journées (RG-21) | garder la journée · garder le transit · dupliquer le point |
| RG-33 | Ordre de passage incohérent | bloquante | index hors plage, dupliqué ou point absent du jour déclaré (RG-12) | renuméroter proprement · supprimer l'occurrence orpheline |
| RG-34 | **Journée sans secteur ou doublement imputée** | bloquante | `journee(j)` ne renvoie **aucun** secteur, ou en renvoie plusieurs, pour un `j` de `0..durée-1` (RG-08, RG-09, `INV-11`) | réviser les nuits à bord du secteur · régler les nuits de l'hébergement · supprimer le secteur vide · vérifier l'ordre de la liste |

### 7.5 Interdits transverses (résumé opposable)

1. **Jamais** convertir une valeur manquante en `0`, en vide ou en texte technique (`NaN`, `undefined`) : la
   mention attendue est « — » avec son motif (EF-R-05, `corrigé A5`, `corrigé A19`).
2. **Jamais** déduire silencieusement un rattachement, un secteur ou une date : toute déduction est affichée
   comme proposition et réversible (EF-I-01, RG-13).
3. **Jamais** présenter une valeur estimée comme calculée (RG-15, `écart EG-2`).
4. **Jamais** écrire une date calculée dans le stockage des données du voyage : le calendrier est dérivable
   en permanence (EF-J-01, `PRES-01`).
5. **Jamais** appliquer un traitement différent selon le mode d'affichage : le contrôle de cohérence, le
   calendrier et les totaux sont les mêmes dans les deux modes (EF-Q-08).
6. **Jamais** modifier l'état de l'application avant la fin de la validation d'une donnée (EF-S-02, `corrigé A5`).
7. **Jamais** compter deux fois la même nuit à bord, ni au départ et à l'arrivée, ni l'imputer à deux
   secteurs dans un badge, une liste ou le carnet : une nuit à bord appartient à la **liaison**, pas aux
   secteurs qu'elle relie (RG-05, `corrigé A31`).

## 8. Modèle de données cible

### 8.1 Principes directeurs

| ID | Règle de modélisation | Origine |
|---|---|---|
| DON-01 | Une **date de calendrier** se stocke en notation civile `AAAA-MM-JJ`, jamais en horodatage universel ; un horodatage technique reste séparé | `corrigé A11` (décalage d'un jour) |
| DON-02 | Toute **durée** se stocke en **minutes entières** positives ; les heures sont notées `HH:MM` ; toute conversion est le fait d'une fonction unique | `guide`, RG-16 |
| DON-03 | Une **position** porte latitude, longitude, **origine** (recherche, carte, import, saisie) et précision ; les deux coordonnées sont contrôlées dans leur domaine | `corrigé A5`, EF-L-02 |
| DON-04 | Les trois familles de points (hébergement, intérêt, bon plan) partagent un **type de base commun** validé par une seule fonction ; les spécificités sont additives | `corrigé` (trois validations partielles) |
| DON-05 | Une **liaison** est identifiée par une référence stable dérivée de sa place dans le parcours (`transit:i`), jamais par un identifiant aléatoire jetable | `corrigé A8` |
| DON-06 | La **surcouche d'édition** (points personnalisés, nuits à bord, mode, remarques) est stockée à part de la structure générée et référencée par `transit:i` | `PRES-04` |
| DON-07 | L'**ordre de passage** d'une journée est une liste **dense** (0..k-1) de références de points, pas un tableau parallèle à trous | `corrigé` (index fantômes) |
| DON-08 | Le document porte une **version de schéma** obligatoire, et le modèle déclare ses **capacités maximales** (§8.5) | `nouveau`, PER-4 |
| DON-09 | Le **cache de calcul** (distances, durées, géométries) vit dans un magasin séparé et n'est **jamais** exporté | `PRES-13`, RG-17 |
| DON-10 | Les **médias** sont adressés par empreinte dans un magasin de médias ; l'archive peut les embarquer ou les omettre | DR-06, EF-O-07 |
| DON-11 | Les **paramètres du voyage** (rayon de confort, seuils, thème, langue) sont distincts des données métier et migrables | EF-Q-09 |
| DON-12 | **Aucun état d'interface** (mode, onglet, journée, focus carte) n'appartient au document de voyage | `corrigé` (écriture sans lecture), EF-B-08 |
| DON-13 | Journal d'activité, points de restauration et diagnostic sont stockés hors de l'archive d'échange | EF-S-05, EF-U-05 |
| DON-14 | Les champs texte sont stockés en **texte brut** ; aucun balisage n'est persisté | `corrigé A1`, EF-V-01 |

### 8.2 Entités et relations

| Entité | Clé | Attributs obligatoires | Attributs optionnels | Relations |
|---|---|---|---|---|
| **Voyage** | `voyageId` | `schemaVersion`, `nom`, `dateDepart` (J0), `depart`, `arrivee` | `description`, `reglages`, `meta` | contient 1..n Secteur, 0..n Hébergement, 0..n Point, 0..n BonPlan |
| **Secteur** | `secteurId` | `ordre` (dense), `nom`, `couleur` + `sourceCouleur` | `description` | 0..n Hébergement, 0..n Point |
| **Hébergement** | `hebergementId` | `secteurId` **existant**, `nom`, `position`, `nuits`, `retenu` | `lien`, `notes`, `rayonConfort` | porte l'ancre du secteur (RG-07) |
| **Point d'intérêt** | `spotId` | `nom`, `position` ou marque « à situer » | `secteurId`, `categorie`, `description`, `dureeVisiteMinutes`, `lien`, `parentSpotId`, `groupeId` | 0..n sous-Points, 0..n Photo |
| **Bon plan** | `bonPlanId` | `nom`, `categorie` | `position`, `secteurId`, `description` | aucun rattachement journalier (EF-H-03) |
| **Surcouche de transit** | `transitRef` (`transit:i`) | `mode` | `remarques`, `nuitsABord`, `departPerso`, `arriveePerso` | référencée par la liaison d'index `i` (DON-05) |
| **Occupation de journée** | (`jour`, `spotId`) | `jour` dans `0..duree-1`, `ordre` dense | `horaireSouhaite` | exclusif de l'étape de transit (RG-21) |
| **Étape de transit** | (`transitRef`, `spotId`) | `ordre` dense | — | exclusion avec l'occupation de journée |
| **Groupe** | `groupeId` | `nom`, `position`, `secteurId` | `description`, `dureeVisiteMinutes` | 1..n membres (EF-P-05) |
| **Photo** | `photoRef` = empreinte | `empreinte`, `taille`, `format` | `legende`, `orientation`, `positionPriseDeVue` | rattachée à un Point (EF-O-06) |
| **Cache de calcul** | `empreinte` (RG-17) | `distanceMetres`, `dureeMinutes`, `profil`, `dateCalcul` | `geometrie` (tracé) | magasin séparé (DON-09) |
| **Journal / restauration** | `entreeId` | `horodatage`, `type`, `resume` | `etat` | local, non exporté (DON-13) |

### 8.3 Invariants vérifiés à l'écriture et après import

| ID | Invariant | Vérification |
|---|---|---|
| INV-1 | Un point est occupé par **au plus** une journée, ou porté par **au plus** une liaison, jamais les deux | RG-21, contrôleur de cohérence (EF-Q) |
| INV-2 | Toute position présente est dans le domaine `[-90;90] × [-180;180]` et n'est pas `(0,0)` par défaut | EF-L-02, DON-03 |
| INV-3 | Les ordres de secteurs sont denses et uniques (`0..n-1`) ; les ordres de journée aussi | DON-07, RG-12 |
| INV-4 | Toute référence croisée (secteur d'un hébergement, parent d'un sous-point, jour d'une occupation) **existe** | EF-C-06, RG-33 |
| INV-5 | Une `transitRef` n'existe que si la liaison correspondante existe dans le parcours généré | DON-05, EF-F-06 |
| INV-6 | Un sous-point n'a jamais un autre sous-point pour parent | §7.3 (RG-23) |
| INV-7 | Deux secteurs n'ont jamais la même couleur active sauf décision explicite de l'utilisateur | PRES-09, EF-D-03 |
| INV-8 | Aucun champ texte ne contient de balisage ou de protocole de script | EF-V-01, DON-14 |
| INV-9 | Le document ne contient ni état d'interface, ni cache de calcul, ni clé de service | DON-09, DON-12 |
| INV-10 | Les totaux affichés (jours, kilomètres, anomalies) sont reproductibles à partir des seules données stockées | EF-R-03, RG-20 |
| INV-11 | Chaque journée `J+0..J+n` est imputée à **un et un seul** secteur : ni trou, ni double imputation, y compris après import | RG-08, RG-09, RG-34, EF-J-07 |

Un import **doit** exécuter les onze contrôles ; une écriture utilisateur **doit** en exécuter au moins ceux
qui la concernent (anti-régression : la v2 ne contrôlait qu'une référence sur dix).

### 8.4 Migration depuis le format v2

| Champ / mécanique v2 | Devient en v3 | Transformation à la migration |
|---|---|---|
| `startDate` (chaîne locale) | `dateDepart` en `AAAA-MM-JJ` | relecture en calendrier civil local, contrôle d'un jour décalé (DON-01) |
| `departurePoint` / `arrivalPoint` | `depart` / `arrivee` + `originePosition` | ajout de l'origine « import » |
| `zoneOrder` (tableau d'identifiants) | `ordre` dense sur chaque secteur | suppression de la liste parallèle, contrôle d'unicité |
| `hotel.zoneId` + nuits lues sur le premier seul | `retenu` explicite sur un seul hébergement | premier hébergement non vide marqué `retenu = vrai`, les autres `faux` (corrige `A9`) |
| `transitCustomPoints` indexé par identifiant aléatoire | `transitRef = transit:i` | table de correspondance ancien→nouveau consignée dans le rapport d'import |
| `nightTransits` / `transitNightsOnBoard` | `nuitsABord` de la surcouche | report sans changement de valeur |
| `dayOccupancy` (liste de références) | `occupation` (`jour`, `spotId`, `ordre`) | déduplication, contrôle d'appartenance au domaine des jours |
| `dayOrders[j]` (tableau à trous) | liste dense par journée | suppression des trous, points récupérés dans le réservoir (EF-I-09) |
| `dailySchedules[j] = {start,end}` | supprimé du document | valeur dérivée (RG-16) ; anciennes valeurs reportées en `horaireSouhaite` si exploitables |
| `totalDays` | dérivé, non stocké | conservation en méta de contrôle pour vérification après recalcul |
| `routeData` (cache dans l'objet de sauvegarde) | magasin de cache séparé | **non exporté** ; purge à l'import (RG-17, EF-T-06) |
| `spotPhotos` (base64 en ligne) | magasin de médias adressé par empreinte | extraction des images, conservation des légendes (DON-10) |
| `customClusterId` | `groupeId` conforme RG-25 | réécriture des identifiants non conformes (EF-T-07) |
| `uiMode`, `currentDayIndex`, `focusMap` (état d'interface stocké) | hors document | ignorés à l'import (EF-B-08, DON-12) |
| `version` (version de l'application) | `schemaVersion` (version du modèle) | valeur initiale `3` ; la version applicative part en méta (DON-08) |
| absence de `conseils` / `notes` libres | rubriques du contrat §9.2 | créées vides, jamais inventées |

Règle de migration : **aucune valeur n'est inventée** ; tout ce qui ne peut pas être déduit est marqué « à
compléter » et apparaît dans le rapport d'import et dans la liste des anomalies (EF-T-05).

### 8.5 Capacités maximales annoncées

| Grandeur | Limite conseillée | Limite bloquante | Comportement au-delà |
|---|---|---|---|
| Secteurs | 20 | 60 | avertissement de saturation des couleurs (EF-D-07) |
| Jours | 60 | 180 | blocage de la création de nuit supplémentaire, message explicite |
| Points d'intérêt | 300 | 2 000 | passage en affichage paginé, avertissement de performance |
| Photos | 100 (≈ 25 Mo) | selon quota du navigateur | refus motivé + proposition d'alléger (EF-O-02) |
| Taille de l'archive | 25 Mo | 100 Mo | export sans médias proposé (EF-O-07) |
| Tailles de liste à l'écran | 100 lignes groupées | — | pagination ou regroupement (EF-G-06) |

## 9. Contrats d'échange

### 9.1 CTR-01 — Archive d'échange `.pvi` (version 3)

Conteneur **archive non compressé dépendant d'aucun service**, inspectable avec un outil d'archivage ordinaire :

| Entrée de l'archive | Contenu | Obligatoire |
|---|---|---|
| `manifest.json` | `format: "geovoyage-archive"`, `archiveVersion: 3`, `schemaVersion`, `voyageId`, `nom`, `genereLe`, `application`, `empreinte`, `mediasInclus` | oui |
| `voyage.json` | le document de voyage (§9.2), sans cache ni état d'interface | oui |
| `medias/index.json` | liste des médias : empreinte, point destinataire, taille, format, légende | si médias |
| `medias/<empreinte>.<ext>` | images réduites, une par empreinte | si médias |
| `RAPPORT.txt` | lisible par un humain : contenu, versions, avertissements, ce qui n'est pas inclus | oui |

Règles : nom de fichier dérivé du nom du voyage (`GeoVoyage-<nom>-<AAAA-MM-JJ>.pvi`, caractères neutralisés) ;
`empreinte` = somme de contrôle du contenu pour détecter une altération ; **aucune** donnée d'interface,
aucun cache de calcul, aucune clé de service (INV-9) ; la présence d'entrées inconnues n'invalide pas
l'archive (extensibilité vers l'avant).

### 9.2 CTR-02 — Contrat du document de voyage (génération externe et import)

`prompt.txt` demande à un générateur externe un document JSON décrivant le parcours. La v3 **normalise** ce
contrat : le document attendu est le suivant (extrait minimal, tous les noms de champs sont définitifs) :

```json
{
  "schemaVersion": 3,
  "nom": "Road-trip Portugal sud",
  "dateDepart": "2027-04-12",
  "depart":  { "nom": "Bordeaux",  "lat": 44.8378, "lon": -0.5792 },
  "arrivee": { "nom": "Bordeaux",  "lat": 44.8378, "lon": -0.5792 },
  "secteurs": [
    { "ordre": 0, "nom": "Lisbonne", "couleur": "#1F7A5C",
      "hébergement": { "nom": "Pension Alfama", "lat": 38.713, "lon": -9.130,
                       "nuits": 3, "lien": "https://…", "notes": "…" },
      "rayonConfort": 50 }
  ],
  "liaisons": [
    { "transitRef": "transit:1", "mode": "Voiture", "nuitsABord": 0,
      "remarques": "pause à Sagres",
      "departPerso": null, "arriveePerso": null }
  ],
  "points": [
    { "spotId": "p0001", "nom": "Torre de Belém", "secteurId": "…", "categorie": "Culture",
      "lat": 38.6916, "lon": -9.2160, "dureeVisiteMinutes": 90,
      "description": "texte brut, sans balisage", "lien": "https://…",
      "parentSpotId": null, "groupeId": null,
      "occupation": { "jour": 2, "ordre": 1 } }
  ],
  "bonsPlans": [ { "nom": "Mercado da Ribeira", "categorie": "Restaurant",
                   "lat": 38.707, "lon": -9.146, "description": "…" } ],
  "conseils": ["Réserver Lisbonne avant avril.", "Passer le col de la Serra da Estrela le matin."]
}
```

| ID | Règle du contrat | Comportement attendu |
|---|---|---|
| CTR-02.1 | Les journées **ne sont jamais** décrites par des dates : seules `dateDepart` et les nuits les déterminent | un document datant les journées est signalé, les dates sont recalculées |
| CTR-02.2 | Un secteur porte **au plus un** hébergement retenu | plusieurs hébergements → le premier complet est retenu, les autres listés |
| CTR-02.3 | Les textes sont en **texte brut** ; toute mise en forme est refusée ou neutralisée | balisage détecté → neutralisé et consigné au rapport |
| CTR-02.4 | Les identifiants sont facultatifs ; en cas d'absence, ils sont attribués | jamais de refus pour motif « identifiant manquant » |
| CTR-02.5 | Les valeurs interdites (`null` numérique, `NaN`, coordonnées hors domaine, URL non `http(s)`) **doivent** être détectées | entité écartée et listée, ou corrigée si la correction est certaine |
| CTR-02.6 | Les champs inconnus sont **ignorés sans échec**, et listés dans le rapport | un document enrichi reste importable |

### 9.3 CTR-03 à CTR-08

| ID | Contrat | Exigences normatives |
|---|---|---|
| CTR-03 | **Validation et rapport d'import** | avant toute écriture : rapport nominatif (entités retenues, écartées, corrigées, champs ignorés, capacités dépassées) + confirmation ; le rapport reste consultable après import |
| CTR-04 | **Politique d'exclusion à l'export** | ne partent jamais : cache de calcul, état d'interface, journal, points de restauration, clés de service, métadonnées de position non désirées si l'option est active (EF-O-08) |
| CTR-05 | **Services externes** | trois familles seulement : fond de carte, annuaire d'adresses, calcul d'itinéraire. Chaque famille a un fournisseur par défaut et un moyen de le remplacer (auto-hébergement ou autre service) sans toucher au moteur ; limites de débit, délai dépassé et indisponibilité traités (EF-L-03, EF-M-04) ; finalité et domaine annoncés (EF-V-06) |
| CTR-06 | **Sauvegarde de secours et restauration** | export d'urgence en un fichier, import de ce fichier sur une installation vierge, restauration complète vérifiée par rapport ; la purge du stockage local doit être annoncée comme risque et contournable par ce fichier (HYP-7) |
| CTR-07 | **Compatibilité et cycle de version** | lecture : archives v1/v2, documents JSON nu, archives v3 ; écriture : v3 par défaut, avec option « compatibilité v2 » (`COULD`) pour être relu par une installation non mise à jour ; toute évolution de schéma s'accompagne d'une migration décrite (§8.4) et d'un jeu d'essai |
| CTR-08 | **Carnet autonome** | le carnet enregistré est un fichier unique, ouvrable hors connexion, sans dépendance à l'application ni à un réseau (EF-R-07) |

## 10. Exigences d'interface et d'ergonomie

### 10.1 Cartographie des écrans (8 écrans de saisie du guide + 5 surfaces nouvelles)

| ID | Surface | Rôle | Contenus minimaux | Exigences liées |
|---|---|---|---|---|
| INT-01 | **Démarrage** | choix initial | nouveau voyage · ouvrir un fichier · voyage d'exemple · reprise du dernier voyage | EF-A-05, EF-T-02 |
| INT-02 | **En-tête permanent** | tableau de bord minimal | nom du voyage (modifiable), J0, durée, distance totale, compteur d'anomalies par gravité, état de sauvegarde, bascule de mode et de thème | EF-C-01, EF-B-06, EF-S-03, EF-Q-01 |
| INT-03 | **Panneau Structure** | secteurs, hébergements, liaisons | liste ordonnée des secteurs avec dates calculées, hébergement retenu et nuits, liaisons avec mode et valeur (calculée / estimée) | EF-D-06, EF-E-02, EF-F-07 |
| INT-04 | **Panneau Journée** | composition d'une journée | horaires de soleil, heure de départ, étapes numérotées réordonnables, durée cumulée, amplitude restante, hébergement de la nuit | EF-N-02, EF-I-02, EF-R-04 |
| INT-05 | **Panneau Réservoir** | points non affectés | recherche, filtres, sélection multiple, actions en lot, groupes proposés | EF-G-06, EF-I-08, EF-P-01 |
| INT-06 | **Carte** | géovisualisation et pointage | marqueurs typés et colorés, tracé du jour et chaîne globale, rayon de confort, commandes de cadrage, position de l'utilisateur | EF-K-01…EF-K-09 |
| INT-07 | **Frise des jours** | navigation temporelle | pastille par jour, couleur du secteur, journée active marquée, navigation clavier, recentrement automatique | EF-B-03, EF-B-04, EF-B-05 |
| INT-08 | **Mode Voyageur** | consultation de terrain | fiche du jour hors connexion, étapes et distances, photos, commande « y aller », position courante, alertes à jour | EF-B-02, EF-K-06, EF-K-07, EF-O-05, EF-Q-08 |
| INT-09 | **Formulaires d'édition** (8 types) | saisie | secteur, hébergement, liaison, point, sous-point, bon plan, groupe, extrémité — tous avec contrôles, messages près du champ, annulation, fermeture au clavier | EF-D-01, EF-E-01, EF-F-05, EF-L-02, EF-W-03 |
| INT-10 | **Panneau Cohérence** | assistant de correction | liste des anomalies groupées par secteur ou par gravité, action corrective, ignorables avec motif | EF-Q-03…EF-Q-07 |
| INT-11 | **Dialogue Import / Export** | franchissement de frontière | type de source, rapport détaillé, choix avec ou sans médias, confirmation nommant ce qui sera remplacé | CTR-01…CTR-04, EF-T-03, EF-S-07 |
| INT-12 | **Aide, réglages, diagnostic** | support | aide hors connexion fermable au clavier, réglages du voyage (seuils, rayon, seuil de regroupement, thème), export de diagnostic prévisualisable | EF-U-01, EF-U-05, EF-Q-09 |
| INT-13 | **Carnet imprimable** | édition papier | six rubriques, pagination, lisibilité monochrome, enregistrement autonome | EF-R-01…EF-R-07 |

### 10.2 Exigences transverses d'interaction

La numérotation des surfaces (INT-01…INT-13) et celle des règles transverses (INT-20…INT-27) sont
**volontairement disjointes** : INT-14…INT-19 restent libres pour les surfaces ajoutées après coup, afin
qu'un renvoi déjà publié dans un lot livré ne change jamais de sens.

| ID | Exigence | Prio | Critère d'acceptation |
|---|---|---|---|
| INT-20 | Toute action de saisie **doit** pouvoir être confirmée et annulée ; aucune validation ne détruit une saisie en cours | MUST | Fermer un formulaire par mégarde : la saisie est retrouvée à la réouverture pendant la session |
| INT-21 | Les messages de confirmation, d'avertissement et d'erreur **doivent** apparaître à côté de la commande concernée, et les succès être brefs et non modaux | MUST | Un enregistrement réussi ne bloque pas le clavier ; une erreur se lit sans défiler |
| INT-22 | Les zones tactiles **doivent** mesurer au moins 44 × 44 px sur petit écran ; le mode Voyageur est conçu pour l'usage à une main | MUST | Parcourir une journée entière au pouce sans erreur de cible |
| INT-23 | Les listes longues **doivent** rester utilisables : regroupement, pagination ou virtualisation, avec conservation du filtre et du scroll | SHOULD | Ouvrir une liste de 400 points, filtrer, revenir : le filtre est conservé |
| INT-24 | Les raccourcis clavier documentés : jour suivant/précédent, bascule de mode, recherche, annuler, rétablir, enregistrer l'archive | SHOULD | Une page de l'aide liste les raccourcis et ils fonctionnent |
| INT-25 | Aucune commande destructive **ne doit** être placée à côté d'une commande banale sans marqueur visuel et confirmation | MUST | Supprimer un secteur avec des points : confirmation nommant le contenu (EF-S-07) |
| INT-26 | La densité d'information **doit** rester lisible à 200 % de zoom et à 360 px de large | MUST | Aucun texte tronqué, aucun chevauchement à 200 % |
| INT-27 | Le vocabulaire de l'interface **doit** rester celui du guide (secteur, hébergement, transit, point d'intérêt, bon plan, nuit à bord, frise, carnet) et ne jamais mélanger français et anglais | MUST | Aucun terme technique visible d'utilisateur (`spot`, `zone`, `NaN`, `undefined`) |

## 11. Exigences non fonctionnelles (quantifiées)

Mesures effectuées sur le jeu de référence **FIX-09** (18 secteurs, 30 jours, 300 points, 40 photos,
1 200 entrées de cache) avec un téléphone milieu de gamme et un portable de 2020.

### 11.1 Performance

| ID | Exigence | Seuil |
|---|---|---|
| ENF-PERF-01 | Démarrage avec affichage du dernier voyage, **sans réseau** | < 1,5 s (portable), < 3 s (téléphone) |
| ENF-PERF-02 | Rendu d'une journée complète (fiche + liste d'étapes) | < 50 ms |
| ENF-PERF-03 | Recalcul complet du calendrier et des ancres | < 30 ms pour 60 secteurs |
| ENF-PERF-04 | Rafraîchissement de la carte avec 300 marqueurs et 2 tracés | < 150 ms |
| ENF-PERF-05 | Ouverture du carnet imprimable | < 2 s |
| ENF-PERF-06 | Aucune tâche bloquante de l'interface | > 100 ms interdite (une tâche longue est découpée) |
| ENF-PERF-07 | Emprunte mémoire en session courante | < 250 Mo, médias non conservés en double |
| ENF-PERF-08 | Recherche plein texte dans 2 000 points | < 100 ms par frappe (débouncée) |

### 11.2 Fonctionnement hors connexion

| ID | Exigence | Seuil / preuve |
|---|---|---|
| ENF-OFF-01 | Les fonctions de **consultation** (mode Voyageur, frise, fiche du jour, étapes, photos, carnet, alertes) doivent fonctionner intégralement sans réseau | 100 % des fonctions listées, test FIX-02 |
| ENF-OFF-02 | L'application et **toutes** ses ressources (bibliothèques, icônes, police, aide, styles) doivent être servies depuis l'installation locale, avec pré-cache et installation proposable | aucun appel à un domaine tiers au démarrage ; test FIX-02 |
| ENF-OFF-03 | Une **préparation terrain** doit exister : préchargement du fond de carte le long du parcours (bande paramétrable, 20 km par défaut) et des photos du voyage, avec place annoncée avant exécution | bouton « préparer pour le terrain » + estimation Mo |
| ENF-OFF-04 | Les fonctions nécessitant un service (recherche d'adresse, calcul de durées) doivent être **annoncées indisponibles** avant la tentative, jamais après échec | message conditionné par l'état réseau |
| ENF-OFF-05 | Aucune erreur non interceptée ne doit survenir en session hors connexion | 0 erreur console non traitée sur le parcours FIX-02 |

### 11.3 Fiabilité et intégrité

| ID | Exigence | Seuil / preuve |
|---|---|---|
| ENF-REL-01 | Toute écriture est confirmée ou signalée en échec : **zéro** perte silencieuse | 0 écriture sans résultat traité (KPI-2) |
| ENF-REL-02 | L'écriture est **atomique** : un état à moitié écrit est impossible (double emplacement ou écriture tampon puis bascule) | extinction en pleine sauvegarde → voyage intact |
| ENF-REL-03 | Après fermeture brutale, la reprise correspond à la dernière **action terminée**, pas à un état intermédiaire | test FIX-03 |
| ENF-REL-04 | Aller-retour export → import idempotent | 3 allers-retours sans dérive (EF-T-09) |
| ENF-REL-05 | Un document invalide ne doit jamais mettre l'application dans un état incohérent | refus + état antérieur conservé |
| ENF-REL-06 | La pression sur le quota de stockage est détectée **avant** l'échec d'écriture | avertissement à 80 % de la quota connu |
| ENF-REL-07 | Une indisponibilité de service (annuaire, routage, tuiles) ne bloque jamais la saisie ni la consultation | test FIX-04 (services simulés en échec) |

### 11.4 Sûreté et confidentialité

| ID | Exigence | Seuil / preuve |
|---|---|---|
| ENF-SEC-01 | Aucun contenu de données (saisie ou import) ne peut être interprété comme code, dans l'interface, le carnet, les infobulles de carte ni les exportations | 0 exécution sur le jeu piégé FIX-05 |
| ENF-SEC-02 | Politique de sécurité déclarée : aucun script externe non déclaré, pas d'exécution dynamique de chaîne, `target` des liens sortants cloisonné | en-tête ou meta de politique effectifs et testés |
| ENF-SEC-03 | Bibliothèques livrées avec version épinglée et empreinte de contrôle vérifiée | aucun CDN au démarrage (KPI-3) |
| ENF-SEC-04 | Limites d'import appliquées avant lecture intégrale en mémoire : 100 Mo d'archive, 50 Mo de JSON, 100 000 entités | refus propre, interface réactive |
| ENF-PRIV-01 | La liste des domaines contactés et la finalité de chaque appel sont publiées dans l'application ; aucun appel non listé | journal réseau de session = liste blanche |
| ENF-PRIV-02 | Le partage de coordonnées de prise de vue est informé, et une option retire ces coordonnées à l'export | option disponible et tracée dans le `RAPPORT.txt` |
| ENF-PRIV-03 | Aucune télémétrie, aucune mesure d'audience, aucun cookie de tiers | vérification réseau (POUT-7) |

### 11.5 Accessibilité (WCAG 2.1 niveau AA)

| ID | Exigence | Seuil / preuve |
|---|---|---|
| ENF-A11Y-01 | Navigation clavier complète : ordre logique, focus visible, aucune commande accessible uniquement à la souris, fermeture des dialogues par Échap, restitution du focus | parcours CJ-1 et CJ-5 joués **sans souris** |
| ENF-A11Y-02 | Contraste : texte normal 4,5:1, grand texte 3:1, éléments graphiques porteurs de sens (pastilles de la frise, marqueurs, tracés) 3:1, sur fond clair **et** sombre | vérification automatique sur la palette générée, aucun écart ouvert |
| ENF-A11Y-03 | Distinction des couleurs voisines : écart perceptuel minimal de **25** en espace CIE76 entre deux couleurs simultanément visibles, et redondance textuelle (nom du secteur écrit) | seuil hérité des mesures de la v2 (mini réel observé : 29,6) |
| ENF-A11Y-04 | Sémantique : rôles et noms accessibles sur toute commande, titres hiérarchiques, régions de notification pour les messages, texte alternatif des images | 0 commande sans nom accessible (contrôle automatisé) |
| ENF-A11Y-05 | Adaptabilité : tailles en unités relatives, lisibilité à 200 % de zoom, respect de la préférence de mouvement réduit, thème suivant le réglage système | capture à 200 % et simulation de mouvement réduit |
| ENF-A11Y-06 | Lecture d'écran : la fiche d'une journée se comprend linéairement (jour, soleil, hébergement, étapes numérotées, distances) | écoute intégrale d'une fiche de journée |

### 11.6 Compatibilité et cibles

| ID | Exigence | Portée |
|---|---|---|
| ENF-CMP-01 | Navigateurs supportés : deux dernières versions majeures de Chromium, Firefox, Safari (macOS et iOS) | tests de recette sur les quatre |
| ENF-CMP-02 | Écrans : de 360 px (portrait téléphone) à 1920 px ; aucune fonction perdue en dessous de 768 px, mais le mode Concepteur est annoncé comme optimisé pour écran large | grille de vérification à 360/768/1280/1920 |
| ENF-CMP-03 | Ouverture possible depuis le disque (`file://`) **et** depuis une adresse locale, sans différence de comportement autre que celle annoncée (installation, pré-cache) | double recette systématique |
| ENF-CMP-04 | Navigation privée : le stockage non persistant doit être **détecté et annoncé**, avec invitation à exporter plutôt que promettre une persistance impossible | message explicite au premier enregistrement |

### 11.7 Maintenabilité et qualité de fabrication

| ID | Exigence | Seuil / preuve |
|---|---|---|
| ENF-MAINT-01 | Le moteur métier (calendrier, distances, cohérence, palette, formats d'échange) est **isolé** de l'interface et testable sans navigateur | tests unitaires exécutés hors interface |
| ENF-MAINT-02 | Une règle de gestion = **une** fonction appelée par tous les contextes ; l'existence d'un second calcul de la même règle est un défaut | relecture + test de non-duplication (KPI-6) |
| ENF-MAINT-03 | Aucun code mort livré, aucun fichier non chargé, aucun résidu de version antérieure non documenté | 0 fichier orphelin dans la liste de livraison (KPI-4) |
| ENF-MAINT-04 | Aucun nom global partagé entre modules ; les échanges passent par des interfaces explicites | erreur de build en cas d'usage d'un nom non déclaré |
| ENF-MAINT-05 | Les constantes métier (seuils, rayons, limites, durée de vie, profils de routage) sont regroupées dans **un** fichier de réglages commenté, référencé par les ID de règles | inventaire §16.3 complet et vérifié |
| ENF-MAINT-06 | Toute évolution du modèle passe par une migration versionnée et un jeu d'essai associé | migration testée de v2→v3 et v(n)→v(n+1) |
| ENF-MAINT-07 | Analyse statique sans avertissement bloquant ; formatage imposé ; erreurs non traitées = 0 | intégration continue locale |

### 11.8 Observabilité locale

| ID | Exigence | Preuve |
|---|---|---|
| ENF-OBS-01 | Journal local horodaté des actions, échecs d'écriture, échecs de service et corrections appliquées (200 entrées, rotation) | EF-S-05 |
| ENF-OBS-02 | Le diagnostic (versions, schéma, compteurs, place utilisée, anomalies, extrait de journal) s'exporte en un fichier lisible et se prévisualise avant envoi | EF-U-05 |
| ENF-OBS-03 | Une anomalie de rendu (message non affiché, calcul échoué) doit être remontée à l'utilisateur, jamais seulement dans la console | test FIX-06 |

### 11.9 Internationalisation

| ID | Exigence | Preuve |
|---|---|---|
| ENF-L10N-01 | Tous les textes d'interface adressés par clé depuis un fichier de vocabulaire ; aucun texte métier généré en dur dans le moteur | ajout d'une seconde langue sans toucher au moteur |
| ENF-L10N-02 | Dates, nombres, unités et listes formatés selon la locale ; unités de distance commutables (km / mi) | appareil réglé sur une autre locale |
| ENF-L10N-03 | Langue du document déclarée ; fuseau horaire du lieu géré pour les horaires de soleil | EF-N-04, EF-W-07 |

## 12. Arbitrages d'architecture

Chaque décision est **proposée avec un défaut** : si personne ne tranche, le défaut s'applique. Une dérogation
doit être écrite en regard de la décision, avec les exigences touchées.

### 12.1 Registre des décisions

| ID | Question | Options en présence | **Recommandation (défaut)** | Coût / risque si l'on s'en écarte |
|---|---|---|---|---|
| DR-01 | Cible de plateforme | (a) pages statiques multi-fichiers, comme la v2 · (b) application web installable (PWA) avec ressources locales · (c) application native | **(b)** : mêmes fichiers que (a), plus un manifeste, des ressources locales et un pré-cache optionnel | Sans (b), ENF-OFF-02 et OBJ-3 restent inatteignables ; (c) imposerait un magasin, une compilation et romprait HYP-5 |
| DR-02 | Mode d'exécution | (i) paquet sur disque (`file://`) · (ii) petit serveur local fourni · (iii) hébergement distant | **(i) maintenue, (ii) recommandée pour le terrain** : la version disque fonctionne sans installation mais annonce les fonctions indisponibles (pré-cache de tuiles, stockage durable) ; le mode installé est documenté avec une commande unique | Exiger (ii) uniquement romprait HYP-5 ; ignorer (ii) laisserait l'usage terrain hors connexion incomplet |
| DR-03 | Un ou plusieurs voyages | (a) un seul voyage par navigateur, comme la v2 · (b) registre local de voyages (lister, ouvrir, dupliquer, renommer, supprimer, place occupée) | **(b)**, avec conservation du comportement « dernier voyage ouvert » | Sans (b), PER-4 ne peut pas retrouver un voyage ancien et chaque changement de voyage est un import destructif ; coût : une surface d'écran et une clé de stockage |
| DR-04 | Technique de réalisation | (a) JavaScript en modules natifs, sans compilation · (b) cadre applicatif + compilation · (c) natif + compilation légère (minification, tests) | **(a)** : modules natifs, aucune dépendance d'exécution, outillage limité aux tests et à la vérification statique | (b) introduit un artefact compilé, fragilise `file://`, alourdit la reprise par un tiers ; acceptable seulement si une équipe de 3+ personnes est certaine (ENF-MAINT) |
| DR-05 | Serveur distant (compte, synchronisation, sauvegarde en ligne) | (a) aucun · (b) service optionnel auto-hébergeable · (c) service hébergé par le projet | **(a)** pour la v3 : POUT-1 confirmé ; la conception doit rester compatible avec (b) plus tard (aucune hypothèse « un seul appareil » dans le modèle) | Choisir (b) ou (c) ouvre confidentialité, disponibilité, responsabilités légales et coûts : à ne pas faire par inadvertance |
| DR-06 | Stockage des médias | (a) images encodées dans le document, comme la v2 · (b) magasin de médias local séparé, document ne contenant que des empreintes | **(b)** : le document de voyage reste léger et exportable ; les médias suivent par le magasin, et l'archive les assemble | (a) fait dépendre la réussite d'une saisie de texte du volume d'images (saturation du quota) ; (b) ajoute la cohérence magasin/document à tester (FIX-08) |

### 12.2 Décisions DR-07 à DR-10

| ID | Question | Options | **Recommandation (défaut)** | Conséquences |
|---|---|---|---|---|
| DR-07 | Fournisseurs des trois services externes | (a) services publics par défaut (tuiles, annuaire, routage) · (b) fournisseur commercial avec clé · (c) auto-hébergement | **(a) avec bascule configurable** (CTR-05) ; pour le tracé réel, demande de **géométrie complète** au service de routage, stockée dans le cache seulement (EF-K-03) | (a) : gratuité et simplicité, mais limites de débit → throttle obligatoire (EF-M-04) ; la géométrie complète alourdit la réponse (≈ 10×), d'où cache et calcul à la demande uniquement |
| DR-08 | Format d'échange | (a) continuer le fichier JSON unique · (b) archive versionnée avec manifeste · (c) deux formats selon le besoin | **(b)** (`CTR-01`), en gardant la lecture du format (a) (CTR-07) | (b) rend possible médias, rapport lisible, empreinte et version ; coût : un lecteur et un rédacteur d'archive à tester |
| DR-09 | Architecture des validations et des règles | (a) contrôles au fil de l'eau dans les formulaires · (b) **registre déclaratif de règles** (une entrée par `RG-`) consulté par les écritures, l'import et le contrôle de cohérence · (c) moteur de règles externe | **(b)** | C'est la décision qui rend réalité OBJ-6 et KPI-1 : une règle écrite une fois, appliquée aux trois points de passage (saisie, import, audit) |
| DR-10 | Niveau d'accessibilité visé | (a) bonnes pratiques · (b) WCAG 2.1 AA avec liste d'exceptions assumées | **(b)** : conformité visée intégralement, à l'exception des composants tiers (fond de carte) pour lesquels une compensation documentée est fournie | Une dérogation totale (a) laisserait PER-5 exclu ; les écarts sur composants tiers doivent rester écrits et contournables (liste de saisie équivalente, §10) |

### 12.3 Architecture cible attendue (indépendante du choix DR-04)

```
            ┌───────────────────────────────────────────────┐
interface   │ écrans INT-01…INT-13 · composants accessibles │  ne connaît que des intentions
            └──────────────────────┬────────────────────────┘
                                   │ appelle
            ┌──────────────────────▼────────────────────────┐
usages      │ créer/modifier secteur · hébergement · liaison│  orchestration, annulation,
            │ affecter · ordonner · corriger · importer ·   │  transactions, journal
            │ exporter · préparer hors connexion            │
            └──────────────────────┬────────────────────────┘
                                   │ utilise
            ┌──────────────────────▼────────────────────────┐
domaine     │ calendrier RG-01…RG-12 · géographie RG-13…RG-20│  pur, sans écran, sans réseau,
            │ affectations RG-21…RG-25 · règles RG-26…RG-34  │  sans stockage, 100 % testable
            │ palette accessible · formats et validations    │
            └───────┬──────────────────────────────┬─────────┘
                    │                              │
            ┌───────▼────────┐            ┌────────▼─────────────┐
adaptateurs │ magasin local  │            │ services externes    │
            │ document, mé-  │            │ tuiles · annuaire ·  │
            │ dias, cache,   │            │ routage (liste blanc-│
            │ journal, arch. │            │ he, throttle, cache) │
            └────────────────┘            └──────────────────────┘
```

Quatre contraintes de conception, opposables quel que soit le choix technique :

1. la couche **domaine** ignore ce qu'est un écran, une fenêtre de dialogue, une tuile ou un champ de saisie ;
2. aucune règle de gestion n'est écrite deux fois (ENF-MAINT-02) — l'interdiction porte sur le **calcul**,
   pas seulement sur la constante ;
3. les adaptateurs sont interchangeables sans toucher au domaine (DR-07), y compris pour les tests (FIX-04) ;
4. toute écriture passe par un **point unique** qui valide, écrit, journalise et publie le changement d'état
   (supprime l'écriture non attendue, non validée ou non journalisée).

### 12.4 Trois scénarios de mise en œuvre comparés

| Critère | **Scénario A** — refonte conservatrice (modules natifs, mêmes fichiers) | **Scénario B** — cadre applicatif + compilation | **Scénario C** — A + couche installable (PWA) |
|---|---|---|---|
| Répond à OBJ-3 / hors connexion | partiel (ressources locales possibles, pré-cache non) | oui | **oui** |
| Répond à DR-04 | oui (a) | non, sauf dérogation | oui (a) + manifeste optionnel |
| Maintien par une personne seule | **bon** | moyen (outillage, montées de version) | bon |
| Ouverture depuis le disque | **oui** | fragile | oui (mode dégradé annoncé) |
| Coût de reprise du code v2 | moyen (réorganisation en modules) | élevé (réécriture d'interface) | moyen |
| Risque principal | dispersion si la découpe en modules est lâche | dépendance et artefact compilé | complexité du pré-cache de tuiles |
| **Recommandation** | base retenue | écart à justifier | **A + éléments de C** (manifeste, ressources locales, pré-cache en mode installé) |

## 13. Traçabilité anti-régression : les 31 constats de la v2

Le tableau est la **liste de contrôle de sortie** : une version n'est pas recevable si une ligne reste sans
exigence, ou si l'exigence citée n'existe pas. Colonne « type » : 🔴 P1 (sécurité ou perte de données),
🟠 P1-P2 (fiabilité), 🟡 P2-P3 (confort, cohérence). Une ligne **close dans la v2.6** reste au registre : elle
devient une non-régression à ne pas rouvrir.

### 13.1 Constats de réalisation de la v2 (A1…A31)

| # | Constat v2 (résumé) | Type | Exigences v3 qui le ferment | Test |
|---|---|---|---|---|
| A1 | Aucun échappement des données utilisateur (`innerHTML`, `href`) : exécution possible à l'ouverture d'un fichier tiers | 🔴 P1 | EF-V-01, EF-V-02, EF-V-07, EF-G-03, EF-E-06, DON-14, ENF-SEC-01/02 | FIX-05 |
| A2 | Sélecteur de fichier annonçant `.pvi/.zip/.json` alors que seul le ZIP est traité | 🔴 P1 · **clos en v2.6** | EF-T-02, CTR-07, INT-11 | FIX-01 |
| A3 | Import sans confirmation ni sauvegarde de secours : perte du voyage en cours | 🔴 P1 | EF-T-03, EF-S-06, EF-S-07, CTR-03, CTR-06, INT-25 | FIX-01, FIX-03 |
| A4 | Écriture en stockage jamais attendue ni rattrapée : perte silencieuse au quota | 🟠 P1 | EF-S-02, EF-S-03, EF-S-08, EF-O-02, ENF-REL-01/02/06, DR-06 | FIX-08 |
| A5 | Conversion non contrôlée des coordonnées : `NaN` persisté, marqueurs et distances cassés | 🟠 P1 | EF-L-02, EF-G-01, EF-E-05, EF-D-01, EF-F-05, EF-C-04, DON-03, INV-2, RG-29 | FIX-06 |
| A6 | Invalidation globale du cache à chaque micro-modification : N+M requêtes séquentielles | 🟠 P2 | EF-M-03, EF-M-04, EF-M-05, RG-17, KPI-3 | TST-10 |
| A7 | Drapeau « cache périmé » écrit six fois, jamais lu : aucune alerte de durées obsolètes | 🟠 P2 | EF-T-06, EF-M-06, INT-02 | FIX-01 |
| A8 | Identifiants `préfixe_<horodatage>` : collisions possibles sur les créations en série | 🟡 P2 | RG-25, EF-T-07, DON-05, INV-4 | TST-15 |
| A9 | Nuits lues uniquement sur le premier hébergement de la liste | 🟡 P2 | EF-E-03, RG-02, RG-07, INV-4 | TST-03 |
| A10 | Fichier mort de 373 lignes, trois paires de fonctions homonymes, masquages silencieux | 🟡 P2 | EF-A-04, EF-J-02, ENF-MAINT-02/03/04 | TST-22 |
| A11 | Fuseau déduit de la longitude, heure d'été approchée par mois : heures de soleil fausses hors Europe | 🟡 P2 | EF-N-04, EF-N-05, ENF-L10N-03 | FIX-07 |
| A12 | Manifeste et service worker référencés mais absents : installation et hors-ligne réel impossibles | 🟡 P2 | DR-01, DR-02, EF-V-05, ENF-OFF-02/03, EF-O-05 | FIX-02 |
| A13 | Fond de carte jamais adapté au thème sombre (fonction appelée non définie) | 🟡 P3 | EF-K-09, EF-W-05 | TST-17 |
| A14 | Réaffichage intégral à chaque action : perte de focus, scintillement, passage à l'échelle | 🟡 P3 | EF-B-07, EF-B-09, EF-W-02, ENF-PERF-02/04/06 | TST-11 |
| A15 | Quatre fonctions de recherche d'adresse dupliquées, les anciennes masquées par les nouvelles ; annuaire appelé sans limite, sans langue, sans cache, sans espacement | 🟠 P2 | EF-A-04, EF-L-03, EF-L-04, CTR-05, ENF-MAINT-02 | FIX-04, TST-22 |
| A16 | Contrôle de cohérence suspendu en mode consultation : badge affiché mais périmé | 🟡 P3 | EF-Q-02, EF-Q-08, EF-B-02 | TST-12 |
| A17 | Contenu de la photo remis à vide si l'aperçu est masqué à l'enregistrement : perte de photo | 🟡 P3 | EF-O-02, INT-20, ENF-REL-01 | FIX-08 |
| A18 | Somme des kilomètres d'un secteur calculée sur un intervalle de jours ouvert : journée d'arrivée non comptée | 🟡 P3 | RG-18, RG-20, EF-M-07, INV-10 | TST-06 |
| A19 | Carnet : une seule liaison affichée par jour, points de la journée et de la liaison concaténés (jour à deux liaisons amputé, point en double) | 🟡 P3 | EF-R-03, EF-R-04, RG-19, RG-21 | TST-19 |
| A20 | Accessibilité absente : aucun attribut `aria-*`, `role`, `alt`, `tabindex`, pas de fermeture par Échap, pas de piège à focus, étiquettes non reliées aux champs | 🟡 P3 | EF-W-01…EF-W-04, EF-U-04, ENF-A11Y-01…06, INT-21/22/26 | TST-14 |
| A21 | Conversion Markdown → HTML injectée sans assainissement ; fichier d'aide injecté tel quel | 🟡 P3 | EF-V-01, EF-U-01, DON-14, ENF-SEC-01 | FIX-05 |
| A22 | Import non défensif : parcours des listes avant normalisation, erreur masquée en message générique | 🟠 P2 · **clos en v2.6** | EF-T-04, EF-T-05, EF-U-06, EF-V-03, ENF-SEC-04, ENF-REL-05 | FIX-01, FIX-06 |
| A23 | Constante de séparation des couleurs morte : la valeur effective est figée en dur, deux « vérités » de palette coexistent | 🟡 P3 | EF-D-03, EF-D-04, EF-D-07, EF-W-04, ENF-A11Y-03, ENF-MAINT-05 | TST-17 |
| A24 | Réparation automatique annoncée mais jamais branchée : la liste des références croisées manquantes est produite, aucun appelant ne la consomme (aucune commande de correction en un clic) | 🟡 P2 | EF-Q-03, EF-Q-04, EF-T-05, CTR-03, EF-I-09, INT-11 | TST-16 |
| A25 | Chemins chauds jamais mémoïsés : reconstruction complète à chaque frappe, lecture de journée recomputée journée × secteur, aucune invalidation fine par clé de comparaison | 🟡 P2 | ENF-PERF-02/03/04/06, ENF-MAINT-01, EF-J-03, KPI-6 | TST-21 |
| A26 | Règles contractuelles jamais appliquées à l'écriture : une seule liaison par jour (filtrée seulement en lecture), nombre max de points par jour, distance max entre secteurs ; deux sources de vérité de la distance d'un jour | 🟠 P2 | EF-F-10, EF-F-01, EF-Q-09, EF-M-07, EF-U-02 | TST-25 |
| A27 | API fantômes et gardes silencieux : fonction appelée jamais définie (thème du fond de carte), garde `typeof window` incohérent d'un appel à l'autre, trois constantes jamais lues | 🟡 P3 | EF-A-04, ENF-MAINT-03/04, EF-K-09, EF-U-06 | TST-22 |
| A28 | ≈ 90 lignes de logique d'autocomplétion écrite mais jamais branchée : le composant n'est atteignable par aucune interface | 🟡 P3 | ENF-MAINT-03, EF-A-04, KPI-4 | TST-22 |
| A29 | Couleur « défensive » tirée au hasard (`Math.random()`) dans le regroupement cartographique : deux affichages du même voyage peuvent diverger | 🟡 P3 | EF-D-03, PRES-10, ENF-A11Y-02/03, ENF-MAINT-05 | TST-14 |
| A30 | Profil de calcul de la plage horaire d'une journée forcé en « Voiture » quel que soit le mode déclaré ; prorata de durée appliqué sans le dire quand le calcul ne couvre que la moitié d'une longue liaison | 🟡 P3 | EF-M-06, EF-M-09, RG-14, RG-15, §7.2.1 | TST-08 |
| A31 | **Nuit à bord comptée deux fois** : le décalage d'une même nuit appliqué à chaque lecture de la liaison, et non une seule fois à l'avancement du calendrier ; une journée était sautée, que plus aucun secteur ne revendiquait (« hors secteur ») | 🟠 P1 · **clos en v2.6** | RG-01, RG-02, RG-05, RG-08, RG-09, RG-34, INV-11, EF-J-01, EF-J-07, EF-F-04, PRES-05 | TST-24, FIX-11 |

**Bilan** : 31 constats sur 31 disposent d'au moins une exigence normative et d'un test de recette. Trois sont
**déjà clos dans la v2.6** et ne sont plus ici que des non-régressions à ne pas rouvrir : **A2** et **A22**
(chaîne d'import réécrite — filtre d'extension unique, validation de schéma par domaine, identifiants
régénérés à l'import, `null` distinct de `0`), **A31** (nuit à bord comptée **une seule fois**, `RG-05` et
`EF-J-07`).

L'ordre de traitement conseillé par la rétro-conception est repris en §14 : **A1** d'abord (aucun échappement
en sortie), puis **A3** (import destructeur), **A4** (sauvegarde atomique) et **A5** (frontière de validation),
puis **A6 / A7 / A15 / A24 / A26 / A28 / A31** (moteur, cache, cohérence et règles contractuelles), puis
**A10 / A25** (hygiène du code et chemins chauds). Les deux 🔴 P1 encore ouvertes en v2.6 — **A1** et **A3** —
sont traitées dès le premier lot (§14, MST-1).

### 13.2 Écarts entre les documents d'intention et la réalisation v2 (EG-1…EG-6)

Ce registre est aussi la **liste de contrôle de l'aide embarquée** (EF-U-02, OBJ-5) : à chaque livraison,
chaque ligne est vérifiée contre le comportement réel, et le texte du guide est corrigé ou l'exigence appliquée.

| ID | Le guide ou le contrat promet | La v2 fait | Tranché en v3 | Exigence |
|---|---|---|---|---|
| EG-1 | un mode de transport détermine une durée de trajet | deux portails décident la routabilité et se contredisent (avion : « non calculé » ailleurs calculé) | **table unique** §7.2.1 ; durée refusée pour train/bateau/avion | EF-M-02, EF-F-03, RG-14 |
| EG-2 | les durées affichées sont des durées de route | une distance à vol d'oiseau sert de base à une durée estimée, sans le dire | provenance **toujours** affichée : calculée / estimée / à calculer | EF-M-06, EF-R-05, RG-15 |
| EG-3 | la carte montre l'itinéraire de la journée | la carte montre une chaîne de segments droits, sans itinéraire journalier ni géométrie de route | tracé journalier distinct + géométrie réelle quand elle existe | EF-K-02, EF-K-03 |
| EG-4 | « y aller » ouvre une navigation | aucune commande de navigation extérieure, pas de position de l'utilisateur | commande « y aller » + géolocalisation consentie | EF-K-06, EF-K-07 |
| EG-5 | la position d'un point est connue ou demandée | une position absente devient parfois `(0,0)` ou la position courante | jamais de valeur par défaut implicite | EF-O-04, EF-G-01, INV-2 |
| EG-6 | le fonctionnement est possible sans réseau (guide, « utilisation hors connexion ») | ressources distantes au démarrage, pré-cache absent, durées non persistées | ressources locales + préparation terrain annoncées | ENF-OFF-01…03, DR-01, CTR-05 |

### 13.3 Ce qui est **conservé volontairement** (à ne pas « corriger »)

Le §5 (PRES-01…PRES-13) est le contrat métier ; six points sont particulièrement fragiles en refonte :

1. la **distinction des deux modes** (Concepteur / Voyageur) et la permanence de la frise des jours ;
2. la **numérotation parent / sous-point** (`3`, `3.a`, `3.b`) telle que le guide l'explique ;
3. la **dispense d'anomalie « hébergement manquant »** accordée à une nuit à bord, sans aucun effacement ni
   réduction des nuits d'hôtel (`RG-22`, `RG-05`) ;
4. la **palette à garantie de distinction** et le fait que l'utilisateur puisse forcer une couleur ;
5. l'**absence de date stockée** : tout le calendrier reste dérivable (EF-J-01) ;
6. le **calcul d'abord à vol d'oiseau**, le calcul routier restant à la demande (EF-M-01, EF-M-03).

Le test `TST-20` vérifie ces six points un à un après migration ; une modification qui les casse est un
défaut, même si elle améliore autre chose.

## 14. Plan d'acceptation et séquencement

### 14.1 Lots

| ID | Lot | Contenu | Exigences closes | Critère de sortie |
|---|---|---|---|---|
| MST-1 | **Frontière de confiance** | sortie échappée partout, validation de schéma, import défensif avec rapport et confirmation, limites de taille, chemins d'import réels | EF-V-01…03, EF-T-02…05, CTR-02/03, ENF-SEC-01/04 | FIX-01 et FIX-05 sans défaut ; aucune sortie HTML alimentée par une donnée (A1, A3, A5, A21 ; A2 et A22 déjà clos en v2.6 — à ne pas rouvrir) |
| MST-2 | **Moteur** | calendrier RG-01…RG-12 dont **comptage unique des nuits à bord** (RG-05) et **densité du calendrier** (RG-34), géographie RG-13…RG-20, affectations RG-21…RG-25, registre déclaratif (DR-09), modèle §8 | EF-I, EF-J, EF-M, EF-F-10, §8, ENF-MAINT-01/02, ENF-PERF-02/03 | 100 % des règles du §7 testées hors interface (TST-01…TST-09, TST-24, TST-25) ; aucune micro-modification n'invalide le cache entier (A6, A25) ; une nuit à bord jamais comptée deux fois (A31) |
| MST-3 | **Intégrité des données** | écriture attendue et atomique, indicateur d'état, annulation/rétablissement, points de restauration, magasin de médias, quota | EF-S, EF-O, ENF-REL-01…06, DR-06 | FIX-03 et FIX-08 sans défaut ; aller-retour idempotent (A4, A17) |
| MST-4 | **Cohérence et aide** | panneau d'anomalies, **réparation automatique branchée sur la liste des orphelins**, actions correctives unitaires et en lot, assistant, diagnostic, aide hors connexion | EF-Q, EF-U, §7.4 | TST-12 et TST-16 ; chaque anomalie porte une action, KPI-3 à 100 % (A7, A16, A24) |
| MST-5 | **Interface et modes** | écrans INT-01…INT-13, mode Voyageur, frise, carte complète, palette accessible, carnet | EF-B…EF-H, EF-K, EF-N, EF-P, EF-R, INT | parcours CJ-1…CJ-6 joués de bout en bout (A9, A13, A18, A19, A23, A29) |
| MST-6 | **Accessibilité et hors-ligne** | WCAG AA (DR-10), ressources locales, pré-cache, préparation terrain, vocabulaire par clé | §6-W, ENF-A11Y, ENF-OFF, ENF-L10N | FIX-02, FIX-07, TST-11, TST-14, TST-17 (A11, A12, A14, A20) |
| MST-7 | **Migration et compatibilité** | table §8.4, versionnement, registre de voyages (DR-03), archive v3 (CTR-01), assainissement du code (fichiers orphelins, API fantômes, fonctions dupliquées) | §8.4, CTR-01/06/07, EF-A, EF-T-08/09 | FIX-10 + reprise réussie des fichiers v2 de test et de FIX-11 (A8, A10, A15, A27, A28) |

### 14.2 Règles de séquencement

1. MST-1 et MST-2 passent **avant** toute refonte d'écran : corriger l'affichage d'une valeur fausse ne la
   rend pas juste.
2. Aucun lot n'est déclaré clos sans que ses tests soient exécutés et consignés (KPI-5, §15).
3. Un défaut découvert sur un lot précédent est corrigé dans le lot courant, pas reporté.
4. Chaque lot se termine par une **démonstration sur un cas réel** : import d'un fichier v2 existant et
   production de son carnet (étape PAS-2 du guide).
5. La v2 reste utilisable jusqu'à la recette complète de MST-7 : aucune migration obligatoire avant ce point.
6. Les dix arbitrages du §12 sont **réunis avant MST-2** : DR-03, DR-04, DR-06 et DR-09 ne sont pas
   rétrovisibles sans reprendre le modèle de données ni l'architecture des règles.

### 14.3 Chemin critique

```
MST-1 (confiance) ─┬─> MST-2 (moteur) ─┬─> MST-3 (intégrité) ──> MST-7 (migration)
                   │                    └─> MST-4 (cohérence) ─┐
                   └─> MST-6 (hors-ligne, indépendant)        ├─> MST-5 (écrans) ─> recette §15
                                                              └─> MST-6 (accessibilité écrans)
```

Un lot peut être livré sans les suivants : après MST-1, l'application est utilisable et déjà plus sûre ;
après MST-2 et MST-3, les chiffres affichés sont justes ; ce n'est qu'à partir de MST-5 que l'ergonomie change.

## 15. Recette et jeux d'essai

### 15.1 Jeux de données de référence (FIX-)

| ID | Jeu | Description | Couvre |
|---|---|---|---|
| FIX-01 | **Import hostile** | JSON nu avec coordonnées hors domaine, valeurs `null` numériques, URL en `javascript:`, balisage dans les descriptions, références croisées fausses, identifiants en double, champs inconnus | A2, A3, A5, A22, EF-T-02…05, ENF-SEC-04 |
| FIX-02 | **Hors connexion** | parcours CJ-5 complet réseau coupé, avec et sans pré-cache ; journal réseau relevé pendant la session | A12, ENF-OFF-01…05, EG-6 |
| FIX-03 | **Arrêt brutal** | extinction de l'onglet pendant une écriture, pendant un import, pendant un calcul de distances, puis reprise | A4, ENF-REL-02/03, EF-S-06 |
| FIX-04 | **Services en échec** | annuaire et routage simulés en erreur, délai dépassé, limitation de débit ; fournisseurs de remplacement branchés | A15, EF-L-03/04, EF-M-04, CTR-05, ENF-REL-07 |
| FIX-05 | **Jeu piégé** | 40 contenus de données conçus pour être exécutés (HTML, gestionnaires d'événement, URL exotiques, 10 000 caractères, texte de droite à gauche) | A1, A21, ENF-SEC-01/02 |
| FIX-06 | **Rendu dégradé** | voyage volontairement incohérent (points sans jour, secteurs sans ancre, jours hors plage) : contrôle des mentions « — » et des messages | A5, A22, EF-R-05, §7.5-1 |
| FIX-07 | **Éphémérides** | 48 dates × 12 latitudes, lever/coucher/crépuscule comparés à une table de référence (tolérance 2 minutes) | A11, EF-N-01/05 |
| FIX-08 | **Médias et quota** | 200 photos, quota simulé saturé, aperçu masqué à l'enregistrement, export au-delà de la limite | A4, A17, EF-O-01…07, ENF-REL-06 |
| FIX-09 | **Charge** | 18 secteurs, 30 jours, 300 points, 40 photos, 1 200 entrées de cache | §11.1 (toutes mesures), §8.5 |
| FIX-10 | **Migration** | les 5 fichiers v2 du dépôt + 3 archives v1 reconstituées + 1 archive v3 | §8.4, CTR-07, TST-20 |
| FIX-11 | **Cas réel de nuit** | `georgie_armenie.pvi` : 6 secteurs (6/3/1/1/1/1 nuits) pour 14 nuits, **train de nuit d'une nuit** entre le premier secteur (Tbilissi) et le second (Erevan), 30 points rattachés ; J0 = 02/05/2027 | A31, RG-01, RG-05, RG-09, INV-11, EF-J-07, TST-24 |

### 15.2 Cas de recette (TST-)

| ID | Cas | Vérifie | Issue attendue |
|---|---|---|---|
| TST-01 | Cadenas du calendrier : 3 secteurs, nuits 2/0/3, une nuit à bord de 2 | RG-01…RG-09 | dates conformes au §7.1, aucune date écrite en stockage |
| TST-02 | Changement de J0 de +13 jours | RG-10, PRES-01 | seules les dates bougent ; structure, durées, couleurs identiques |
| TST-03 | Deux hébergements dans un secteur, nuits portées par le second | EF-E-03, RG-07 | hébergement retenu explicite, nuits comptées, anomalie disparue |
| TST-04 | Secteur sans hébergement encadré de deux secteurs pleins | EF-J-04, RG-06 | journée de passage créée, alerte proposée, aucune saisie bloquée |
| TST-05 | Point affecté à deux journées, puis à une journée **et** une liaison | RG-21, INV-1 | refus, anomalie RG-32, trois corrections proposées |
| TST-06 | Kilomètres d'un secteur et d'un jour comprenant deux liaisons | RG-18…RG-20 | journée d'arrivée incluse, aucun double comptage |
| TST-07 | Secteur dont aucune entité n'a de position | RG-07 | mention « secteur sans ancre », aucune valeur par défaut |
| TST-08 | Les 8 modes de transport, dans le panneau, la fiche et le carnet | §7.2.1, RG-14, EG-1 | aucune divergence entre les trois contextes |
| TST-09 | Calcul, puis déplacement d'un point intermédiaire, puis recalcul | RG-17, EF-M-05 | une seule requête au second appel pour les tronçons inchangés |
| TST-10 | Calcul de 34 trajets, puis annulation en cours | EF-M-03/04 | annonce préalable, progression, aucune requête après annulation |
| TST-11 | Création complète d'un voyage au clavier seul | ENF-A11Y-01, EF-W-01…03 | CJ-1 terminé sans souris, focus jamais perdu |
| TST-12 | Contrôle de cohérence après modification, dans les deux modes | EF-Q-01/02/08 | compteur identique et à jour dans les deux modes |
| TST-13 | Trois allers-retours export → import consécutifs | ENF-REL-04, EF-T-09 | document équivalent, aucun écart consigné |
| TST-14 | Palette : 20 secteurs, contraste et distinction | ENF-A11Y-02/03, EF-D-03/04 | tous les seuils respectés, en clair comme en sombre |
| TST-15 | 200 créations d'entités en série | RG-25 | zéro collision d'identifiant |
| TST-16 | Rapports d'import et de correction consultables après coup | CTR-03, EF-U-05 | rapports accessibles, nommant chaque entité concernée |
| TST-17 | Thème sombre, fond de carte et messages système | EF-K-09, EF-W-05 | carte lisible, aucun appel de ressource manquant |
| TST-18 | Six rubriques du carnet sur un voyage partiel | EF-R-01, RG-23 | rubriques présentes, numérotation identique à l'écran |
| TST-19 | Comparaison écran / carnet sur FIX-09 | EF-R-03/04/05 | mêmes totaux, mêmes horaires, aucune valeur technique affichée |
| TST-20 | Non-régression du contrat métier après migration | §5 PRES-01…13, §13.3 | les treize préservations vérifiées une à une |
| TST-21 | Dépassement des capacités annoncées | §8.5 | refus ou pagination motivés, aucun gel de l'interface |
| TST-22 | Contrôle statique du code | ENF-MAINT-02/03/04/05 | 0 fichier orphelin, 0 fonction homonyme masquée, 0 règle écrite deux fois |
| TST-23 | Alignement du guide embarqué | §13.2 (EG-1…EG-6), EF-U-02 | chaque ligne du registre est close, guide corrigé ou exigence appliquée |
| TST-24 | **Chaîne de nuits à bord** sur FIX-11 et ses variantes : nuit d'une nuit entre deux secteurs, train de 2 nuits, transit de jour, nuit à bord dès la liaison d'accès, nuit à bord sur la liaison de retour | RG-01, RG-02, RG-05, RG-08, RG-09, RG-34, INV-11, EF-J-01, EF-J-07, PRES-05 | Erevan (2ᵉ secteur) démarre J+7 = 09/05/2027 ; 15 journées et 15 pastilles ; chaque J+0…J+14 porte **exactement un** secteur, aucune journée « hors secteur » ; un train de 2 nuits décale de **+2 jours et non +4** ; un transit de jour ne décale de rien ; la nuit du retour ne crée pas de 16ᵉ journée |
| TST-25 | Deux liaisons posées le même jour, puis contrôle des seuils annoncés (points max par jour, distance max entre secteurs) | EF-F-10, EF-Q-09, RG-21, §13.2 | refus à l'écriture motivé avec proposition de décaler au lendemain ; tout seuil annoncé est appliqué, ou retiré du guide |

### 15.3 Conditions de publication

La v3 est publiée quand, **et seulement quand** :

1. les 31 lignes du §13.1 et les 6 lignes du §13.2 sont closes et vérifiées par le test indiqué — les lignes
   marquées « clos en v2.6 » (A2, A22, A31) sont reverifiées en **non-régression**, elles ne rouvrent pas ;
2. les 25 cas de §15.2 et les 11 jeux de §15.1 sont exécutés, résultats consignés dans le dossier de recette ;
3. les 7 indicateurs de §1.3 sont au vert (KPI-1 à KPI-7), mesures relevées sur FIX-09 ;
4. les six parcours CJ-1…CJ-6 sont jouables sur un téléphone, hors connexion, sans souris ;
5. la liste des dérogations accordées (arbitrages §12 retenus contre l'avis du cahier, exigences SHOULD non
   tenues, écarts WCAG acceptés) est **publiée dans le document de livraison**, avec pour chacune la raison
   et la date de relecture ;
6. une migration v2 → v3 a été conduite sur un voyage réel de l'utilisateur, rapport d'import sans écart
   bloquant, et carnet produit identique à celui de l'écran.

## 16. Risques, limites et annexes

### 16.1 Risques du projet (RIS-)

| ID | Risque | Prob. | Impact | Parade exigée |
|---|---|---|---|---|
| RIS-1 | Refonte trop vaste, jamais livrée | élevée | deux versions inutilisables | lotissement §14 ; chaque lot livrable et utilisable seul ; MST-1 seul déjà utile |
| RIS-2 | Le nouveau moteur recrée les duplications de la v2 | moyenne | retour de EG-1, EG-2 | ENF-MAINT-02, registre déclaratif DR-09, TST-08 et TST-22 |
| RIS-3 | Dépendance accrue aux services externes (routage, tuiles) | moyenne | hors-ligne dégradé, quotas payants | CTR-05 (bascule de fournisseur), ENF-OFF-03, repli annoncé RG-15 |
| RIS-4 | Perte de données pendant la migration | faible | irréversible pour l'utilisateur | MST-3 avant MST-7, aucune écriture avant validation (EF-T-03), copie de secours CTR-06 |
| RIS-5 | Accessibilité traitée en fin de chantier | élevée | refonte des composants, hors délai | ENF-A11Y dans les critères de sortie de MST-5 et MST-6, aucun lot « accessibilité » isolé |
| RIS-6 | Multi-voyages ajouté trop tard | moyenne | imports destructifs permanents | DR-03 tranché avant MST-2 ; modèle §8 sans hypothèse « un seul voyage » |
| RIS-7 | Cahier devenu document d'intention non suivi | moyenne | le produit reproduit la v2 | §13 comme liste de contrôle de sortie, KPI-5 (recette consignée) |
| RIS-8 | Coût de reprise trop élevé pour une personne seule | moyenne | abandon du chantier | DR-04 (aucun cadre imposé), domaine isolé testable, aucun état d'interface dans le document |

### 16.2 Limites assumées de la v3

1. **Pas de synchronisation entre appareils** : une copie par navigateur, l'échange se fait par fichier (POUT-1).
2. **Pas de calcul de durée pour les modes non routables** (train, bateau, avion) : la table §7.2.1 est une
   limite de service, pas un oubli ; l'affichage le dit (RG-15).
3. **Le hors connexion des cartes reste borné** à la zone préparée ; au-delà, la carte est annoncée vide (EF-K-09).
4. **Aucune donnée d'occupation réelle** (horaires d'ouverture, fermeture exceptionnelle) : la v3 ne devient
   pas un service d'information touristique (POUT-4).
5. **Les photos sont réduites** : l'original n'est pas conservé par l'application (EF-O-01, DR-06).
6. **Un seul utilisateur à la fois sur un voyage** : pas d'édition simultanée ; le rapport d'import signale
   seulement une divergence entre deux versions d'un même voyage.
7. **La qualité d'un import dépend du générateur externe** : la v3 valide et signale (CTR-02/03), elle
   n'invente pas la description absente.

### 16.3 Inventaire des constantes métier à regrouper (ENF-MAINT-05)

Une seule table de réglages ; chaque ligne indique la règle qu'elle alimente, pour éviter la dispersion
constatée en v2 (A13).

| Constante | Valeur par défaut | Réglable ? | Référence |
|---|---|---|---|
| Rayon de confort d'un secteur | 50 km | oui, par voyage et par hébergement | RG-13, EF-Q-09 |
| Seuil de proposition de regroupement | 30 points libres dans un secteur | oui | EF-P-01 |
| Seuil de saturation de la palette | 12 secteurs | oui | EF-D-07 |
| Écart perceptuel minimal entre couleurs | ΔE (CIE76) ≥ 25 | oui | ENF-A11Y-03, EF-D-03 |
| Arrondi des coordonnées dans l'empreinte de calcul | 10⁻⁴ degré | non | RG-17 |
| Unité de stockage des durées | minute entière | non | DON-02 |
| Dimension maximale d'une photo conservée | 1 600 px | oui | EF-O-01 |
| Bandeau de pré-cache cartographique | 20 km de part et d'autre du tracé | oui | ENF-OFF-03 |
| Profondeur de la file d'annulation | 50 actions | non | EF-S-04 |
| Points de restauration conservés | 5 | non | EF-S-06 |
| Entrées du journal local | 200 | non | EF-S-05 |
| Tolérance des horaires de soleil | 2 minutes | non | EF-N-05, FIX-07 |
| Limites d'import | 100 Mo de fichier, 50 Mo décodé, 100 000 entités | non | ENF-SEC-04 |
| Capacités maximales d'un voyage | table §8.5 | non | §8.5 |
| Liste des interdits appliqués par défaut | celle du §7.5 | oui | §7.5, CTR-02 |

### 16.4 Glossaire métier (GT-)

| ID | Terme v3 | Définition | Ce que ce n'est **pas** |
|---|---|---|---|
| GT-1 | **Secteur** | étape géographique du parcours, définie par une ancre et un nombre de nuits | un regroupement automatique de points (GT-8) |
| GT-2 | **Ancre** | position de référence d'un secteur, servant aux distances et au rattachement | le centre géographique calculé |
| GT-3 | **Hébergement retenu** | hébergement dont les nuits et la position construisent le calendrier d'un secteur | le seul hébergement possible du secteur |
| GT-4 | **Transit** | liaison entre deux secteurs, avec mode, points d'étape et nuits à bord | un point d'intérêt de la journée |
| GT-5 | **Nuit à bord** | nuit passée en transport, qui se substitue aux nuits d'hôtel sans les effacer | une annulation d'hébergement |
| GT-6 | **Point d'intérêt** | lieu visité, affecté à une journée ou posé sur un transit, avec durée de visite | un bon plan (GT-7) |
| GT-7 | **Bon plan** | adresse utile non programmée dans le parcours | un point sans intérêt |
| GT-8 | **Groupe** | ensemble de points présentés et ordonnancés comme un seul point d'une journée | un secteur |
| GT-9 | **Réservoir** | liste des points non affectés à une journée ni posés sur un transit | une corbeille |
| GT-10 | **Frise des jours** | navigation temporelle J+0…J+n, une pastille par jour | un calendrier mensuel |
| GT-11 | **Amplitude disponible** | temps utilisable d'une journée, entre heure de départ et heure limite | la durée du trajet |
| GT-12 | **Anomalie** | écart à une règle du §7, avec gravité et correction proposée | une erreur bloquante |
| GT-13 | **Empreinte de calcul** | clé d'une valeur calculée : profil + suite de coordonnées + version du service | un identifiant de point |
| GT-14 | **Carnet** | édition imprimable du voyage, produite par le même moteur que l'écran | une capture d'écran |
| GT-15 | **Mode Concepteur / Voyageur** | deux présentations des mêmes données : édition complète, ou consultation de terrain | deux jeux de données différents |
| GT-16 | **Interdit** | catégorie de lieu exclue par configuration du positionnement, du tracé ou des horaires | une interdiction légale |

### 16.5 Équivalence de vocabulaire v2 → v3

| Code v2 | Terme v3 | Code v2 | Terme v3 |
|---|---|---|---|
| `zone` | secteur | `spot` | point d'intérêt |
| `hotel` | hébergement | `subSpot` | sous-point |
| `transit`, `routeSegment` | transit, liaison | `bp` | bon plan |
| `customCluster` | groupe | `unassigned` | réservoir |
| `dayIndex` | numéro de jour (J+n) | `routeData` | cache de calcul |
| `roadbook` | carnet | `plannerMode` | mode Concepteur |
| `travelMode` | mode Voyageur | `startDate` | date de départ (J0) |

### 16.6 Documents sources et entretien du cahier

| Document | Rôle | Règle d'entretien |
|---|---|---|
| le présent cahier | référence d'exigence | toute exigence nouvelle reçoit un ID de sa famille ; une exigence supprimée garde son ID marqué « abandonnée », avec la raison |
| `DOC_RETRO_CONCEPTION.md` | état réel de la v2 | source des constats `A-` ; n'est pas réécrit pour la v3 |
| `DOC_REVERSE.md` | preuves d'exécution et correctifs déjà appliqués | source des mesures de palette et des limites connues |
| `help.html` | expression utilisateur du besoin | doit rester aligné sur le registre §13.2 à chaque livraison |
| `prompt.txt` | intention et contrat de génération | base de `CTR-02` ; ses écarts sont consignés en `EG-` |

**Fin du cahier.** Chaque famille d'identifiants (`OBJ`, `KPI`, `CJ`, `PER`, `PIN`, `POUT`, `HYP`, `PRES`,
`EF`, `RG`, `DON`, `INV`, `CTR`, `INT`, `ENF`, `DR`, `A`, `EG`, `FIX`, `TST`, `MST`, `RIS`, `GT`) est définie
dans une seule section, annoncée par le **Sommaire** en tête du document ; une exigence sans identifiant n'a
pas de valeur contractuelle.














