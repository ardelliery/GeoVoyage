/* ==========================================================================
   GeoVoyage - État de l'Application et Logique Métier (state.js)
   Version finale avec gestion complète du Night Transit (fromPoint / toPoint)
   ========================================================================== */

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(err => {
      console.log('Service Worker skipped/failed', err);
    });
  });
}

/* ==========================================================================
   SCHÉMA v2.6 — « attach » est la SEULE représentation du rattachement.
   Un point (spot ou bon plan) porte au plus UN rattachement :
     attach: { kind: 'day'|'transit', ref: cid, leg: transitId|null, seq: Number }
       kind : nature du conteneur (journée du jour J+n, ou trajet inter-sectoriel)
       ref  : identifiant canonique du conteneur — 'day:3' ou 'transit_z1_z2'
       leg  : trajet de rattachement (transportable, remappé par position) — null pour un jour
       seq  : position explicite dans la tournée du conteneur (sinon ordre de déclaration)
   Les champs v1 (target, dailyItineraries, dailyBonsPlans, transitSpotOrder) sont supprimés.
   ========================================================================== */
const STATE_SCHEMA_VERSION = 2;

let appState = {
  schemaVersion: STATE_SCHEMA_VERSION,
  viewMode: 'designer',
  name: "Mon Voyage GeoVoyage",
  pivotDate: "2025-11-22",
  currentSelectedDay: 0,
  activeTab: 'structure',
  departurePoint: { name: "Ollainville", lat: 48.591, lng: 2.217 },
  arrivalPoint: { name: "Arrivée", lat: 43.8333, lng: 5.7833 },
  customTransits: [],
  zones: [
    { id: 'z_manosque', name: 'Zone Manosque', desc: 'Secteur Manosque et environs', color: '#6366f1' }
  ],
  hotels: [
    { id: 'h_ibis_manosque', name: 'IBIS Manosque', zoneId: 'z_manosque', desc: '3 nuit(s)', nights: 3, lat: 43.8333, lng: 5.7833, radiusKm: 15, url: '' }
  ],
  spots: [
    { id: 's_beaune', name: 'Beaune', parentId: '', desc: 'Étape sur le trajet aller', lat: 47.0260, lng: 4.8400,
      attach: { kind: 'transit', ref: 'transit_dep_first', leg: 'transit_dep_first', seq: 0 } }
  ],
  bonsPlans: [
    { id: 'bp_mouette', title: 'La mouette à vélo', category: 'Conseil pratique', lat: 47.0260, lng: 4.8400, desc: '',
      attach: { kind: 'transit', ref: 'transit_dep_first', leg: 'transit_dep_first', seq: 1 } },
    { id: 'bp_rn7', title: 'Resto de la RN7', category: 'Restaurant', lat: 46.5667, lng: 4.9000, desc: '',
      attach: { kind: 'day', ref: 'day:1', leg: null, seq: 0 } }
  ],
  mapFocusMode: false,
  isCacheStale: false,
  routeCache: {}
};

let map = null;
let mapMarkers = [];
let routePolyline = null;
let mapPickMode = null;
let shouldFitBoundsOnce = true;

// === IndexedDB pour la persistance des données (fonctionne avec file://) ===
const DB_NAME = 'GeoVoyageDB';
const DB_STORE = 'appState';
const DB_VERSION = 2;
const STATE_KEY = 'mainState';
const STATE_BACKUP_KEY = 'mainState.v1.bak';

const LAST_MIGRATION = { report: null };

/**
 * Ouvre (et migre) la base GeoVoyage.
 * La migration v1 -> v2 s'exécute OBLIGATOIREMENT dans la transaction 'versionchange'
 * fournie par onupgradeneeded : il est interdit d'y rappeler indexedDB.open()
 * (la base y est verrouillée jusqu'à la fin de la montée de version).
 */
function openGeoVoyageDb() {
  return new Promise((resolve, reject) => {
    let request = null;
    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch (e) {
      reject(e);
      return;
    }

    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error(
      "Montée de version bloquée : fermez les autres onglets ouverts sur GeoVoyage puis rechargez."
    ));

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(DB_STORE)) {
        db.createObjectStore(DB_STORE);
        console.log("[IndexedDB] store créé");
        return;
      }
      if (event.oldVersion === 0 || event.oldVersion >= DB_VERSION) return;

      const store = event.target.transaction.objectStore(DB_STORE);
      const getReq = store.get(STATE_KEY);
      getReq.onsuccess = () => {
        const raw = getReq.result;
        if (!raw || typeof raw !== 'object' || raw.schemaVersion === STATE_SCHEMA_VERSION) return;
        try {
          store.put(raw, STATE_BACKUP_KEY);
          const migrated = migrateStateV1ToV2(raw);
          store.put(migrated.state, STATE_KEY);
          LAST_MIGRATION.report = migrated.report;
          console.log("[Migration] v1 -> v2 : " + summarizeMigrationReport(migrated.report)
            + " — copie de sécurité : " + STATE_BACKUP_KEY);
        } catch (err) {
          console.error("[Migration] échec v1 -> v2 (original conservé dans " + STATE_BACKUP_KEY + ")", err);
        }
      };
      getReq.onerror = () => console.error("[Migration] lecture de l'état v1 impossible", getReq.error);
    };

    request.onsuccess = (event) => resolve(event.target.result);
  });
}

function saveToLocalStorage() {
  return openGeoVoyageDb().then((db) => new Promise((resolve) => {
    let settled = false;
    const finish = (err) => {
      if (settled) return;
      settled = true;
      try { db.close(); } catch (e) { /* déjà fermé */ }
      if (err) console.error("Erreur de sauvegarde IndexedDB", err);
      resolve();
    };
    try {
      const transaction = db.transaction([DB_STORE], 'readwrite');
      transaction.objectStore(DB_STORE).put(appState, STATE_KEY);
      transaction.oncomplete = () => finish(null);
      transaction.onerror = () => finish(transaction.error);
      transaction.onabort = () => finish(transaction.error);
    } catch (e) {
      finish(e);
    }
  }));
}

async function loadFromLocalStorage() {
  let db = null;
  try {
    db = await openGeoVoyageDb();
  } catch (e) {
    console.error("Erreur IndexedDB lors du chargement", e);
    return false;
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      try { db.close(); } catch (e) { /* déjà fermé */ }
      resolve(value);
    };

    try {
      const transaction = db.transaction([DB_STORE], 'readonly');
      const getRequest = transaction.objectStore(DB_STORE).get(STATE_KEY);

      getRequest.onsuccess = () => {
        const raw = getRequest.result;
        if (!raw || typeof raw !== 'object') {
          console.warn("[IndexedDB] Aucune donnée sauvegardée trouvée");
          finish(false);
          return;
        }
        appState = normalizeState(raw);
        console.log("[IndexedDB] === DONNÉES CHARGÉES (schéma v" + (appState.schemaVersion || '?') + ") ==="
          + " | zones: " + (appState.zones?.length || 0)
          + " | spots: " + (appState.spots?.length || 0)
          + " | bons plans: " + (appState.bonsPlans?.length || 0));
        finish(true);
      };

      getRequest.onerror = () => {
        console.error("Erreur lors de la lecture IndexedDB", getRequest.error);
        finish(false);
      };
      transaction.onabort = () => {
        console.error("Transaction de lecture interrompue", transaction.error);
        finish(false);
      };
    } catch (e) {
      console.error("Erreur de chargement IndexedDB", e);
      finish(false);
    }
  });
}

/* ==========================================================================
   RATTACHEMENTS (attach) — PRIMITIVES UNIQUES — v2.6
   Toute écriture du rattachement passe par setAttachment() : il ne peut plus
   exister deux chemins d'écriture divergents (cause de FON-054 / FON-124 / FON-132).
   Un item (spot ou bon plan) porte 0 ou 1 rattachement ; le détacher ne supprime
   jamais l'item, qui reste dans la banque.
   ========================================================================== */

const ATTACH_KIND = { DAY: 'day', TRANSIT: 'transit' };
const ITEM_TYPE = { SPOT: 'spot', BONPLAN: 'bonplan' };

function dayCid(day) { return ATTACH_KIND.DAY + ':' + Number(day); }
function isDayCid(cid) { return typeof cid === 'string' && cid.indexOf(ATTACH_KIND.DAY + ':') === 0; }
function dayFromCid(cid) {
  if (!isDayCid(cid)) return null;
  const n = Number(String(cid).slice(ATTACH_KIND.DAY.length + 1));
  return Number.isFinite(n) ? n : null;
}

function attachmentFromCid(cid) {
  const value = String(cid);
  return isDayCid(value)
    ? { kind: ATTACH_KIND.DAY, ref: value, leg: null, seq: 0 }
    : { kind: ATTACH_KIND.TRANSIT, ref: value, leg: value, seq: 0 };
}

function itemListOf(state, itemType) {
  const s = state || appState;
  const list = itemType === ITEM_TYPE.BONPLAN ? s.bonsPlans : s.spots;
  return Array.isArray(list) ? list : [];
}

function findItem(itemType, id, state) {
  return itemListOf(state, itemType).find(it => it && it.id === id) || null;
}

function getAttachment(item) { return (item && item.attach) ? item.attach : null; }
function cidOfItem(item) { return (item && item.attach && item.attach.ref) ? String(item.attach.ref) : null; }
function isItemAttached(item) { return !!cidOfItem(item); }

function forEachItem(fn, state) {
  [ITEM_TYPE.SPOT, ITEM_TYPE.BONPLAN].forEach(type => {
    itemListOf(state, type).forEach(item => fn(item, type));
  });
}

/** Un cid est valide s'il désigne une journée existante ou un trajet existant. */
function isValidCid(cid, state) {
  if (!cid) return false;
  const value = String(cid);
  const day = dayFromCid(value);
  if (day !== null) return Number.isInteger(day) && day >= 0 && day < getTotalDays(state);
  return getTransits(state).some(t => t && t.id === value);
}

/**
 * Séquence ordonnée des items d'un conteneur : [{ itemType, id, item, seq }]
 * Ordre : seq explicite quand elle existe, sinon ordre de déclaration.
 */
function getContainerSequence(cid, state) {
  if (!cid) return [];
  const value = String(cid);
  const rows = [];
  forEachItem((item, type) => {
    if (!item.attach || String(item.attach.ref || '') !== value) return;
    const seq = Number.isFinite(item.attach.seq) ? Number(item.attach.seq) : Number.MAX_SAFE_INTEGER;
    rows.push({ itemType: type, id: item.id, item: item, seq: seq, decl: rows.length });
  }, state);
  rows.sort((a, b) => (a.seq - b.seq) || (a.decl - b.decl));
  return rows;
}

function getContainerItemIds(cid, state) {
  return getContainerSequence(cid, state).map(r => ({ itemType: r.itemType, id: r.id }));
}

/** Recalcule seq = position (0..n-1) pour tout un conteneur. */
function resequenceContainer(cid, state) {
  if (!cid) return;
  getContainerSequence(cid, state).forEach((row, index) => {
    if (row.item.attach.seq !== index) row.item.attach.seq = index;
  });
}


/**
 * SEULE ÉCRITURE DU RATTACHEMENT.
 * @param {string} itemType  'spot' | 'bonplan'
 * @param {string} id        identifiant de l'item
 * @param {string|null} cid  conteneur cible ('day:3' / identifiant de trajet) ou null pour libérer
 * @returns {{ok:boolean, previous:Object|null, cid:string|null, message:string}}
 */
function setAttachment(itemType, id, cid, state) {
  const s = state || appState;
  const item = findItem(itemType, id, s);
  if (!item) return { ok: false, previous: null, cid: null, message: 'Élément introuvable.' };

  const nextCid = cid ? String(cid) : null;
  if (nextCid && !isValidCid(nextCid, s)) {
    return { ok: false, previous: item.attach || null, cid: cidOfItem(item), message: 'Conteneur inexistant : rattachement inchangé.' };
  }

  const previous = item.attach
    ? { kind: item.attach.kind, ref: String(item.attach.ref), leg: item.attach.leg || null }
    : null;

  const seq = nextCid ? getContainerSequence(nextCid, s).length : 0;
  item.attach = nextCid ? Object.assign(attachmentFromCid(nextCid), { seq: seq }) : null;

  if (previous && previous.ref !== nextCid) resequenceContainer(previous.ref, s);
  if (nextCid) resequenceContainer(nextCid, s);

  return {
    ok: true,
    previous: previous,
    cid: nextCid,
    message: nextCid ? 'Rattachement enregistré.' : 'Point rendu libre — il reste dans la banque.'
  };
}

/** Détacher : l'item redevient libre, il n'est jamais supprimé du voyage. */
function removeAttachment(itemType, id, state) {
  return setAttachment(itemType, id, null, state);
}

/** Déplacer d'une position dans la tournée de son propre conteneur. */
function moveAttachment(itemType, id, direction, state) {
  const s = state || appState;
  const item = findItem(itemType, id, s);
  const cid = cidOfItem(item);
  if (!cid) return { ok: false, message: 'Aucun rattachement à réordonner.' };

  const rows = getContainerSequence(cid, s);
  const from = rows.findIndex(r => r.itemType === itemType && r.id === id);
  const to = from + Number(direction || 0);
  if (from < 0 || to < 0 || to >= rows.length) return { ok: false, message: 'Position déjà en bout de tournée.' };

  const moved = rows.splice(from, 1)[0];
  rows.splice(to, 0, moved);
  rows.forEach((row, index) => { row.item.attach.seq = index; });
  return { ok: true, cid: cid, index: to, message: 'Ordre de tournée mis à jour.' };
}

/**
 * ⇄ Basculer le point entre le trajet du jour et la tournée de la journée.
 * Message explicite quand le conteneur cible n'existe pas : rien n'est perdu,
 * l'utilisateur reste sur la page.
 */
function toggleAttachmentContainer(itemType, id, state) {
  const s = state || appState;
  const item = findItem(itemType, id, s);
  const cid = cidOfItem(item);
  if (!cid) return { ok: false, message: "Ce point n'a aucun rattachement à basculer." };

  const day = dayFromCid(cid);
  if (day !== null) {
    const legs = getLegsForDay(day, s);
    if (!legs.length) {
      return { ok: false, message: 'Aucun trajet ce jour-là : ajoutez une étape depuis un trajet, ou libérez le point.' };
    }
    return setAttachment(itemType, id, legs[0].id, s);
  }

  const transit = getTransits(s).find(t => t && t.id === cid);
  const targetDay = (transit && Number.isFinite(Number(transit.day)))
    ? Number(transit.day)
    : Number(s.currentSelectedDay || 0);
  return setAttachment(itemType, id, dayCid(targetDay), s);
}

/** Trajets du jour (un seul par construction, cf. getTransits). */
function getLegsForDay(day, state) {
  const wanted = Number(day);
  return getTransits(state).filter(t => t && Number(t.day) === wanted);
}

/**
 * Tournée du jour : étapes des trajets du jour (dans l'ordre des jambes), puis
 * points rattachés à la journée. Une liste, une numérotation, une somme.
 */
function getDayTour(day, state) {
  const rows = [];
  getLegsForDay(day, state).forEach(t => {
    getContainerSequence(t.id, state).forEach(r => {
      rows.push(Object.assign({}, r, { cid: t.id, kind: ATTACH_KIND.TRANSIT, transit: t }));
    });
  });
  getContainerSequence(dayCid(day), state).forEach(r => {
    rows.push(Object.assign({}, r, { cid: dayCid(day), kind: ATTACH_KIND.DAY, transit: null }));
  });
  return rows;
}

/** Libellé normalisé d'un trajet : « Trajet X → Y » (une seule formulation). */
function transitLabel(transit, state) {
  if (!transit) return 'Trajet inconnu';
  const ends = getTransitEnds(transit, state);
  if (ends.from && ends.to) return 'Trajet ' + ends.from.name + ' → ' + ends.to.name;
  return transit.name || String(transit.id);
}

/** Libellé lisible d'un conteneur ; null => « aucun rattachement ». */
function getContainerLabel(cid, state) {
  if (!cid) return 'Aucun rattachement — point libre';
  const day = dayFromCid(cid);
  if (day !== null) return 'Journée du ' + deltaToDateStr(day) + ' (J+' + day + ')';
  const transit = getTransits(state).find(t => t && t.id === String(cid));
  return transit ? transitLabel(transit, state) : 'Conteneur introuvable (' + cid + ')';
}

function attachLabel(attach, state) {
  if (!attach || !attach.ref) return 'Aucun rattachement — point libre';
  if (attach.kind === ATTACH_KIND.TRANSIT) return 'Étape de « ' + getContainerLabel(attach.ref, state) + ' »';
  return 'Étape de la ' + getContainerLabel(attach.ref, state);
}


/* ==========================================================================
   MIGRATION v1 -> v2 : attach redevient la seule représentation
   ========================================================================== */

/** Vrai si l'état porte encore au moins un champ de rattachement v1. */
function hasLegacyAttachments(s) {
  if (!s || typeof s !== 'object') return false;
  if (s.dailyItineraries || s.dailyBonsPlans || s.transitSpotOrder) return true;
  return itemListOf(s, ITEM_TYPE.SPOT).concat(itemListOf(s, ITEM_TYPE.BONPLAN))
    .some(it => it && Object.prototype.hasOwnProperty.call(it, 'target'));
}

/** Index des tables de rattachement v1 : itemId -> [{ ref: cid, seq }] */
function buildLegacyIndexes(s) {
  const idx = { day: {}, dayBp: {}, order: {} };
  Object.keys(s.dailyItineraries || {}).forEach(d => {
    (s.dailyItineraries[d] || []).forEach((id, i) => {
      (idx.day[id] = idx.day[id] || []).push({ ref: dayCid(d), seq: i });
    });
  });
  Object.keys(s.dailyBonsPlans || {}).forEach(d => {
    (s.dailyBonsPlans[d] || []).forEach((id, i) => {
      (idx.dayBp[id] = idx.dayBp[id] || []).push({ ref: dayCid(d), seq: i });
    });
  });
  // transitSpotOrder ne couvrait que les spots en v2.4 : un bon plan rattaché à un
  // trajet n'y figurait pas, son rang vient donc de son ordre de déclaration.
  Object.keys(s.transitSpotOrder || {}).forEach(tid => {
    idx.order[tid] = (s.transitSpotOrder[tid] || []).slice();
  });
  return idx;
}

/** En cas de double affectation v1, la journée retenue est celle du secteur le plus proche. */
function resolveDayCollision(item, dayHits, s) {
  if (!dayHits || dayHits.length === 0) return null;
  if (dayHits.length === 1) return dayHits[0];
  let best = dayHits[0];
  let bestScore = Infinity;
  dayHits.forEach(hit => {
    const zone = getZoneForDay(dayFromCid(hit.ref), s);
    const anchor = zone ? getZoneAnchorPoint(zone.id, s) : null;
    const score = (anchor && Number.isFinite(item.lat) && Number.isFinite(item.lng))
      ? haversineDistanceKm(item.lat, item.lng, anchor.lat, anchor.lng)
      : Number.MAX_SAFE_INTEGER;
    if (score < bestScore) { bestScore = score; best = hit; }
  });
  return best;
}

/**
 * Convertit les traces v1 d'un item en un attach v2 (une seule relation).
 * Règle : le trajet gagne sur la journée (c'est lui qui portait la distance en
 * v2.4) et l'autre présence est signalée. Rien n'est détruit en silence : une
 * cible de trajet disparue reste visible, marquée orpheline, réparable en un clic.
 */
function buildSyntheticAttach(item, itemType, indexes, validTransits, s) {
  const legId = item.target ? String(item.target) : null;
  const dayHits = (itemType === ITEM_TYPE.BONPLAN ? indexes.dayBp : indexes.day)[item.id] || [];

  const presences = [];
  if (legId) {
    presences.push({
      ref: legId,
      seq: (indexes.order[legId] || []).indexOf(item.id),
      source: validTransits.indexOf(legId) === -1 ? 'target-mort' : 'target'
    });
  }
  dayHits.forEach(hit => presences.push({ ref: hit.ref, seq: hit.seq, source: 'table-jour' }));

  const transitPresence = presences.find(h => h.source === 'target');
  const dayPresence = resolveDayCollision(item, dayHits, s);
  const carrier = transitPresence || dayPresence || presences[0] || null;
  // Rang inconnu (bon plan rattaché à un trajet, absent de transitSpotOrder) :
  // il vient APRÈS les étapes explicitement ordonnées, comme en v2.4.
  const attach = carrier
    ? Object.assign(attachmentFromCid(carrier.ref), { seq: (carrier.seq >= 0 ? carrier.seq : Number.MAX_SAFE_INTEGER) })
    : null;

  return {
    attach: attach,
    ambiguous: presences.length > 1,
    orphan: !!legId && validTransits.indexOf(legId) === -1,
    carrier: carrier,
    hits: presences
  };
}

/** Tous les cid de conteneurs portant au moins un item (trajets + journées). */
function attachedContainerIds(s) {
  const set = [];
  forEachItem((item) => {
    const cid = cidOfItem(item);
    if (cid && set.indexOf(cid) === -1) set.push(cid);
  }, s);
  return set;
}

function dayCidsWithItems(s) {
  return attachedContainerIds(s).filter(isDayCid);
}

/**
 * ÉCRIT LA CONVERSION : fabrique attach à partir des tables v1 puis supprime
 * target / dailyItineraries / dailyBonsPlans / transitSpotOrder.
 * Idempotent : sur un état déjà v2, il valide les cibles et re-numérote les séquences.
 */
function normalizeAttachments(s) {
  const state = s || appState;
  const report = { built: 0, ambiguous: 0, orphan: 0, free: 0, details: [] };
  const legacy = hasLegacyAttachments(state);
  const validTransits = getTransits(state).map(t => t.id);
  const indexes = buildLegacyIndexes(state);

  forEachItem((item, type) => {
    if (!item || typeof item !== 'object') return;

    if (item.attach && item.attach.ref) {
      const cid = String(item.attach.ref);
      const day = dayFromCid(cid);
      if (day === null && validTransits.indexOf(cid) === -1) {
        item.attach.orphan = true;
        report.orphan++;
        report.details.push({ id: item.id, kind: 'trajet-disparu', from: cid });
      } else {
        delete item.attach.orphan;
      }
      if (day !== null) item.attach.leg = null;
      if (!Number.isFinite(item.attach.seq)) item.attach.seq = 0;
    } else if (legacy) {
      const synth = buildSyntheticAttach(item, type, indexes, validTransits, state);
      item.attach = synth.attach || null;
      if (synth.attach) {
        report.built++;
        if (synth.ambiguous) {
          report.ambiguous++;
          report.details.push({
            id: item.id,
            kind: 'double-affectation',
            from: synth.hits.map(h => h.ref + '(' + h.source + ')').join(' + ')
          });
        }
      } else {
        report.free++;
      }
      if (synth.orphan) {
        report.orphan++;
        if (item.attach) item.attach.orphan = true;
        report.details.push({ id: item.id, kind: 'trajet-disparu', from: String(item.target) });
      }
    } else {
      item.attach = item.attach || null;
      report.free++;
    }
    delete item.target;
  }, state);

  delete state.dailyItineraries;
  delete state.dailyBonsPlans;
  delete state.transitSpotOrder;

  attachedContainerIds(state).forEach(cid => resequenceContainer(cid, state));
  return report;
}

/** Résume un rapport de migration en une phrase lisible. */
function summarizeMigrationReport(report) {
  if (!report) return 'aucun rapport';
  const bits = [report.built + ' rattachement(s) converti(s)'];
  if (report.ambiguous) bits.push(report.ambiguous + ' double(s) affectation(s) résolue(s) au profit du trajet');
  if (report.orphan) bits.push(report.orphan + ' rattachement(s) orphelin(s) à réparer');
  bits.push(report.free + ' point(s) libre(s)');
  return bits.join(' · ');
}

/** Jeu d'épreuve complet : paquet v1 -> { state v2, rapport }. */
function migrateStateV1ToV2(raw) {
  const s = (raw && typeof raw === 'object') ? JSON.parse(JSON.stringify(raw)) : {};
  const legacySnapshot = {
    dailyItineraries: s.dailyItineraries || null,
    dailyBonsPlans: s.dailyBonsPlans || null,
    transitSpotOrder: s.transitSpotOrder || null,
    targets: itemListOf(s, ITEM_TYPE.SPOT).concat(itemListOf(s, ITEM_TYPE.BONPLAN))
      .filter(it => it && it.target).map(it => ({ id: it.id, target: it.target }))
  };
  const from = s.schemaVersion || 1;
  const report = normalizeAttachments(s);
  s.migration = {
    from: from,
    to: STATE_SCHEMA_VERSION,
    at: new Date().toISOString(),
    backupKey: STATE_BACKUP_KEY,
    legacy: legacySnapshot
  };
  return { state: normalizeState(s, { skipAttachmentMigration: true }), report: report };
}

/** Valeurs par défaut + mise à plat du schéma. Tout état manipulé passe par ici. */
function normalizeState(raw, options) {
  const s = (raw && typeof raw === 'object') ? raw : {};
  s.viewMode = s.viewMode === 'traveler' ? 'traveler' : 'designer';
  s.name = s.name || 'Mon Voyage GeoVoyage';
  s.pivotDate = s.pivotDate || new Date().toISOString().split('T')[0];
  const sel = Number(s.currentSelectedDay);
  s.currentSelectedDay = (Number.isFinite(sel) && sel >= 0) ? Math.floor(sel) : 0;
  s.activeTab = s.activeTab || 'structure';
  s.departurePoint = s.departurePoint || { name: 'Départ', lat: 48.591, lng: 2.217 };
  s.arrivalPoint = s.arrivalPoint || { name: 'Arrivée', lat: 43.8333, lng: 5.7833 };
  ['zones', 'hotels', 'bonsPlans'].forEach(key => { if (!Array.isArray(s[key])) s[key] = []; });
  if (!Array.isArray(s.customTransits)) s.customTransits = Object.values(s.customTransits || {});
  if (!Array.isArray(s.spots)) s.spots = [];
  s.spots.forEach(it => { if (it && it.parentId === undefined) it.parentId = ''; });
  s.mapFocusMode = !!s.mapFocusMode;
  s.isCacheStale = s.isCacheStale === undefined ? true : !!s.isCacheStale;
  s.routeCache = (s.routeCache && typeof s.routeCache === 'object') ? s.routeCache : {};

  if (!options || !options.skipAttachmentMigration) normalizeAttachments(s);
  s.schemaVersion = STATE_SCHEMA_VERSION;
  return s;
}

/* ==========================================================================
   GÉOMÉTRIE DES JAMBES — une seule résolution des extrémités, un seul mode de calcul
   ========================================================================== */

/**
 * Distance point → segment (approximation locale plane : suffisante pour un tri,
 * un seuil d'alerte et une suggestion de proximité).
 */
function distanceToSegmentKm(point, from, to) {
  if (!point || !from || !to) return Number.MAX_SAFE_INTEGER;
  if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng)) return Number.MAX_SAFE_INTEGER;
  const rad = Math.PI / 180;
  const kx = Math.cos((from.lat + to.lat) / 2 * rad) * 111.32;
  const ky = 110.57;
  const ax = from.lng * kx, ay = from.lat * ky;
  const bx = to.lng * kx, by = to.lat * ky;
  const px = point.lng * kx, py = point.lat * ky;
  const dx = bx - ax, dy = by - ay;
  const lengthSq = dx * dx + dy * dy;
  let t = lengthSq ? ((px - ax) * dx + (py - ay) * dy) / lengthSq : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function usablePoint(p) {
  return (p && Number.isFinite(p.lat) && Number.isFinite(p.lng))
    ? { name: p.name || '', lat: p.lat, lng: p.lng }
    : null;
}

/**
 * Extrémités effectives d'un trajet { from, to } : SEUL chemin de résolution,
 * partagé par les distances, le sélecteur de rattachement et la cohérence.
 * Pas de repli sur departurePoint/arrivalPoint pour un trajet inter-sectoriel :
 * sans ancre, le trajet ne peut pas être calculé, et c'est voulu.
 */
function getTransitEnds(transit, s) {
  const state = s || appState;
  if (!transit) return { from: null, to: null };

  let from = null;
  let to = null;
  if (transit.id === 'transit_dep_first') {
    from = transit.fromPoint || state.departurePoint;
    to = transit.toPoint || (transit.toZone ? getZoneAnchorPoint(transit.toZone.id, state) : null);
  } else if (transit.id === 'transit_last_arr') {
    from = transit.fromPoint || (transit.fromZone ? getZoneAnchorPoint(transit.fromZone.id, state) : null);
    to = transit.toPoint || state.arrivalPoint;
  } else {
    from = transit.fromPoint || (transit.from ? getZoneAnchorPoint(transit.from.id, state) : null);
    to = transit.toPoint || (transit.to ? getZoneAnchorPoint(transit.to.id, state) : null);
  }
  return { from: usablePoint(from), to: usablePoint(to) };
}

/**
 * Distance ajoutée par les étapes d'un trajet (trajet plein, non tronçonné :
 * même règle de calcul qu'en v2.4).
 */
function getLegDetourKm(transit, rows, s) {
  const state = s || appState;
  if (!transit) return 0;
  const list = rows || getContainerSequence(transit.id, state);
  if (!list.length) return 0;
  const ends = getTransitEnds(transit, state);
  if (!ends.from || !ends.to) return 0;

  let prev = ends.from;
  let total = 0;
  list.forEach(row => {
    const item = (row && row.item) ? row.item : row;
    if (!item) return;
    total += haversineDistanceKm(prev.lat, prev.lng, item.lat, item.lng);
    prev = item;
  });
  return total + haversineDistanceKm(prev.lat, prev.lng, ends.to.lat, ends.to.lng);
}

/**
 * Position stable d'un trajet dans la séquence des secteurs :
 * aller = -1, inter-sectoriel = index de la zone de départ, retour = nombre de zones.
 * Un trajet hors séquence (ajout manuel) porte son identifiant : il n'est pas transportable.
 */
function getLegPosition(transit, s) {
  const state = s || appState;
  if (!transit) return null;
  if (transit.id === 'transit_dep_first') return 'pos:-1';
  if (transit.id === 'transit_last_arr') return 'pos:' + (state.zones || []).length;

  const zones = state.zones || [];
  const fromId = transit.from ? transit.from.id : (transit.fromZone ? transit.fromZone.id : null);
  const fromIdx = zones.findIndex(z => z.id === fromId);
  if (fromIdx >= 0) return 'pos:' + fromIdx;

  const toId = transit.to ? transit.to.id : (transit.toZone ? transit.toZone.id : null);
  const toIdx = zones.findIndex(z => z.id === toId);
  if (toIdx > 0) return 'pos:' + (toIdx - 1);

  return 'id:' + transit.id;
}

/** Image { transitId -> position } à prendre AVANT toute mutation de la séquence des secteurs. */
function legPositionsSnapshot(s) {
  const state = s || appState;
  const snapshot = {};
  getTransits(state).forEach(t => { snapshot[t.id] = getLegPosition(t, state); });
  return snapshot;
}

/**
 * Après permutation / insertion / suppression de secteurs, le rattachement suit la
 * POSITION de la jambe et non plus son identifiant : « A → B » et « B → A » occupent
 * la même position et le point reste attaché. Une position disparue n'est JAMAIS
 * effacée : elle devient une réparation proposée dans l'analyse de cohérence.
 */
function remapAttachmentsByLegPosition(previousPositions, s) {
  const state = s || appState;
  const transits = getTransits(state);
  const byPosition = {};
  transits.forEach(t => {
    const position = getLegPosition(t, state);
    if (position && byPosition[position] === undefined) byPosition[position] = t.id;
  });
  const validIds = transits.map(t => t.id);
  const result = { kept: 0, moved: 0, orphans: [] };

  forEachItem((item) => {
    const attach = item.attach;
    if (!attach || attach.kind !== ATTACH_KIND.TRANSIT) return;

    const legId = attach.leg ? String(attach.leg) : String(attach.ref);
    const knownLeg = validIds.indexOf(legId) !== -1;
    let position = previousPositions ? previousPositions[legId] : undefined;
    if (position === undefined && knownLeg) {
      position = getLegPosition(transits.find(t => t.id === legId), state);
    }
    const transportable = position !== undefined && position !== null && String(position).indexOf('id:') !== 0;
    const nextLegId = transportable ? byPosition[position] : null;

    if (!nextLegId) {
      if (validIds.indexOf(String(attach.ref)) === -1) {
        attach.orphan = true;
        attach.leg = legId;
        result.orphans.push({ id: item.id, from: String(attach.ref) });
      }
      return;
    }

    const changed = String(attach.ref) !== String(nextLegId);
    attach.ref = String(nextLegId);
    attach.leg = String(nextLegId);
    attach.kind = ATTACH_KIND.TRANSIT;
    delete attach.orphan;
    if (changed) result.moved++; else result.kept++;
  }, state);

  attachedContainerIds(state).forEach(cid => resequenceContainer(cid, state));
  return result;
}

/** Réparation d'un orphelin : le trajet dont le tracé passe le plus près du point. */
function nearestLegForItem(item, s) {
  const state = s || appState;
  let best = null;
  getTransits(state).forEach(t => {
    const ends = getTransitEnds(t, state);
    if (!ends.from || !ends.to) return;
    const distanceKm = distanceToSegmentKm(item, ends.from, ends.to);
    if (!best || distanceKm < best.distanceKm) best = { transit: t, distanceKm: distanceKm };
  });
  return best;
}

/** Nom affichable, quel que soit le type d'item. */
function itemName(item) {
  if (!item) return '(sans nom)';
  return item.name || item.title || '(sans nom)';
}

/* ==========================================================================
   CONSTATS DE COHÉRENCE — recalculés depuis attach seul, avec action de réparation
   ========================================================================== */
const COHERENCE = { LEG_OFF_TRACK_KM: 60 };

function scanCoherenceIssues(s) {
  const state = s || appState;
  const transits = getTransits(state);
  const totalDays = getTotalDays(state);
  const issues = { orphans: [], offTrack: [], outOfRange: [], free: 0 };

  forEachItem((item, type) => {
    const attach = item.attach;
    if (!attach || !attach.ref) { issues.free++; return; }

    const cid = String(attach.ref);
    const day = dayFromCid(cid);
    if (day !== null) {
      if (day >= totalDays) {
        issues.outOfRange.push({ itemType: type, id: item.id, name: itemName(item), cid: cid, day: day, totalDays: totalDays });
      }
      return;
    }

    const transit = transits.find(t => t.id === cid);
    if (!transit) {
      issues.orphans.push({ itemType: type, id: item.id, name: itemName(item), cid: cid });
      return;
    }

    const ends = getTransitEnds(transit, state);
    if (ends.from && ends.to) {
      const distanceKm = distanceToSegmentKm(item, ends.from, ends.to);
      if (distanceKm > COHERENCE.LEG_OFF_TRACK_KM) {
        issues.offTrack.push({ itemType: type, id: item.id, name: itemName(item), cid: cid, distanceKm: distanceKm });
      }
    }
  }, state);

  return issues;
}

/* ==========================================================================
   RETOUR UTILISATEUR — une écriture, un message, une porte de sortie
   ========================================================================== */
let appFeedbackTimer = null;

function showAppFeedback(html) {
  const bar = document.getElementById('appFeedbackBar');
  const msg = document.getElementById('appFeedbackMessage');
  if (!bar || !msg) return;
  msg.innerHTML = html;
  bar.classList.remove('hidden');
  if (appFeedbackTimer) clearTimeout(appFeedbackTimer);
  appFeedbackTimer = setTimeout(hideAppFeedback, 7000);
}

function hideAppFeedback() {
  const bar = document.getElementById('appFeedbackBar');
  if (bar) bar.classList.add('hidden');
  if (appFeedbackTimer) { clearTimeout(appFeedbackTimer); appFeedbackTimer = null; }
}

/** Compte-rendu du remap de rattachements après mutation de la séquence des secteurs. */
function reportLegRemap(res) {
  if (!res) return;
  if (res.orphans.length) {
    showAppFeedback('<i class="fa-solid fa-triangle-exclamation mr-1 text-amber-500"></i>'
      + res.orphans.length + ' étape(s) se retrouvent sur un trajet disparu : '
      + 'réparation proposée dans l\'analyse de cohérence.');
  } else if (res.moved) {
    showAppFeedback('<i class="fa-solid fa-circle-check mr-1 text-emerald-600"></i>'
      + res.moved + ' rattachement(s) ont suivi leur trajet (position de jambe) : rien n\'a été perdu.');
  } else if (res.kept) {
    showAppFeedback('<i class="fa-solid fa-circle-check mr-1 text-emerald-600"></i>'
      + res.kept + ' étape(s) sont restées sur leur trajet.');
  }
}

/** Rapport de migration consommé une seule fois, au démarrage. */
function consumeMigrationReport() {
  const report = LAST_MIGRATION.report;
  LAST_MIGRATION.report = null;
  return report;
}

function loadDemoData() {
  if (appState.zones.length > 0 && !confirm("Voulez-vous charger la démo ? Cela remplacera votre voyage actuel.")) {
    return;
  }
  appState = normalizeState({
    viewMode: appState.viewMode || 'designer',
    activeTab: appState.activeTab || 'structure',
    currentSelectedDay: 0,
    name: "Voyage Provence Démo",
    pivotDate: "2025-11-22",
    departurePoint: { name: "Ollainville", lat: 48.591, lng: 2.217 },
    arrivalPoint: { name: "Zone Manosque (Arrivée)", lat: 43.8333, lng: 5.7833 },
    zones: [
      { id: 'z_manosque', name: 'Zone Manosque', desc: 'Secteur Manosque et environs', color: '#6366f1' }
    ],
    hotels: [
      { id: 'h_ibis_manosque', name: 'IBIS Manosque', zoneId: 'z_manosque', desc: '3 nuit(s)', nights: 3, lat: 43.8333, lng: 5.7833, radiusKm: 15, url: '' }
    ],
    customTransits: [],
    spots: [
      { id: 's_beaune', name: 'Beaune', parentId: '', desc: 'Étape posée sur le trajet aller', lat: 47.0260, lng: 4.8400,
        attach: { kind: 'transit', ref: 'transit_dep_first', leg: 'transit_dep_first', seq: 0 } },
      { id: 's_senanque', name: 'Abbaye de Sénanque', parentId: '', desc: 'Sortie depuis l\'hébergement', lat: 43.9316, lng: 5.2741,
        attach: { kind: 'day', ref: 'day:1', leg: null, seq: 0 } }
    ],
    bonsPlans: [
      { id: 'bp_mouette', title: 'La mouette à vélo', category: 'Conseil pratique', lat: 47.0260, lng: 4.8400, desc: '',
        attach: { kind: 'transit', ref: 'transit_dep_first', leg: 'transit_dep_first', seq: 1 } },
      { id: 'bp_rn7', title: 'Resto de la RN7', category: 'Restaurant', lat: 46.5667, lng: 4.9000, desc: '',
        attach: { kind: 'day', ref: 'day:1', leg: null, seq: 1 } }
    ]
  });
  const tripNameInput = document.getElementById('tripNameInput');
  if (tripNameInput) tripNameInput.value = appState.name;
  shouldFitBoundsOnce = true;
  invalidateRouteCache();
  renderApp();
  saveToLocalStorage();
}

function resetTrip() {
  if (!confirm("Voulez-vous vraiment effacer tout le voyage pour en planifier un nouveau ?")) return;
  appState = normalizeState({
    viewMode: appState.viewMode || 'designer',
    activeTab: appState.activeTab || 'structure',
    currentSelectedDay: 0,
    name: "Mon Voyage",
    pivotDate: appState.pivotDate,
    departurePoint: appState.departurePoint,
    arrivalPoint: appState.arrivalPoint,
    zones: [],
    hotels: [],
    spots: [],
    bonsPlans: [],
    customTransits: []
  });
  const tripNameInput = document.getElementById('tripNameInput');
  if (tripNameInput) tripNameInput.value = appState.name;
  shouldFitBoundsOnce = true;
  invalidateRouteCache();
  saveToLocalStorage();
  renderApp();
}

function haversineDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

/**
 * Résout le point géographique d'ancrage d'une zone :
 * 1. Priorité à l'hôtel de la zone s'il existe.
 * 2. Sinon, repli sur le point d'arrivée (toPoint) du transit menant à cette zone (ex: bus de nuit).
 * 3. Sinon, repli sur le point de départ (fromPoint) du transit quittant cette zone.
 */
function getZoneAnchorPoint(zoneId, state) {
  const appState = state || currentAppState();
  const hotel = appState.hotels.find(h => h.zoneId === zoneId);
  if (hotel && hotel.lat !== undefined && hotel.lng !== undefined) {
    return { name: hotel.name, lat: hotel.lat, lng: hotel.lng };
  }

  const zoneIndex = appState.zones.findIndex(z => z.id === zoneId);
  if (zoneIndex === -1) return null;

  const customTransitsList = Array.isArray(appState.customTransits) 
    ? appState.customTransits 
    : Object.values(appState.customTransits || {});

  const incomingTransitId = zoneIndex === 0 
    ? 'transit_dep_first' 
    : `transit_${appState.zones[zoneIndex - 1].id}_${zoneId}`;
  const incomingTransit = customTransitsList.find(ct => ct && ct.id === incomingTransitId);
  if (incomingTransit && incomingTransit.toPoint && incomingTransit.toPoint.lat !== undefined && incomingTransit.toPoint.lng !== undefined) {
    return incomingTransit.toPoint;
  }

  const outgoingTransitId = zoneIndex === appState.zones.length - 1 
    ? 'transit_last_arr' 
    : `transit_${zoneId}_${appState.zones[zoneIndex + 1].id}`;
  const outgoingTransit = customTransitsList.find(ct => ct && ct.id === outgoingTransitId);
  if (outgoingTransit && outgoingTransit.fromPoint && outgoingTransit.fromPoint.lat !== undefined && outgoingTransit.fromPoint.lng !== undefined) {
    return outgoingTransit.fromPoint;
  }

  // ➔ Fallback : chercher un spot assigné à une zone (via target transit inter-zone)
  const zoneTransitId = zoneIndex === 0 
    ? 'transit_dep_first' 
    : `transit_${appState.zones[zoneIndex - 1]?.id || ''}_${zoneId}`;
  const zoneSpot = getContainerSequence(zoneTransitId, appState)
    .map(row => row.item)
    .find(it => it && Number.isFinite(it.lat) && Number.isFinite(it.lng));
  if (zoneSpot) {
    return { name: zoneSpot.name, lat: zoneSpot.lat, lng: zoneSpot.lng };
  }

  // ➔ Aucun anchor trouvé pour cette zone — on retourne null
  // Le transit ou la route du jour afficheront 0 ou un avertissement
  console.warn(`[ZoneAnchor] Aucun point d'ancrage trouvé pour la zone "${zoneId}" — le calcul sera approximatif ou nul.`);
  return null;
}

function getNearestZoneInfo(lat, lng) {
  if (!appState.zones || appState.zones.length === 0) return null;
  let minDistance = Infinity;
  let nearestZone = null;

  appState.zones.forEach(zone => {
    const anchor = getZoneAnchorPoint(zone.id);
    const refLat = anchor ? anchor.lat : null;
    const refLng = anchor ? anchor.lng : null;

    if (refLat !== null && refLng !== null) {
      const dist = haversineDistanceKm(lat, lng, refLat, refLng);
      if (dist < minDistance) {
        minDistance = dist;
        nearestZone = zone;
      }
    }
  });

  if (nearestZone && minDistance !== Infinity) {
    return { zoneName: nearestZone.name, color: nearestZone.color, distanceKm: minDistance };
  }
  return null;
}

/* ==========================================================================
   PALETTE DE COULEURS DES ZONES — helpers couleur
   sRGB / luminance WCAG / CIE Lab (deltaE) — utilisés par buildDistinctPalette
   ========================================================================== */
const ZONE_PALETTE = {
  HUE_STEP: 5,
  SATS: [58, 70, 82],
  LIGHTS: [42, 49, 56],
  MIN_CONTRAST: 3.0,
  NEIGHBOR_RADIUS_KM: 100,
  MIN_DELTA_E: 18,
  NEIGHBOR_WEIGHT: 1.55,
  SEED_HUE: 245,
  SOFT_WARN_ZONE_COUNT: 12
};

function hexToRgb(hex) {
  if (typeof hex !== 'string') return null;
  let h = hex.trim().replace('#', '');
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.split('').map(c => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16)
  };
}

function hslToHex(h, s, l) {
  const sat = s / 100;
  const lig = l / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = sat * Math.min(lig, 1 - lig);
  const f = (n) => lig - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const to2 = (v) => Math.round(255 * v).toString(16).padStart(2, '0');
  return '#' + to2(f(0)) + to2(f(8)) + to2(f(4));
}

function relativeLuminance(rgb) {
  const ch = (v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * ch(rgb.r) + 0.7152 * ch(rgb.g) + 0.0722 * ch(rgb.b);
}

function contrastRatio(hex1, hex2) {
  const a = hexToRgb(hex1);
  const b = hexToRgb(hex2);
  if (!a || !b) return 1;
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function readableTextColor(hex) {
  if (!hexToRgb(hex)) return '#ffffff';
  return contrastRatio(hex, '#0f172a') >= contrastRatio(hex, '#ffffff') ? '#0f172a' : '#ffffff';
}

function hexToLab(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return { L: 0, a: 0, b: 0 };
  const lin = (v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const r = lin(rgb.r), g = lin(rgb.g), b = lin(rgb.b);
  const x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047;
  const y = (r * 0.2126729 + g * 0.7151522 + b * 0.0721750);
  const z = (r * 0.0193339 + g * 0.1191920 + b * 0.9503041) / 1.08883;
  const fwd = (t) => t > 0.008856 ? Math.cbrt(t) : (7.787 * t + 16 / 116);
  const fx = fwd(x), fy = fwd(y), fz = fwd(z);
  return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
}

function deltaE76(labA, labB) {
  return Math.sqrt(
    Math.pow(labA.L - labB.L, 2) +
    Math.pow(labA.a - labB.a, 2) +
    Math.pow(labA.b - labB.b, 2)
  );
}

function getGoogleMapsUrl(lat, lng) { const q = coordPair(lat, lng); return q ? 'https://www.google.com/maps/search/?api=1&query=' + q : ''; }
function getGeoUrl(lat, lng) { const q = coordPair(lat, lng); return q ? 'geo:' + q + '?q=' + q : ''; }

/* ==========================================================================
   PALETTE DE COULEURS DES ZONES — générateur déterministe
   1) pool de candidats respectant les contrastes (texte blanc + fond sombre)
   2) sélection gloutonne "farthest point" en CIE Lab (étalement perceptuel max)
   3) pénalité renforcée pour les zones géographiquement proches (ancres)
   ========================================================================== */
function buildZoneColorPool(minContrast) {
  const target = (typeof minContrast === 'number' && minContrast > 0) ? minContrast : ZONE_PALETTE.MIN_CONTRAST;
  const seedHex = hslToHex(ZONE_PALETTE.SEED_HUE, 72, 49);
  const seedLab = hexToLab(seedHex);
  const candidates = [];

  for (let h = 0; h < 360; h += ZONE_PALETTE.HUE_STEP) {
    for (const s of ZONE_PALETTE.SATS) {
      for (const l of ZONE_PALETTE.LIGHTS) {
        const hex = hslToHex(h, s, l);
        if (contrastRatio(hex, '#ffffff') < target) continue;
        if (contrastRatio(hex, '#0f172a') < target) continue;
        candidates.push({ hex: hex, lab: hexToLab(hex), hue: h });
      }
    }
  }

  const deduped = [];
  candidates.forEach((c) => {
    for (const kept of deduped) {
      if (deltaE76(kept.lab, c.lab) < 3) return;
    }
    deduped.push(c);
  });

  deduped.sort((a, b) => {
    const da = deltaE76(a.lab, seedLab);
    const db = deltaE76(b.lab, seedLab);
    return da !== db ? da - db : a.hue - b.hue;
  });

  return deduped;
}

function computeZoneNeighborMatrix(anchors) {
  const list = Array.isArray(anchors) ? anchors : [];
  const n = list.length;
  const matrix = [];

  for (let i = 0; i < n; i++) {
    const row = [];
    for (let j = 0; j < n; j++) {
      const a = list[i], b = list[j];
      const usable = (i !== j) && a && b &&
        isFinite(a.lat) && isFinite(a.lng) && isFinite(b.lat) && isFinite(b.lng);
      row.push(usable ? haversineDistanceKm(a.lat, a.lng, b.lat, b.lng) < ZONE_PALETTE.NEIGHBOR_RADIUS_KM : false);
    }
    matrix.push(row);
  }

  return matrix;
}

function buildDistinctPalette(count, anchors) {
  const total = parseInt(count) || 0;
  if (total <= 0) return [];

  let pool = buildZoneColorPool(ZONE_PALETTE.MIN_CONTRAST);
  if (pool.length < total) pool = buildZoneColorPool(2.0);
  if (pool.length < total) pool = buildZoneColorPool(1.0);

  const anchorList = Array.isArray(anchors) && anchors.length === total
    ? anchors
    : new Array(total).fill(null);
  const neighbors = computeZoneNeighborMatrix(anchorList);

  const picked = [pool[0]];
  const usedHexes = {};
  usedHexes[pool[0].hex] = true;

  for (let i = 1; i < total; i++) {
    let bestColor = null;
    let bestScore = -Infinity;

    for (const candidate of pool) {
      if (usedHexes[candidate.hex]) continue;
      let score = Infinity;
      for (let j = 0; j < picked.length; j++) {
        const weight = neighbors[i][j] ? ZONE_PALETTE.NEIGHBOR_WEIGHT : 1;
        const separation = deltaE76(candidate.lab, picked[j].lab) * weight;
        if (separation < score) score = separation;
      }
      if (score > bestScore) {
        bestScore = score;
        bestColor = candidate;
      }
    }

    if (!bestColor) bestColor = pool[i % pool.length];
    picked.push(bestColor);
    usedHexes[bestColor.hex] = true;
  }

  return picked.map(c => c.hex);
}

function getTransitModeIcon(mode) {
  switch (mode) {
    case 'Autocar': return '🚌';
    case 'Transports en commun': return '🚆';
    case 'Bateau': return '⛴️';
    case 'Avion': return '✈️';
    case 'Vélo': return '🚲';
    case 'À pied': return '🥾';
    default: return '🚗';
  }
}

function deltaToDateObj(deltaDays) {
  const pivot = new Date(appState.pivotDate);
  pivot.setDate(pivot.getDate() + parseInt(deltaDays || 0));
  return pivot;
}

function deltaToDateStr(deltaDays) {
  return deltaToDateObj(deltaDays).toISOString().split('T')[0];
}

function deltaToFormattedDateStr(deltaDays) {
  const d = deltaToDateObj(deltaDays);
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function deltaToShortDateStr(deltaDays) {
  const d = deltaToDateObj(deltaDays);
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

/**
 * Calcul des heures de lever/coucher du soleil
 * Formule NOAA simplifiée (précision ~1-2 minutes)
 *
 * Paramètres : latitude (-90 à +90), longitude (-180 à +180), date (YYYY-MM-DD)
 * Retourne : { sunriseLocal, sunsetLocal, timezoneDiff }
 */
function getSunTimes(latitude, longitude, dateStr) {
  if (latitude === undefined || longitude === undefined || isNaN(latitude) || isNaN(longitude)) {
    return { sunriseLocal: '--:--', sunsetLocal: '--:--', timezoneDiff: '--', error: 'Coordonnées invalides' };
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) {
    return { sunriseLocal: '--:--', sunsetLocal: '--:--', timezoneDiff: '--', error: 'Date invalide' };
  }

  const N = dayOfYear(year, month, day);

  // Angle B (en radians)
  const B = (2 * Math.PI / 365) * (N - 81);

  // Équation du temps (minutes)
  const eqOfTime = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);

  // Déclinaison solaire (degrés)
  const declination = 23.45 * Math.sin(2 * Math.PI / 365 * (N - 81));
  const declRad = declination * Math.PI / 180;

  // Latitude en radians
  const latRad = latitude * Math.PI / 180;

  // Angle horaire (degrés)
  const cosHA = (Math.cos(90.833 * Math.PI / 180) - Math.sin(latRad) * Math.sin(declRad))
              / (Math.cos(latRad) * Math.cos(declRad));

  if (cosHA > 1) return { sunriseLocal: '---', sunsetLocal: '---', timezoneDiff: '--', error: 'Nuit polaire' };
  if (cosHA < -1) return { sunriseLocal: '---', sunsetLocal: '---', timezoneDiff: '--', error: 'Jour polaire' };

  const ha = Math.acos(cosHA) * 180 / Math.PI;

  // Midi solaire (minutes UTC)
  const solarNoonUT = 720 - 4 * longitude - eqOfTime;

  // Lever et coucher (minutes UTC)
  const sunriseUT = solarNoonUT - ha * 4;
  const sunsetUT = solarNoonUT + ha * 4;

  // Fuseau horaire du LIEU (géographique basé sur longitude + DST)
  const tzOffsetMin = getGeographicTimezoneOffset(longitude, month);

  // Fuseau horaire du NAVIGATEUR (client)
  const clientOffsetMin = getClientTimezoneOffsetMinutes();

  // Différence : fuseau_lieu - fuseau_client
  const tzDiffMin = tzOffsetMin - clientOffsetMin;
  const tzDiffH = tzDiffMin / 60;
  const tzDiffSign = tzDiffH >= 0 ? '+' : '';
  const timezoneDiff = tzDiffSign + tzDiffH.toString();

  // Format HH:MM (heure locale du lieu)
  const formatMin = (min) => {
    let m = Math.round(min);
    m = ((m % 1440) + 1440) % 1440;
    const h = Math.floor(m / 60);
    const mn = m % 60;
    return h.toString().padStart(2, '0') + ':' + mn.toString().padStart(2, '0');
  };

  const sunriseLocal = formatMin(sunriseUT + tzOffsetMin);
  const sunsetLocal = formatMin(sunsetUT + tzOffsetMin);

  return { sunriseLocal, sunsetLocal, timezoneDiff, error: null };
}

/**
 * Jour de l'année (1-366)
 */
function dayOfYear(year, month, day) {
  const d = new Date(Date.UTC(year, month - 1, day));
  const start = new Date(Date.UTC(year, 0, 1));
  return Math.floor((d - start) / 86400000) + 1;
}

/**
 * Offset minutes UTC du navigateur (client)
 */
function getClientTimezoneOffsetMinutes() {
  return -new Date().getTimezoneOffset();
}

/**
 * Fuseau horaire géographique en minutes basé sur la longitude, avec DST
 * Longitude / 15 → fuseau de base
 * +1h si DST (été dans hémisphère nord entre mars et octobre, hiver dans hémisphère sud entre octobre et mars)
 */
function getGeographicTimezoneOffset(longitude, month) {
  const baseOffsetHours = Math.round((longitude + 7.5) / 15);
  let dst = 0;

  // DST pour hémisphère nord (mars-octobre)
  if (month >= 3 && month <= 10) {
    dst = 1;
  }
  // DST pour hémisphère sud (octobre-mars) — seulement si latitude sud significative
  else if (month >= 10 || month <= 3) {
    dst = 0; // on garde simple : pas de DST par défaut
  }

  return (baseOffsetHours + dst) * 60;
}


/**
 * Calcule les jours de début (checkinDay), fin (checkoutDay) et nuits d'hôtel effectives
 * pour chaque zone. Les transits de nuit qui ARRIVENT à une zone décalent le checkin.
 * Les transits de nuit qui PARTENT d'une zone décalent le checkout et le jour actuel.
 */
/** Lecture explicite de l'état global (utilisable depuis les portées qui le masquent). */
function currentAppState() { return appState; }

function getZoneComputedDates(state) {
  const appState = state || currentAppState();
  let currentDay = 0;
  let mapping = {};
  
  const customTransitsList = Array.isArray(appState.customTransits) 
    ? appState.customTransits 
    : Object.values(appState.customTransits || {});

  appState.zones.forEach((zone, index) => {
    const hotel = appState.hotels.find(h => h.zoneId === zone.id);
    const rawNights = hotel ? (parseInt(hotel.nights) || 0) : 0;
    
    // === Transit de nuit QUI ARRIVE à cette zone (ne décale que la toute première) ===
    let nightTransitArrival = 0;
    if (index === 0) {
      // Transit initial du point de départ vers la première zone
      const depTransit = customTransitsList.find(t => t && t.id === 'transit_dep_first');
      if (depTransit && depTransit.isNightTransit) {
        nightTransitArrival = parseInt(depTransit.nightCount) || 1;
      }
    } else {
      // Transit inter-zones arrivant de la zone précédente
      const prevZoneId = appState.zones[index - 1].id;
      const interTransit = customTransitsList.find(t => t && t.id === `transit_${prevZoneId}_${zone.id}`);
      if (interTransit && interTransit.isNightTransit) {
        nightTransitArrival = parseInt(interTransit.nightCount) || 1;
      }
    }
    
    // === Transit de nuit QUI PART de cette zone (décale le checkout) ===
    let nightTransitDeparture = 0;
    if (index === appState.zones.length - 1) {
      // Transit retour partant de la dernière zone vers l'arrivée
      const arrTransit = customTransitsList.find(t => t && t.id === 'transit_last_arr');
      if (arrTransit && arrTransit.isNightTransit) {
        nightTransitDeparture = parseInt(arrTransit.nightCount) || 1;
      }
    } else {
      // Transit inter-zones partant vers la zone suivante
      const nextZoneId = appState.zones[index + 1].id;
      const interTransit = customTransitsList.find(t => t && t.id === `transit_${zone.id}_${nextZoneId}`);
      if (interTransit && interTransit.isNightTransit) {
        nightTransitDeparture = parseInt(interTransit.nightCount) || 1;
      }
    }
    
    // Checkin : seul le transit INITIAL décale — un train de nuit inter-zones est déjà compté au départ de la zone précédente (currentDay) ; le recompter ici ferait sauter une journée.
    const checkinDay = currentDay + (index === 0 ? nightTransitArrival : 0);
    // Le checkout est checkin + nuits d'hôtel (le transit de nuit de départ est ajouté après)
    // IMPORTANT : le transit de nuit ne réduit PAS le nombre de nuits d'hôtel
    const checkoutDay = checkinDay + rawNights;
    
    mapping[zone.id] = { 
      checkinDay, 
      checkoutDay, 
      nights: rawNights, 
      rawNights,
      nightTransitArrival,
      nightTransitDeparture,
      // Compatibilité avec ui.js : nombre total de nuits transit pour cette zone
      nightTransitConsumed: nightTransitArrival + nightTransitDeparture
    };
    
    // Le currentDay avance de la durée du séjour hôtel + transit de nuit de départ (compté une seule fois)
    currentDay = checkoutDay + nightTransitDeparture;
  });
  return mapping;
}

function getTotalDays(state) {
  const appState = state || currentAppState();
  const computed = getZoneComputedDates(appState);
  let maxDay = 0;
  appState.zones.forEach(z => {
    if (computed[z.id] && computed[z.id].checkoutDay > maxDay) maxDay = computed[z.id].checkoutDay;
  });
  return Math.max(1, maxDay + 1);
}

/** Secteur occupé le jour J+n (checkin inclus, checkout inclus comme en v2.4). */
function getZoneForDay(day, state) {
  const wanted = Number(day);
  const computed = getZoneComputedDates(state);
  const zones = (state || currentAppState()).zones || [];
  return zones.find(z => {
    const comp = computed[z.id];
    return comp && wanted >= comp.checkinDay && wanted <= comp.checkoutDay;
  }) || null;
}

function getTransits(state) {
  const appState = state || currentAppState();
  const computed = getZoneComputedDates(appState);
  const transits = [];
  if (appState.zones.length === 0) return transits;

  const customTransitsList = Array.isArray(appState.customTransits) 
    ? appState.customTransits 
    : Object.values(appState.customTransits || {});

  const firstZone = appState.zones[0];
  const depTransitId = 'transit_dep_first';
  let depTransitObj = { id: depTransitId, name: `Transit Départ ➔ ${firstZone.name}`, day: 0, mode: 'Voiture', fromType: 'dep', toType: 'zone', toZone: firstZone, isNightTransit: false, nightCount: 1, desc: '', fromPoint: null, toPoint: null };
  const customDep = customTransitsList.find(ct => ct.id === depTransitId);
  if (customDep) { depTransitObj = { ...depTransitObj, ...customDep }; }
  transits.push(depTransitObj);

  for (let i = 0; i < appState.zones.length - 1; i++) {
    const from = appState.zones[i];
    const to = appState.zones[i+1];
    const compFrom = computed[from.id];
    const transitId = `transit_${from.id}_${to.id}`;
    // Le transit part le jour même du checkout de la zone (après toutes les nuits d'hôtel)
    const transitDay = compFrom ? compFrom.checkoutDay : 0;
    let transitObj = { id: transitId, name: `Transit : ${from.name} ➔ ${to.name}`, day: transitDay, mode: 'Voiture', from, to, isNightTransit: false, nightCount: 1, desc: '', fromPoint: null, toPoint: null };
    const customT = customTransitsList.find(ct => ct.id === transitId);
    if (customT) { transitObj = { ...transitObj, ...customT }; }
    transits.push(transitObj);
  }

  customTransitsList.forEach(ct => {
    if (!ct || !ct.id || transits.some(t => t.id === ct.id)) return;
    const orphanLeg = Object.assign({}, ct);
    // Un trajet doit porter UN jour : sans lui il ne peut être ni affiché ni organisé.
    if (!Number.isFinite(Number(orphanLeg.day))) orphanLeg.day = null;
    transits.push(orphanLeg);
  });

  const lastZone = appState.zones[appState.zones.length - 1];
  const compLast = computed[lastZone.id];
  const arrTransitId = 'transit_last_arr';
  // Le transit retour part le jour même du checkout de la dernière zone
  const arrTransitDay = compLast ? compLast.checkoutDay : 0;
  let arrTransitObj = { id: arrTransitId, name: `Transit ${lastZone.name} ➔ Arrivée (Retour)`, day: arrTransitDay, mode: 'Voiture', fromType: 'zone', fromZone: lastZone, toType: 'arr', isNightTransit: false, nightCount: 1, desc: '', fromPoint: null, toPoint: null };
  const customArr = customTransitsList.find(ct => ct.id === arrTransitId);
  if (customArr) { arrTransitObj = { ...arrTransitObj, ...customArr }; }
  transits.push(arrTransitObj);

  // v2.6 : chaque trajet expose sa position de jambe (rattachement transportable)
  // et son libellé normalisé (« Trajet X → Y »), calculés une seule fois ici.
  transits.forEach(t => {
    t.leg = getLegPosition(t, appState);
    t.label = transitLabel(t, appState);
  });

  return transits;
}

function getDayContextDescription(curDay) {
  const computed = getZoneComputedDates();
  
  const transits = getTransits().filter(t => t.day === curDay);
  const activeTransit = transits.length > 0 ? transits[0] : null;
  
  if (activeTransit && activeTransit.isNightTransit) {
    return `🛌 Transport de nuit (${activeTransit.name}) - Pas d'hôtel requis`;
  }

  const currentZone = appState.zones.find(z => {
    const comp = computed[z.id];
    return comp && curDay >= comp.checkinDay && curDay <= comp.checkoutDay;
  });
  if (!currentZone) return "Hors secteur (Départ / Arrivée)";
  
  const compZone = computed[currentZone.id];
  const activeHotel = (compZone && compZone.nights > 0) ? appState.hotels.find(h => {
    return h.zoneId === currentZone.id && curDay >= compZone.checkinDay && curDay < (compZone.checkinDay + compZone.nights);
  }) : null;
  
  const hotelStr = activeHotel ? ` / Hôtel : ${activeHotel.name}` : ' / 🛌 Nuit en transit ou sans hôtel';
  return `Secteur : ${currentZone.name}${hotelStr}`;
}

function calculateTransitDistances(transit, state) {
  const appState = state || currentAppState();
  const ends = getTransitEnds(transit, appState);
  let originPoint = ends.from;
  let destPoint = ends.to;

  // Étapes du trajet : la séquence du conteneur, portée par attach seul (v2.6).
  const transitSpots = getContainerSequence(transit.id, appState).map(row => row.item);

  let points = [];
  if (originPoint) points.push({ name: originPoint.name || "Départ / Hébergement", lat: originPoint.lat, lng: originPoint.lng });
  transitSpots.forEach(s => points.push({ name: s.name, lat: s.lat, lng: s.lng }));
  if (destPoint) points.push({ name: destPoint.name || "Arrivée / Hébergement", lat: destPoint.lat, lng: destPoint.lng });

  let segments = [];
  let totalDist = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const d = haversineDistanceKm(points[i].lat, points[i].lng, points[i+1].lat, points[i+1].lng);
    segments.push({ fromName: points[i].name, toName: points[i+1].name, distanceKm: d });
    totalDist += d;
  }
  return {
    transit: transit,
    id: transit.id,
    label: transitLabel(transit, appState),
    day: Number.isFinite(Number(transit.day)) ? Number(transit.day) : null,
    originPoint: originPoint,
    destPoint: destPoint,
    transitSpots: transitSpots,
    segments: segments,
    totalDist: totalDist
  };
}

function calculateDayRoute(curDay, state) {
  const appState = state || currentAppState();
  const computed = getZoneComputedDates(appState);
  const tour = getDayTour(curDay, appState);
  
  const transits = getTransits(appState).filter(t => Number(t.day) === Number(curDay));
  const isTransit = transits.length > 0;
  const isNightTransitDay = transits.some(t => t.isNightTransit);

  // Pas d'hôtel actif si la nuit est passée en transport de nuit ou si les nuits effectives de la zone sont épuisées
  const activeHotel = isNightTransitDay ? null : appState.hotels.find(h => {
    const comp = computed[h.zoneId];
    return comp && comp.nights > 0 && curDay >= comp.checkinDay && curDay < (comp.checkinDay + comp.nights);
  });

  const currentZone = getZoneForDay(curDay, appState);

  let originPoint = null;
  let destPoint = null;

  if (isTransit) {
    const tCalc = calculateTransitDistances(transits[0], appState);
    originPoint = tCalc.originPoint;
    destPoint = tCalc.destPoint;
  } else if (activeHotel) {
    originPoint = activeHotel;
    destPoint = activeHotel;
  } else if (currentZone) {
    const anchor = getZoneAnchorPoint(currentZone.id, appState);
    if (anchor) {
      originPoint = anchor;
      destPoint = anchor;
    } else if (curDay === 0) {
      originPoint = appState.departurePoint;
      destPoint = appState.zones.length > 0 ? getZoneAnchorPoint(appState.zones[0].id, appState) : null;
    } else {
      // Zone sans anchor : fallback prudent vers arrivalPoint (point final du voyage)
      // Ce fallback est le moindre mal — le résultat sera imprécis mais pas erroné
      // (contrairement à departurePoint qui renvoie au début du voyage)
      originPoint = appState.arrivalPoint;
      destPoint = appState.arrivalPoint;
    }
  } else if (curDay === 0) {
    originPoint = appState.departurePoint;
    destPoint = appState.zones.length > 0 ? (getZoneAnchorPoint(appState.zones[0].id, appState) || appState.arrivalPoint) : appState.arrivalPoint;
  } else {
    originPoint = appState.arrivalPoint;
    destPoint = appState.arrivalPoint;
  }

  let fullCoords = [];
  if (originPoint) fullCoords.push([originPoint.lat, originPoint.lng]);
  tour.forEach(row => fullCoords.push([row.item.lat, row.item.lng]));
  if (destPoint) fullCoords.push([destPoint.lat, destPoint.lng]);

  let segmentsDistances = [];
  let totalDist = 0;
  for (let i = 0; i < fullCoords.length - 1; i++) {
    const d = haversineDistanceKm(fullCoords[i][0], fullCoords[i][1], fullCoords[i+1][0], fullCoords[i+1][1]);
    segmentsDistances.push(d);
    totalDist += d;
  }
  return { fullCoords, segmentsDistances, totalDist, originPoint, destPoint, tour, transits, activeHotel, currentZone };
}

function calculateZoneTotalDistance(zone) {
  const computed = getZoneComputedDates();
  const comp = computed[zone.id];
  if (!comp) return 0;
  let zoneDist = 0;
  for (let d = comp.checkinDay + 1; d < comp.checkoutDay; d++) {
    zoneDist += calculateDayRoute(d).totalDist;
  }
  return zoneDist;
}

function calculateTotalTripDistance() {
  let tripDist = 0;
  const totalDays = getTotalDays();
  for (let d = 0; d < totalDays; d++) tripDist += calculateDayRoute(d).totalDist;
  return tripDist;
}

/**
 * Après une mutation de la séquence des secteurs, le rattachement est réécrit par
 * position de jambe (v2.6) : il suit le trajet au lieu d'être effacé. Si la
 * position a disparu, le lien devenu invalide est signalé pour réparation,
 * jamais supprimé en silence (leçon de ARC-19).
 */
function cleanOrphanTransitsAndTargets(state) {
  return remapAttachmentsByLegPosition(null, state);
}

function getOsrmProfile(mode) {
  if (mode === 'Vélo') return 'bicycle';
  return 'car';
}

async function fetchOsrmRoute(points, mode = 'Voiture') {
  if (!points || points.length < 2) return null;
  
  if (mode === 'Avion' || mode === 'Bateau' || mode === 'À pied') {
    return null;
  }

  const profile = getOsrmProfile(mode);
  const coordsStr = points.map(p => `${p.lng},${p.lat}`).join(';');
  const url = `https://router.project-osrm.org/route/v1/${profile}/${coordsStr}?overview=false&alternatives=true&steps=false`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!res.ok) throw new Error('Erreur réseau OSRM');
    const data = await res.json();

    if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
      const mainRoute = data.routes[0];
      return {
        distanceKm: mainRoute.distance / 1000,
        durationMin: mainRoute.duration / 60,
        legs: (mainRoute.legs || []).map(leg => ({
          distanceKm: leg.distance / 1000,
          durationMin: leg.duration / 60
        })),
        alternatives: data.routes.slice(1).map(r => ({
          distanceKm: r.distance / 1000,
          durationMin: r.duration / 60
        }))
      };
    }
  } catch (err) {
    console.log("OSRM non disponible (offline/timeout), repli sur Haversine.");
  }
  return null;
}

function initRouteCache() {
  if (!appState.routeCache) appState.routeCache = {};
}

function updateRecalculateButtonState() {
  const btn = document.getElementById('recalculateOsrmBtn');
  if (!btn) return;
  btn.disabled = false;
  btn.classList.remove('opacity-50', 'cursor-not-allowed');
}

function invalidateRouteCache() {
  appState.routeCache = {};
  appState.isCacheStale = true;
  updateRecalculateButtonState();
  console.log("Cache OSRM global invalidé : tout sera recalculé proprement.");
}

function getEffectiveDistanceAndDuration(cacheKey, fallbackDistanceKm) {
  if (appState.routeCache && appState.routeCache[cacheKey]) {
    const route = appState.routeCache[cacheKey];
    if (route && route.distanceKm !== undefined) {
      return {
        distanceKm: route.distanceKm,
        durationMin: route.durationMin,
        legs: route.legs || [],
        isOsrm: true,
        alternatives: route.alternatives || []
      };
    }
  }
  return {
    distanceKm: fallbackDistanceKm,
    durationMin: null,
    legs: [],
    isOsrm: false,
    alternatives: []
  };
}

function getSegmentOsrmData(cacheKey, segmentIndex, fallbackDistKm, totalDayFallbackDist) {
  if (appState.routeCache && appState.routeCache[cacheKey]) {
    const routeObj = appState.routeCache[cacheKey];
    
    if (routeObj && routeObj.legs && routeObj.legs[segmentIndex]) {
      const leg = routeObj.legs[segmentIndex];
      return {
        distanceKm: leg.distanceKm,
        durationMin: leg.durationMin,
        isOsrm: true
      };
    }
    
    if (routeObj && routeObj.distanceKm && totalDayFallbackDist > 0) {
      const ratio = fallbackDistKm / totalDayFallbackDist;
      return {
        distanceKm: routeObj.distanceKm * ratio,
        durationMin: routeObj.durationMin ? routeObj.durationMin * ratio : null,
        isOsrm: true
      };
    }
  }

  return {
    distanceKm: fallbackDistKm,
    durationMin: null,
    isOsrm: false
  };
}

/* ==========================================================================
   LAVAGE DE DONNÉE — frontière d'affichage (constat A1, vague 1)

   Placé en fin de fichier et non près des libellés : `state.js` est chargé en
   premier (`pvi.html:741`), ses fonctions sont donc acquises aux trois autres
   scripts quel que soit leur rang, et cette position ne décale aucune ancre de
   `DOC_RETRO_CONCEPTION.md`.

   Règle de la maison : une donnée issue de l'état (donc d'un `.pvi` importé) ne
   traverse jamais une chaîne HTML destinée à `innerHTML`. On construit en
   `createElement` + `textContent` ; `esc` / `safeHref` / `safeDataImg` /
   `safeColor` ne servent que là où la chaîne est inévitable (gabarit de
   roadbook, `L.divIcon`).
   ========================================================================== */

/**
 * Échappe les cinq caractères qui changent de sens en HTML.
 *
 * Réservé aux nœuds de texte et aux valeurs d'attribut entre guillemets. Ne pas
 * l'employer pour un gestionnaire en ligne : le parseur HTML décode `&#39;`
 * avant de compiler le JavaScript de l'attribut, l'échappement ne protège donc
 * pas à cet endroit. Les popups de carte se construisent avec
 * `buildMarkerPopup` (`map.js`), pas avec une chaîne.
 */
function esc(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Les espaces de contrôle sont retirés du texte testé : « java\tscript: » et
// « javascript : » sont des évasions classiques qu'une comparaison brute laisse passer.
const SAFE_HREF_RE = /^(?:https?:|mailto:|tel:)/i;

/** URL autorisée dans un `href`, ou `''` si le protocole est refusé (`javascript:`, `data:`, relatif…). */
function safeHref(url) {
  if (url === null || url === undefined) return '';
  const raw = String(url).trim();
  if (!raw) return '';
  return SAFE_HREF_RE.test(raw.replace(/[\u0000-\u0020\u007f]+/g, '').toLowerCase()) ? raw : '';
}

/** Seule une image embarquée réellement déclarée comme image peut entrer dans un `src`. */
function safeDataImg(src) {
  if (src === null || src === undefined) return '';
  const raw = String(src).trim();
  return /^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(raw) ? raw : '';
}

/** Couleur CSS utilisable dans un `style` : les notations hexadécimales de la palette, rien d'autre. */
function safeColor(color, fallback) {
  const raw = (color === null || color === undefined) ? '' : String(color).trim();
  if (/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(raw)) return raw;
  return fallback === undefined ? '#64748b' : fallback;
}

/** Coordonnées réduites à deux nombres, ou `null` : un `NaN` ne doit atteindre ni Leaflet ni un handler. */
function finiteCoords(lat, lng) {
  if (lat === null || lat === undefined || lng === null || lng === undefined) return null;
  const la = Number(lat);
  const ln = Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return null;
  return { lat: la, lng: ln };
}

/** Les deux arguments d'un appel inline, déjà formatés ; `null` si les coordonnées sont inutilisables. */
function coordArg(lat, lng) {
  const coords = finiteCoords(lat, lng);
  return coords ? coords.lat.toFixed(6) + ', ' + coords.lng.toFixed(6) : null;
}

/** Paire `lat,lng` sans espace : le format attendu par les URL de navigation. */
function coordPair(lat, lng) {
  const args = coordArg(lat, lng);
  return args ? args.replace(', ', ',') : '';
}

/** Attribut `onclick` de recentrage de carte : vide plutôt qu'un gestionnaire cassé ou détournable. */
function centerClickAttr(lat, lng, stop) {
  const args = coordArg(lat, lng);
  if (!args) return '';
  return ' onclick="' + (stop ? 'event.stopPropagation();' : '') + 'centerMapOnCoords(' + args + ')"';
}

/** Attribut `onclick` d'une ligne de liste : aller au jour, ouvrir Planning, puis recentrer. */
function rowRevealClickAttr(day, lat, lng) {
  const parts = [];
  const d = Number(day);
  if (Number.isFinite(d)) parts.push('jumpToDay(' + d + ')', "switchLeftTab('planning')");
  const args = coordArg(lat, lng);
  if (args) parts.push('centerMapOnCoords(' + args + ')');
  return parts.length ? ' onclick="' + parts.join(';') + '"' : '';
}

/**
 * Littéral de chaîne JavaScript prêt à poser dans un gestionnaire en ligne :
 * `onclick="editSpot(${jsArg(s.id)})"`.
 *
 * `esc()` ne suffit pas à cette place : le décodage des entités HTML précède la
 * compilation du JavaScript de l'attribut, donc `&#39;` redevient un guillemet
 * simple avant l'exécution — c'est le contournement décrit au constat A1. La
 * valeur est encodée en JSON, puis chaque caractère significatif est écrit en
 * séquence `\uXXXX` que seul le moteur JavaScript décode. Le passage final par
 * `esc()` ne concerne plus que les guillemets de l'attribut.
 */
function jsArg(value) {
  const raw = (value === null || value === undefined) ? '' : String(value);
  return esc(JSON.stringify(raw)
    .replace(/&/g, '\\u0026')
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/'/g, '\\u0027')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029'));
}

/**
 * Fragment de nom de fichier dérivé d'un identifiant importé : un `.pvi` malveillant
 * ne doit pas pouvoir faire écrire `../../` dans l'archive ZIP produite à l'export.
 */
function safeFileToken(value) {
  const raw = String(value === null || value === undefined ? '' : value);
  return raw.replace(/[^A-Za-z0-9._-]/g, '_').replace(/^\.+/, '_') || '_';
}

/**
 * Entier fini issu d'une valeur d'état : texte vide, `NaN` ou chaîne non numérique
 * retombent sur `fallback`. Servir un nombre, jamais la valeur brute, dès qu'elle
 * doit entrer dans un gabarit HTML.
 */
function intValue(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}

/**
 * Index de jour (delta entier) lu dans l'état : `currentSelectedDay` peut venir
 * d'un `.pvi` importé et se retrouve à la fois dans un gestionnaire en ligne
 * (`onclick="openAttachPicker(dayCid(…))"`) et dans un sélecteur CSS
 * (`[data-day="…"]`). Un entier fini règle les deux, et rétablit au passage les
 * comparaisons strictes `transit.day === curDay` qu'une chaîne faisait échouer.
 */
function dayIndex(value) {
  return intValue(value, 0);
}

