/* ==========================================================================
   GeoVoyage - Modals, Forms & Import/Export (modals.js)
   Version mise à jour avec prise en charge des transits de nuit (isNightTransit & fromPoint/toPoint)
   ========================================================================== */

// ==========================================
// 1. GESTION DES MODALES (OUVERTURE / FERMETURE)
// ==========================================

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('hidden');
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('hidden');
  }
}

// ==========================================
// 2. GESTION ET ÉDITION DES SPOTS
// ==========================================

function openSpotModal(spotId = null) {
  console.log('[openSpotModal] Called with spotId:', spotId);
  const form = document.getElementById('spotForm');
  if (form) form.reset();

  const preview = document.getElementById('spotPhotoPreview');
  if (preview) preview.classList.add('hidden');

  console.log('[openSpotModal] DOM elements ready:', {
    spotForm: !!document.getElementById('spotForm'),
    spotName: !!document.getElementById('spotName'),
    spotLat: !!document.getElementById('spotLat'),
    spotLng: !!document.getElementById('spotLng'),
    spotDesc: !!document.getElementById('spotDesc')
  });

  document.getElementById('spotParentId').value = '';
  document.getElementById('spotParentSearch').value = '';

  let spotItem = null;
  if (spotId) {
    spotItem = appState.spots.find(s => s.id === spotId) || null;
    if (spotItem) {
      document.getElementById('spotModalTitle').innerText = 'Éditer le Spot';
      document.getElementById('spotId').value = spotItem.id;
      document.getElementById('spotName').value = spotItem.name;
      document.getElementById('spotLat').value = spotItem.lat;
      document.getElementById('spotLng').value = spotItem.lng;
      document.getElementById('spotDesc').value = spotItem.desc || '';
      document.getElementById('spotUrl').value = spotItem.url || '';

      if (spotItem.parentId) {
        document.getElementById('spotParentId').value = spotItem.parentId;
        const parent = appState.spots.find(p => p.id === spotItem.parentId);
        if (parent) document.getElementById('spotParentSearch').value = parent.name;
      }

      if (spotItem.imageBase64) {
        const imgThumb = document.getElementById('spotImgThumb');
        if (imgThumb) imgThumb.src = spotItem.imageBase64;
        if (preview) preview.classList.remove('hidden');
      }
    }
  } else {
    document.getElementById('spotModalTitle').innerText = 'Ajouter un Spot';
    document.getElementById('spotId').value = '';
  }

  renderModalAttachment(ITEM_TYPE.SPOT, spotItem);
  openModal('spotModal');
}

function editSpot(spotId) {
  openSpotModal(spotId);
}

function createSubSpot(parentId) {
  openSpotModal();
  const parent = appState.spots.find(p => p.id === parentId);
  if (parent) {
    document.getElementById('spotParentId').value = parent.id;
    document.getElementById('spotParentSearch').value = parent.name;
  }
}

function saveSpot(event) {
  event.preventDefault();
  const id = document.getElementById('spotId').value;
  const name = document.getElementById('spotName').value.trim();
  const lat = parseFloat(document.getElementById('spotLat').value);
  const lng = parseFloat(document.getElementById('spotLng').value);
  const desc = document.getElementById('spotDesc').value.trim();
  const url = document.getElementById('spotUrl').value.trim();
  const parentId = document.getElementById('spotParentId').value || null;

  const preview = document.getElementById('spotPhotoPreview');
  const imgThumb = document.getElementById('spotImgThumb');
  let imageBase64 = null;
  if (preview && !preview.classList.contains('hidden') && imgThumb) {
    imageBase64 = imgThumb.src;
  }

  let spotObj;
  if (id) {
    spotObj = appState.spots.find(s => s.id === id);
    if (spotObj) {
      spotObj.name = name;
      spotObj.lat = lat;
      spotObj.lng = lng;
      spotObj.desc = desc;
      spotObj.url = url;
      spotObj.parentId = parentId;
      spotObj.imageBase64 = imageBase64;
    }
  } else {
    spotObj = {
      id: 'spot_' + Date.now(),
      name,
      lat,
      lng,
      desc,
      url,
      parentId,
      imageBase64,
      attach: null
    };
    appState.spots.push(spotObj);
  }

  spotObj.attach = spotObj.attach || null;

  if (typeof invalidateRouteCache === 'function') {
    invalidateRouteCache();
  }

  closeModal('spotModal');
  renderApp();
  saveToLocalStorage();
}

function deleteSpot(spotId) {
  if (confirm('Voulez-vous vraiment supprimer ce spot ?')) {
    const removed = appState.spots.find(s => s.id === spotId);
    const removedCids = (removed && removed.attach) ? [String(removed.attach.ref)] : [];
    appState.spots = appState.spots.filter(s => s.id !== spotId);

    appState.spots.forEach(s => {
      if (s.parentId === spotId) s.parentId = null;
    });

    // Le rattachement vivait sur le point supprimé : aucune table à nettoyer,
    // il suffit de re-numéroter les tournées qui l'accueillaient.
    if (removedCids.length) removedCids.forEach(cid => resequenceContainer(cid));

    if (typeof invalidateRouteCache === 'function') {
      invalidateRouteCache();
    }

    renderApp();
    saveToLocalStorage();
  }
}

function universalAssignSpot(spotId, targetValue) {
  const value = String(targetValue || '');
  const cid = !value ? null : (value.indexOf('transit:') === 0 ? value.slice(8) : value);
  applyAttachment(ITEM_TYPE.SPOT, spotId, cid);
}


function unassignSpot(spotId) {
  attachDetach(ITEM_TYPE.SPOT, spotId);
}

function removeSpotImage() {
  const preview = document.getElementById('spotPhotoPreview');
  const imgThumb = document.getElementById('spotImgThumb');
  if (imgThumb) imgThumb.src = '';
  if (preview) preview.classList.add('hidden');
}

// ==========================================
// 3. GESTION ET ÉDITION DES HÔTELS / ZONES
// ==========================================

function openHotelModal(hotelId = null) {
  const form = document.getElementById('hotelForm');
  if (form) form.reset();

  const zoneSelect = document.getElementById('hotelZoneSelect');
  if (zoneSelect) {
    zoneSelect.innerHTML = '<option value="" disabled selected>-- Choisir une zone obligatoirement --</option>';
    appState.zones.forEach(z => {
      zoneSelect.innerHTML += `<option value="${esc(z.id)}">${esc(z.name)}</option>`;
    });
  }

  if (hotelId) {
    const hotel = appState.hotels.find(h => h.id === hotelId);
    if (hotel) {
      document.getElementById('hotelModalTitle').innerText = 'Éditer l\'Hébergement';
      document.getElementById('hotelId').value = hotel.id;
      document.getElementById('hotelName').value = hotel.name;
      document.getElementById('hotelLat').value = hotel.lat;
      document.getElementById('hotelLng').value = hotel.lng;
      document.getElementById('hotelNights').value = hotel.nights || 1;
      document.getElementById('hotelZoneSelect').value = hotel.zoneId || '';
      document.getElementById('hotelDesc').value = hotel.desc || '';
      document.getElementById('hotelUrl').value = hotel.url || '';
      document.getElementById('hotelRadiusKm').value = hotel.radiusKm || 50;
    }
  } else {
    document.getElementById('hotelModalTitle').innerText = 'Ajouter un Hébergement';
    document.getElementById('hotelId').value = '';
    if (appState.zones.length > 0 && zoneSelect) {
      zoneSelect.value = appState.zones[0].id;
    }
  }

  openModal('hotelModal');
}

function editHotel(hotelId) {
  openHotelModal(hotelId);
}

function saveHotel(event) {
  event.preventDefault();
  const id = document.getElementById('hotelId').value;
  const name = document.getElementById('hotelName').value.trim();
  const lat = parseFloat(document.getElementById('hotelLat').value);
  const lng = parseFloat(document.getElementById('hotelLng').value);
  const nights = parseInt(document.getElementById('hotelNights').value) || 1;
  const zoneId = document.getElementById('hotelZoneSelect').value;
  const desc = document.getElementById('hotelDesc').value.trim();
  const url = document.getElementById('hotelUrl').value.trim();
  const radiusKm = parseFloat(document.getElementById('hotelRadiusKm').value) || 50;

  if (!zoneId) {
    alert('Veuillez sélectionner une zone pour cet hébergement.');
    return;
  }

  if (id) {
    const hotel = appState.hotels.find(h => h.id === id);
    if (hotel) {
      hotel.name = name;
      hotel.lat = lat;
      hotel.lng = lng;
      hotel.nights = nights;
      hotel.zoneId = zoneId;
      hotel.desc = desc;
      hotel.url = url;
      hotel.radiusKm = radiusKm;
    }
  } else {
    const newHotel = {
      id: 'hotel_' + Date.now(),
      name,
      lat,
      lng,
      nights,
      zoneId,
      desc,
      url,
      radiusKm
    };
    appState.hotels.push(newHotel);
  }

  if (typeof invalidateRouteCache === 'function') {
    invalidateRouteCache();
  }

  closeModal('hotelModal');
  renderApp();
  saveToLocalStorage();
}

function deleteHotel(hotelId) {
  if (confirm('Voulez-vous vraiment supprimer cet hébergement ?')) {
    appState.hotels = appState.hotels.filter(h => h.id !== hotelId);

    if (typeof invalidateRouteCache === 'function') {
      invalidateRouteCache();
    }

    renderApp();
    saveToLocalStorage();
  }
}

function adjustHotelNights(delta) {
  const input = document.getElementById('hotelNights');
  if (input) {
    let val = parseInt(input.value) || 1;
    val = Math.max(1, val + delta);
    input.value = val;
  }
}

function openZoneModal(zoneId = null) {
  const form = document.getElementById('zoneForm');
  if (form) form.reset();

  if (zoneId) {
    const zone = appState.zones.find(z => z.id === zoneId);
    if (zone) {
      document.getElementById('zoneModalTitle').innerText = 'Éditer la Zone';
      document.getElementById('zoneId').value = zone.id;
      document.getElementById('zoneName').value = zone.name;
      document.getElementById('zoneDesc').value = zone.desc || '';
      document.getElementById('zoneColor').value = zone.color || '#6366f1';
    }
  } else {
    document.getElementById('zoneModalTitle').innerText = 'Ajouter une Zone';
    document.getElementById('zoneId').value = '';
    document.getElementById('zoneColor').value = '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6, '0');
  }

  openModal('zoneModal');
}

function quickZoneColor(zoneId, color) {
  const zone = appState.zones.find(z => z.id === zoneId);
  if (!zone || !color) return;
  zone.color = color;
  if (typeof invalidateRouteCache === 'function') {
    invalidateRouteCache();
  }
  renderApp();
  saveToLocalStorage();
}

function applyZonePalette() {
  const zones = appState.zones;
  if (!zones || zones.length === 0) {
    alert("Aucune zone à colorer : ajoute d'abord une zone.");
    return;
  }
  if (typeof buildDistinctPalette !== 'function') {
    alert("Module de palette indisponible (state.js non chargé).");
    return;
  }

  const softWarning = zones.length > ZONE_PALETTE.SOFT_WARN_ZONE_COUNT
    ? "\n\nNote : au-delà de " + ZONE_PALETTE.SOFT_WARN_ZONE_COUNT + " zones, la distinction visuelle entre certaines teintes devient forcément plus faible."
    : "";
  const question = "Réattribuer une palette de " + zones.length + " couleurs optimisées et bien distinctes à toutes les zones ?\n" +
    "Les couleurs personnalisées seront remplacées." + softWarning;
  if (!confirm(question)) return;

  const anchors = zones.map(z => {
    const anchor = (typeof getZoneAnchorPoint === 'function') ? getZoneAnchorPoint(z.id) : null;
    return (anchor && isFinite(anchor.lat) && isFinite(anchor.lng)) ? anchor : null;
  });

  const palette = buildDistinctPalette(zones.length, anchors);
  zones.forEach((zone, i) => {
    if (palette[i]) zone.color = palette[i];
  });

  if (typeof invalidateRouteCache === 'function') {
    invalidateRouteCache();
  }
  renderApp();
  saveToLocalStorage();

  const labs = palette.map(hex => hexToLab(hex));
  let minDeltaE = Infinity;
  let minNeighborDeltaE = Infinity;
  const neighbors = computeZoneNeighborMatrix(anchors);
  for (let i = 0; i < labs.length; i++) {
    for (let j = i + 1; j < labs.length; j++) {
      const d = deltaE76(labs[i], labs[j]);
      if (d < minDeltaE) minDeltaE = d;
      if (neighbors[i][j] && d < minNeighborDeltaE) minNeighborDeltaE = d;
    }
  }
  console.log('[Palette] ' + palette.length + ' couleurs attribuées — séparation minimale ΔE = ' +
    (isFinite(minDeltaE) ? minDeltaE.toFixed(1) : 'n/a') +
    ' (zones voisines < ' + ZONE_PALETTE.NEIGHBOR_RADIUS_KM + ' km : ' +
    (isFinite(minNeighborDeltaE) ? minNeighborDeltaE.toFixed(1) : 'n/a') + ')');
}

function editZone(zoneId) {
  openZoneModal(zoneId);
}

function saveZone(event) {
  event.preventDefault();
  const id = document.getElementById('zoneId').value;
  const name = document.getElementById('zoneName').value.trim();
  const desc = document.getElementById('zoneDesc').value.trim();
  const color = document.getElementById('zoneColor').value;

  // v2.6 : changer la séquence des secteurs change l'identité des trajets. On
  // mémorise la position de chaque jambe AVANT la mutation pour y re-rattacher
  // ensuite : le rattachement suit le trajet au lieu d'être effacé (ARC-19).
  const legPositions = legPositionsSnapshot();

  if (id) {
    const zone = appState.zones.find(z => z.id === id);
    if (zone) {
      zone.name = name;
      zone.desc = desc;
      zone.color = color;
    }
  } else {
    const newZone = {
      id: 'zone_' + Date.now(),
      name,
      desc,
      color
    };
    appState.zones.push(newZone);
  }

  if (typeof invalidateRouteCache === 'function') {
    invalidateRouteCache();
  }

  reportLegRemap(remapAttachmentsByLegPosition(legPositions));

  closeModal('zoneModal');
  renderApp();
  saveToLocalStorage();
}

function deleteZone(zoneId) {
  if (confirm('Voulez-vous supprimer cette zone ainsi que ses hébergements rattachés ?')) {
    const legPositions = legPositionsSnapshot();
    appState.zones = appState.zones.filter(z => z.id !== zoneId);
    appState.hotels = appState.hotels.filter(h => h.zoneId !== zoneId);
    reportLegRemap(remapAttachmentsByLegPosition(legPositions));

    if (typeof invalidateRouteCache === 'function') {
      invalidateRouteCache();
    }

    renderApp();
    saveToLocalStorage();
  }
}

// ==========================================
// 4. GESTION ET ÉDITION DES BONS PLANS
// ==========================================

function openBonPlanModal(bpId = null) {
  const form = document.getElementById('bonPlanForm');
  if (form) form.reset();

  if (bpId) {
    const bp = appState.bonsPlans.find(b => b.id === bpId);
    if (bp) {
      document.getElementById('bonPlanModalTitle').innerText = 'Éditer le Bon Plan';
      document.getElementById('bonPlanId').value = bp.id;
      document.getElementById('bonPlanTitle').value = bp.title;
      document.getElementById('bonPlanLat').value = bp.lat;
      document.getElementById('bonPlanLng').value = bp.lng;
      document.getElementById('bonPlanCategory').value = bp.category || 'Conseil pratique';
      document.getElementById('bonPlanDesc').value = bp.desc || '';
      document.getElementById('bonPlanUrl').value = bp.url || '';

    }
  } else {
    document.getElementById('bonPlanModalTitle').innerText = 'Ajouter un Bon Plan';
    document.getElementById('bonPlanId').value = '';
  }

  renderModalAttachment(ITEM_TYPE.BONPLAN, bpId ? (appState.bonsPlans.find(b => b.id === bpId) || null) : null);
  openModal('bonPlanModal');
}

function editBonPlan(bpId) {
  openBonPlanModal(bpId);
}

function saveBonPlan(event) {
  event.preventDefault();
  const id = document.getElementById('bonPlanId').value;
  const title = document.getElementById('bonPlanTitle').value.trim();
  const lat = parseFloat(document.getElementById('bonPlanLat').value);
  const lng = parseFloat(document.getElementById('bonPlanLng').value);
  const category = document.getElementById('bonPlanCategory').value;
  const desc = document.getElementById('bonPlanDesc').value.trim();
  const url = document.getElementById('bonPlanUrl').value.trim();

  let bpObj;
  if (id) {
    bpObj = appState.bonsPlans.find(b => b.id === id);
    if (bpObj) {
      bpObj.title = title;
      bpObj.lat = lat;
      bpObj.lng = lng;
      bpObj.category = category;
      bpObj.desc = desc;
      bpObj.url = url;
    }
  } else {
    bpObj = {
      id: 'bp_' + Date.now(),
      title,
      lat,
      lng,
      category,
      desc,
      url,
      attach: null
    };
    appState.bonsPlans.push(bpObj);
  }

  bpObj.attach = bpObj.attach || null;

  if (typeof invalidateRouteCache === 'function') {
    invalidateRouteCache();
  }

  closeModal('bonPlanModal');
  renderApp();
  saveToLocalStorage();
}

function deleteBonPlan(bpId) {
  if (confirm('Voulez-vous vraiment supprimer ce bon plan ?')) {
    const removedBp = appState.bonsPlans.find(b => b.id === bpId);
    const removedBpCids = (removedBp && removedBp.attach) ? [String(removedBp.attach.ref)] : [];
    appState.bonsPlans = appState.bonsPlans.filter(b => b.id !== bpId);
    removedBpCids.forEach(cid => resequenceContainer(cid));

    if (typeof invalidateRouteCache === 'function') {
      invalidateRouteCache();
    }

    renderApp();
    saveToLocalStorage();
  }
}

/** Banque des bons plans : meme ecriture unique que pour les points. */
function universalAssignBonPlan(bpId, targetValue) {
  const value = String(targetValue || '');
  const cid = !value ? null : (value.indexOf('transit:') === 0 ? value.slice(8) : value);
  applyAttachment(ITEM_TYPE.BONPLAN, bpId, cid);
}

function unassignBonPlan(bpId) {
  attachDetach(ITEM_TYPE.BONPLAN, bpId);
}

// ==========================================
// 5. GESTION ET ÉDITION DES TRANSITS & ENDPOINTS
// ==========================================

function openEndpointModal(type) {
  document.getElementById('endpointType').value = type;
  const point = type === 'departure' ? appState.departurePoint : appState.arrivalPoint;

  document.getElementById('endpointModalTitle').innerText = type === 'departure' ? 'Éditer le Point de Départ' : 'Éditer le Point d\'Arrivée';
  document.getElementById('endpointName').value = point.name || '';
  document.getElementById('endpointLat').value = point.lat;
  document.getElementById('endpointLng').value = point.lng;
  document.getElementById('endpointSearchQuery').value = '';
  document.getElementById('endpointSearchResults').classList.add('hidden');

  openModal('endpointModal');
}

function saveEndpoint(event) {
  event.preventDefault();
  const type = document.getElementById('endpointType').value;
  const name = document.getElementById('endpointName').value.trim();
  const lat = parseFloat(document.getElementById('endpointLat').value);
  const lng = parseFloat(document.getElementById('endpointLng').value);

  if (type === 'departure') {
    appState.departurePoint = { name, lat, lng };
  } else {
    appState.arrivalPoint = { name, lat, lng };
  }

  if (typeof invalidateRouteCache === 'function') {
    invalidateRouteCache();
  }

  closeModal('endpointModal');
  renderApp();
  saveToLocalStorage();
}

function editTransitModal(transitId) {
  const transits = getTransits();
  const t = transits.find(x => x.id === transitId);
  if (!t) return;

  document.getElementById('transitId').value = t.id;
  document.getElementById('transitName').value = t.name;
  document.getElementById('transitMode').value = t.mode || 'Voiture';
  document.getElementById('transitDesc').value = t.desc || '';

  const isNightBox = document.getElementById('transitIsNightTransit');
  if (isNightBox) {
    isNightBox.checked = !!t.isNightTransit;
    toggleNightTransitFields();
  }

  const nightCountInput = document.getElementById('transitNightCount');
  if (nightCountInput) {
    nightCountInput.value = t.nightCount || 1;
  }

  // Remplissage des champs fromPoint et toPoint si présents dans la modale
  const fromNameInput = document.getElementById('transitFromName');
  const fromLatInput = document.getElementById('transitFromLat');
  const fromLngInput = document.getElementById('transitFromLng');
  if (fromNameInput) fromNameInput.value = (t.fromPoint && t.fromPoint.name) ? t.fromPoint.name : '';
  if (fromLatInput) fromLatInput.value = (t.fromPoint && t.fromPoint.lat !== undefined) ? t.fromPoint.lat : '';
  if (fromLngInput) fromLngInput.value = (t.fromPoint && t.fromPoint.lng !== undefined) ? t.fromPoint.lng : '';

  const toNameInput = document.getElementById('transitToName');
  const toLatInput = document.getElementById('transitToLat');
  const toLngInput = document.getElementById('transitToLng');
  if (toNameInput) toNameInput.value = (t.toPoint && t.toPoint.name) ? t.toPoint.name : '';
  if (toLatInput) toLatInput.value = (t.toPoint && t.toPoint.lat !== undefined) ? t.toPoint.lat : '';
  if (toLngInput) toLngInput.value = (t.toPoint && t.toPoint.lng !== undefined) ? t.toPoint.lng : '';

  openModal('transitModal');
}

function toggleNightTransitFields() {
  const isNightBox = document.getElementById('transitIsNightTransit');
  const container = document.getElementById('transitNightCountContainer');
  if (isNightBox && container) {
    if (isNightBox.checked) {
      container.classList.remove('hidden');
    } else {
      container.classList.add('hidden');
    }
  }
}

function saveTransit(event) {
  event.preventDefault();
  const id = document.getElementById('transitId').value;
  const name = document.getElementById('transitName').value.trim();
  const mode = document.getElementById('transitMode').value;
  const desc = document.getElementById('transitDesc').value.trim();
  const isNightTransit = document.getElementById('transitIsNightTransit').checked;
  const nightCount = parseInt(document.getElementById('transitNightCount').value) || 1;

  const fromName = document.getElementById('transitFromName')?.value.trim() || '';
  const fromLat = parseFloat(document.getElementById('transitFromLat')?.value);
  const fromLng = parseFloat(document.getElementById('transitFromLng')?.value);

  const toName = document.getElementById('transitToName')?.value.trim() || '';
  const toLat = parseFloat(document.getElementById('transitToLat')?.value);
  const toLng = parseFloat(document.getElementById('transitToLng')?.value);

  let fromPoint = null;
  if (fromName || !isNaN(fromLat) || !isNaN(fromLng)) {
    fromPoint = { name: fromName, lat: isNaN(fromLat) ? 0 : fromLat, lng: isNaN(fromLng) ? 0 : fromLng };
  }

  let toPoint = null;
  if (toName || !isNaN(toLat) || !isNaN(toLng)) {
    toPoint = { name: toName, lat: isNaN(toLat) ? 0 : toLat, lng: isNaN(toLng) ? 0 : toLng };
  }

  if (!Array.isArray(appState.customTransits)) {
    appState.customTransits = Object.values(appState.customTransits || {});
  }

  let existingIndex = appState.customTransits.findIndex(ct => ct.id === id);
  const transitData = { id, name, mode, desc, isNightTransit, nightCount, fromPoint, toPoint };

  if (existingIndex >= 0) {
    appState.customTransits[existingIndex] = { ...appState.customTransits[existingIndex], ...transitData };
  } else {
    appState.customTransits.push(transitData);
  }

  if (typeof invalidateRouteCache === 'function') {
    invalidateRouteCache();
  }

  saveToLocalStorage();
  closeModal('transitModal');
  renderApp();
}

// ==========================================
// 6. GESTION DU CLUSTERING & AIDE
// ==========================================

function openClusteringModal() {
  openModal('clusteringModal');
}

function runClusteringAlgorithm() {
  const radiusKm = parseFloat(document.getElementById('clusterRadiusInput').value) || 25;
  const minSpots = parseInt(document.getElementById('clusterMinSpotsInput').value) || 2;

  // Un spot entre dans un cluster tant qu'il n'a AUCUN rattachement : en v2.6 la
  // relation unique est portée par spot.attach (plus de table journalière à sonder).
  const unassignedSpots = appState.spots.filter(s => !isItemAttached(s));

  if (unassignedSpots.length === 0) {
    alert('Tous les spots sont déjà rattachés à un transit ou à une journée.');
    closeModal('clusteringModal');
    return;
  }

  const clusters = [];
  const visited = new Set();

  unassignedSpots.forEach(spot => {
    if (visited.has(spot.id)) return;
    const cluster = [spot];
    visited.add(spot.id);

    unassignedSpots.forEach(other => {
      if (spot.id === other.id || visited.has(other.id)) return;
      const dist = haversineDistanceKm(spot.lat, spot.lng, other.lat, other.lng);
      if (dist <= radiusKm) {
        cluster.push(other);
        visited.add(other.id);
      }
    });

    if (cluster.length >= minSpots) {
      clusters.push(cluster);
    }
  });

  if (clusters.length === 0) {
    alert(`Aucun cluster de spots à proximité (${radiusKm} km) trouvé.`);
  } else {
    clusters.forEach((cluster, idx) => {
      const color = '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6, '0');
      const newZone = {
        id: 'zone_cluster_' + Date.now() + '_' + idx,
        name: `Cluster ${idx + 1} (${cluster.length} spots)`,
        desc: `Zone générée automatiquement par le clustering (${radiusKm} km)`,
        color
      };
      appState.zones.push(newZone);

      let sumLat = 0, sumLng = 0;
      cluster.forEach(s => { sumLat += s.lat; sumLng += s.lng; });
      const avgLat = sumLat / cluster.length;
      const avgLng = sumLng / cluster.length;

      appState.hotels.push({
        id: 'hotel_cluster_' + Date.now() + '_' + idx,
        name: `Hôtel suggéré Cluster ${idx + 1}`,
        lat: avgLat,
        lng: avgLng,
        nights: 1,
        zoneId: newZone.id,
        desc: 'Point central généré pour le cluster',
        radiusKm
      });
    });

    if (typeof invalidateRouteCache === 'function') {
      invalidateRouteCache();
    }

    alert(`${clusters.length} zone(s) et hébergement(s) créés avec succès !`);
  }

  closeModal('clusteringModal');
  renderApp();
  saveToLocalStorage();
}

async function openHelpModal() {
  openModal('helpModal');
  const container = document.getElementById('helpModalContent');
  if (!container) return;

  container.innerHTML = '<div class="p-8 text-center text-slate-400"><i class="fa-solid fa-spinner fa-spin mr-2"></i> Chargement du guide...</div>';

  try {
    const res = await fetch('help.html');
    if (res.ok) {
      const helpText = await res.text();
      // help.html est un fragment HTML deja mis en forme : on ne le passe pas au
      // convertisseur Markdown, qui injecterait des <br><br> et doublerait le padding.
      container.innerHTML = /^\s*</.test(helpText) ? helpText : formatMarkdownToHtml(helpText);
    } else {
      container.innerHTML = '<div class="p-6 text-center text-red-500">Impossible de charger le fichier help.html</div>';
    }
  } catch (err) {
    container.innerHTML = '<div class="p-6 text-center text-red-500">Erreur lors de la lecture du guide utilisateur.</div>';
  }
}

/**
 * Markdown de bas niveau, utilisé pour le guide affiché dans le modal Aide.
 * L'échappement se fait AVANT les remplacements : le convertisseur ne peut plus
 * recopier une balise présente dans le texte source (constat A21). Le fichier
 * `help.html` du dépôt, lui, reste injecté tel quel — c'est un fichier livré, à la
 * même frontière de confiance que `pvi.html`, et non une donnée importée : A21
 * n'est donc fermé que pour la branche Markdown.
 */
function formatMarkdownToHtml(md) {
  return esc(String(md == null ? '' : md))
    .replace(/^### (.*$)/gim, '<h3 class="text-base font-bold text-slate-900 dark:text-white mt-4 mb-2">$1</h3>')
    .replace(/^## (.*$)/gim, '<h2 class="text-lg font-bold text-indigo-600 dark:text-indigo-400 mt-6 mb-3 border-b border-slate-200 dark:border-slate-800 pb-1">$1</h2>')
    .replace(/^# (.*$)/gim, '<h1 class="text-xl font-extrabold text-slate-900 dark:text-white mt-4 mb-4">$1</h1>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/^\- (.*$)/gim, '<li class="ml-4 list-disc">$1</li>')
    .replace(/\n\n/g, '<br><br>');
}

// ==========================================
// 7. AUTO-COMPLÉTION & RECHERCHE NOMINATIM
// ==========================================

function filterSpotParentOptions() {
  const query = document.getElementById('spotParentSearch').value.toLowerCase();
  const dropdown = document.getElementById('spotParentDropdown');
  const currentSpotId = document.getElementById('spotId').value;
  const currentLat = parseFloat(document.getElementById('spotLat').value) || appState.departurePoint.lat;
  const currentLng = parseFloat(document.getElementById('spotLng').value) || appState.departurePoint.lng;

  let candidates = appState.spots.filter(s => s.id !== currentSpotId && !s.parentId);
  candidates.sort((a, b) => {
    const dA = haversineDistanceKm(currentLat, currentLng, a.lat, a.lng);
    const dB = haversineDistanceKm(currentLat, currentLng, b.lat, b.lng);
    return dA - dB;
  });

  if (query) {
    candidates = candidates.filter(s => s.name.toLowerCase().includes(query));
  }

  dropdown.innerHTML = '';
  if (candidates.length === 0) {
    dropdown.innerHTML = '<div class="p-2 text-slate-500 italic">Aucun spot parent disponible</div>';
  } else {
    dropdown.innerHTML += `<div class="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer font-medium text-slate-500" onclick="selectSpotParent('', 'Aucun (Macro-spot)')">Aucun (Macro-spot)</div>`;
    candidates.forEach(s => {
      const dist = haversineDistanceKm(currentLat, currentLng, s.lat, s.lng);
      dropdown.innerHTML += `
        <div class="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer flex justify-between items-center" onclick="selectSpotParent(${jsArg(s.id)}, ${jsArg(s.name)})">
          <span class="font-semibold text-slate-800 dark:text-slate-200">${esc(s.name)}</span>
          <span class="text-[10px] text-indigo-600 dark:text-indigo-400 font-mono">${dist.toFixed(1)} km</span>
        </div>
      `;
    });
  }
  dropdown.classList.remove('hidden');
}

function selectSpotParent(id, name) {
  document.getElementById('spotParentId').value = id;
  document.getElementById('spotParentSearch').value = id ? name : '';
  document.getElementById('spotParentDropdown').classList.add('hidden');
}

function filterSpotTargetOptions() {
  // v2.6 : l'ancien peigne est remplacé par le sélecteur unique de rattachement.
  openAttachPicker(null, ITEM_TYPE.SPOT, document.getElementById('spotId').value || null);
}
function _v24PeigneSpotSansAppel() {
  const query = document.getElementById('spotTargetSearch').value.toLowerCase();
  const dropdown = document.getElementById('spotTargetDropdown');
  const validTransits = getTransits();
  const totalDays = getTotalDays();
  const computed = getZoneComputedDates();

  let options = [];
  options.push({ type: '', val: '', label: 'Libre / Non rattaché', sub: '' });

  validTransits.forEach(t => {
    options.push({ type: 'transit', val: t.id, label: `Transit: ${t.name}`, sub: `Mode : ${t.mode || 'Voiture'}` });
  });

  for (let d = 0; d < totalDays; d++) {
    const dateStr = deltaToDateStr(d);
    const z = appState.zones.find(zone => {
      const comp = computed[zone.id];
      return comp && d >= comp.checkinDay && d <= comp.checkoutDay;
    });
    const subText = z ? `Secteur : ${z.name}` : 'Sans secteur';
    options.push({ type: 'day', val: d.toString(), label: `Jour J+${d} (${dateStr})`, sub: subText });
  }

  if (query) {
    options = options.filter(o => o.label.toLowerCase().includes(query) || o.sub.toLowerCase().includes(query));
  }

  dropdown.innerHTML = '';
  options.forEach(o => {
    dropdown.innerHTML += `
      <div class="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer flex justify-between items-center" onclick="selectSpotTarget('${o.type}', '${o.val}', '${o.label.replace(/'/g, "\'")}')">
        <span class="font-semibold text-slate-800 dark:text-slate-200">${o.label}</span>
        <span class="text-[10px] text-slate-500">${o.sub}</span>
      </div>
    `;
  });
  dropdown.classList.remove('hidden');
}

function selectSpotTarget(type, val, label) {
  document.getElementById('spotTargetType').value = type;
  document.getElementById('spotTargetValue').value = val;
  document.getElementById('spotTargetSearch').value = val !== '' ? label : '';
  document.getElementById('spotTargetDropdown').classList.add('hidden');
}

function filterBpTargetOptions() {
  // v2.6 : l'ancien peigne est remplacé par le sélecteur unique de rattachement.
  openAttachPicker(null, ITEM_TYPE.BONPLAN, document.getElementById('bonPlanId').value || null);
}
function _v24PeigneBpSansAppel() {
  const query = document.getElementById('bpTargetSearch').value.toLowerCase();
  const dropdown = document.getElementById('bpTargetDropdown');
  const validTransits = getTransits();
  const totalDays = getTotalDays();
  const computed = getZoneComputedDates();

  let options = [];
  options.push({ type: '', val: '', label: 'Libre / Non rattaché', sub: '' });

  validTransits.forEach(t => {
    options.push({ type: 'transit', val: t.id, label: `Transit: ${t.name}`, sub: `Mode : ${t.mode || 'Voiture'}` });
  });

  for (let d = 0; d < totalDays; d++) {
    const dateStr = deltaToDateStr(d);
    const z = appState.zones.find(zone => {
      const comp = computed[zone.id];
      return comp && d >= comp.checkinDay && d <= comp.checkoutDay;
    });
    const subText = z ? `Secteur : ${z.name}` : 'Sans secteur';
    options.push({ type: 'day', val: d.toString(), label: `Jour J+${d} (${dateStr})`, sub: subText });
  }

  if (query) {
    options = options.filter(o => o.label.toLowerCase().includes(query) || o.sub.toLowerCase().includes(query));
  }

  dropdown.innerHTML = '';
  options.forEach(o => {
    dropdown.innerHTML += `
      <div class="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer flex justify-between items-center" onclick="selectBpTarget('${o.type}', '${o.val}', '${o.label.replace(/'/g, "\'")}')">
        <span class="font-semibold text-slate-800 dark:text-slate-200">${o.label}</span>
        <span class="text-[10px] text-slate-500">${o.sub}</span>
      </div>
    `;
  });
  dropdown.classList.remove('hidden');
}

function selectBpTarget(type, val, label) {
  document.getElementById('bpTargetType').value = type;
  document.getElementById('bpTargetValue').value = val;
  document.getElementById('bpTargetSearch').value = val !== '' ? label : '';
  document.getElementById('bpTargetDropdown').classList.add('hidden');
}

async function searchSpotAddress() {
  console.log('[searchSpotAddress] Called with query');
  const q = document.getElementById('spotSearchQuery').value.trim();
  const resContainer = document.getElementById('spotSearchResults');
  if (!q) {
    console.warn('[searchSpotAddress] Empty query');
    return;
  }

  resContainer.innerHTML = '<div class="p-2 text-slate-500">Recherche...</div>';
  resContainer.classList.remove('hidden');

  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}`);
    const data = await res.json();
    console.log('[searchSpotAddress] Received', data.length, 'results');
    resContainer.innerHTML = '';

    if (data.length === 0) {
      resContainer.innerHTML = '<div class="p-2 text-slate-500">Aucun résultat</div>';
    } else {
      data.slice(0, 5).forEach(item => {
        const lat = parseFloat(item.lat);
        const lon = parseFloat(item.lon);
        const displayName = item.display_name;
        const shortName = displayName.split(',')[0];

        const resultDiv = document.createElement('div');
        resultDiv.className = 'p-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer border-b border-slate-100 dark:border-slate-800 text-xs';

        const nameSpan = document.createElement('span');
        nameSpan.className = 'font-bold block';
        nameSpan.textContent = shortName;
        resultDiv.appendChild(nameSpan);

        const descSpan = document.createElement('span');
        descSpan.className = 'text-[10px] text-slate-500 block truncate';
        descSpan.textContent = displayName;
        resultDiv.appendChild(descSpan);

        resultDiv.addEventListener('click', () => {
          console.log('[searchSpotAddress] Result clicked:', { lat, lon, name: shortName });
          applySpotAddress(shortName, displayName, lat, lon);
        });

        resContainer.appendChild(resultDiv);
      });
    }
  } catch (err) {
    console.error('[searchSpotAddress] Error:', err);
    resContainer.innerHTML = '<div class="p-2 text-red-500">Erreur réseau</div>';
  }
}

function applySpotAddress(name, desc, lat, lng) {
  console.log('[applySpotAddress] Called with:', { name, lat, lng });
  const spotNameEl = document.getElementById('spotName');
  const spotLatEl = document.getElementById('spotLat');
  const spotLngEl = document.getElementById('spotLng');
  const resContainer = document.getElementById('spotSearchResults');

  if (spotNameEl) spotNameEl.value = name;
  else console.error('[applySpotAddress] spotName element not found');
  if (spotLatEl) spotLatEl.value = lat;
  else console.error('[applySpotAddress] spotLat element not found');
  if (spotLngEl) spotLngEl.value = lng;
  else console.error('[applySpotAddress] spotLng element not found');

  if (resContainer) resContainer.classList.add('hidden');
  else console.warn('[applySpotAddress] spotSearchResults not found');

  console.log('[applySpotAddress] Fields updated successfully');
}
async function searchHotelAddress() {
  console.log('[searchHotelAddress] Called with query');
  const q = document.getElementById('hotelSearchQuery').value.trim();
  const resContainer = document.getElementById('hotelSearchResults');
  if (!q) {
    console.warn('[searchHotelAddress] Empty query');
    return;
  }

  resContainer.innerHTML = '<div class="p-2 text-slate-500">Recherche...</div>';
  resContainer.classList.remove('hidden');

  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}`);
    const data = await res.json();
    console.log('[searchHotelAddress] Received', data.length, 'results');
    resContainer.innerHTML = '';

    if (data.length === 0) {
      resContainer.innerHTML = '<div class="p-2 text-slate-500">Aucun résultat</div>';
    } else {
      data.slice(0, 5).forEach(item => {
        const lat = parseFloat(item.lat);
        const lon = parseFloat(item.lon);
        const displayName = item.display_name;
        const shortName = displayName.split(',')[0];

        const resultDiv = document.createElement('div');
        resultDiv.className = 'p-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer border-b border-slate-100 dark:border-slate-800 text-xs';

        const nameSpan = document.createElement('span');
        nameSpan.className = 'font-bold block';
        nameSpan.textContent = shortName;
        resultDiv.appendChild(nameSpan);

        const descSpan = document.createElement('span');
        descSpan.className = 'text-[10px] text-slate-500 block truncate';
        descSpan.textContent = displayName;
        resultDiv.appendChild(descSpan);

        resultDiv.addEventListener('click', () => {
          console.log('[searchHotelAddress] Result clicked:', { lat, lon, name: shortName });
          applyHotelAddress(shortName, displayName, lat, lon);
        });

        resContainer.appendChild(resultDiv);
      });
    }
  } catch (err) {
    console.error('[searchHotelAddress] Error:', err);
    resContainer.innerHTML = '<div class="p-2 text-red-500">Erreur réseau</div>';
  }
}

function applyHotelAddress(name, desc, lat, lng) {
  console.log('[applyHotelAddress] Called with:', { name, lat, lng });
  const hotelNameEl = document.getElementById('hotelName');
  const hotelLatEl = document.getElementById('hotelLat');
  const hotelLngEl = document.getElementById('hotelLng');
  const resContainer = document.getElementById('hotelSearchResults');

  if (hotelNameEl) hotelNameEl.value = name;
  else console.error('[applyHotelAddress] hotelName element not found');
  if (hotelLatEl) hotelLatEl.value = lat;
  else console.error('[applyHotelAddress] hotelLat element not found');
  if (hotelLngEl) hotelLngEl.value = lng;
  else console.error('[applyHotelAddress] hotelLng element not found');

  if (resContainer) resContainer.classList.add('hidden');
  else console.warn('[applyHotelAddress] hotelSearchResults not found');

  console.log('[applyHotelAddress] Fields updated successfully');
}
async function searchBpAddress() {
  console.log('[searchBpAddress] Called with query');
  const q = document.getElementById('bpSearchQuery').value.trim();
  const resContainer = document.getElementById('bpSearchResults');
  if (!q) {
    console.warn('[searchBpAddress] Empty query');
    return;
  }

  resContainer.innerHTML = '<div class="p-2 text-slate-500">Recherche...</div>';
  resContainer.classList.remove('hidden');

  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}`);
    const data = await res.json();
    console.log('[searchBpAddress] Received', data.length, 'results');
    resContainer.innerHTML = '';

    if (data.length === 0) {
      resContainer.innerHTML = '<div class="p-2 text-slate-500">Aucun résultat</div>';
    } else {
      data.slice(0, 5).forEach(item => {
        const lat = parseFloat(item.lat);
        const lon = parseFloat(item.lon);
        const displayName = item.display_name;
        const shortName = displayName.split(',')[0];

        const resultDiv = document.createElement('div');
        resultDiv.className = 'p-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer border-b border-slate-100 dark:border-slate-800 text-xs';

        const nameSpan = document.createElement('span');
        nameSpan.className = 'font-bold block';
        nameSpan.textContent = shortName;
        resultDiv.appendChild(nameSpan);

        const descSpan = document.createElement('span');
        descSpan.className = 'text-[10px] text-slate-500 block truncate';
        descSpan.textContent = displayName;
        resultDiv.appendChild(descSpan);

        resultDiv.addEventListener('click', () => {
          console.log('[searchBpAddress] Result clicked:', { lat, lon, name: shortName });
          applyBpAddress(shortName, displayName, lat, lon);
        });

        resContainer.appendChild(resultDiv);
      });
    }
  } catch (err) {
    console.error('[searchBpAddress] Error:', err);
    resContainer.innerHTML = '<div class="p-2 text-red-500">Erreur réseau</div>';
  }
}

function applyBpAddress(name, desc, lat, lng) {
  console.log('[applyBpAddress] Called with:', { name, lat, lng });
  const bpTitleEl = document.getElementById('bonPlanTitle');
  const bpLatEl = document.getElementById('bonPlanLat');
  const bpLngEl = document.getElementById('bonPlanLng');
  const resContainer = document.getElementById('bpSearchResults');

  if (bpTitleEl) bpTitleEl.value = name;
  else console.error('[applyBpAddress] bonPlanTitle element not found');
  if (bpLatEl) bpLatEl.value = lat;
  else console.error('[applyBpAddress] bonPlanLat element not found');
  if (bpLngEl) bpLngEl.value = lng;
  else console.error('[applyBpAddress] bonPlanLng element not found');

  if (resContainer) resContainer.classList.add('hidden');
  else console.warn('[applyBpAddress] bpSearchResults not found');

  console.log('[applyBpAddress] Fields updated successfully');
}
async function searchEndpointAddress() {
  console.log('[searchEndpointAddress] Called with query');
  const q = document.getElementById('endpointSearchQuery').value.trim();
  const resContainer = document.getElementById('endpointSearchResults');
  if (!q) {
    console.warn('[searchEndpointAddress] Empty query');
    return;
  }

  resContainer.innerHTML = '<div class="p-2 text-slate-500">Recherche...</div>';
  resContainer.classList.remove('hidden');

  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}`);
    const data = await res.json();
    console.log('[searchEndpointAddress] Received', data.length, 'results');
    resContainer.innerHTML = '';

    if (data.length === 0) {
      resContainer.innerHTML = '<div class="p-2 text-slate-500">Aucun résultat</div>';
    } else {
      data.slice(0, 5).forEach(item => {
        const lat = parseFloat(item.lat);
        const lon = parseFloat(item.lon);
        const displayName = item.display_name;
        const shortName = displayName.split(',')[0];

        const resultDiv = document.createElement('div');
        resultDiv.className = 'p-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer border-b border-slate-100 dark:border-slate-800 text-xs';

        const nameSpan = document.createElement('span');
        nameSpan.className = 'font-bold block';
        nameSpan.textContent = shortName;
        resultDiv.appendChild(nameSpan);

        const descSpan = document.createElement('span');
        descSpan.className = 'text-[10px] text-slate-500 block truncate';
        descSpan.textContent = displayName;
        resultDiv.appendChild(descSpan);

        resultDiv.addEventListener('click', () => {
          console.log('[searchEndpointAddress] Result clicked:', { lat, lon, name: shortName });
          applyEndpointAddress(displayName, lat, lon);
        });

        resContainer.appendChild(resultDiv);
      });
    }
  } catch (err) {
    console.error('[searchEndpointAddress] Error:', err);
    resContainer.innerHTML = '<div class="p-2 text-red-500">Erreur réseau</div>';
  }
}

function applyEndpointAddress(name, lat, lng) {
  console.log('[applyEndpointAddress] Called with:', { name, lat, lng });
  const endpointNameEl = document.getElementById('endpointName');
  const endpointLatEl = document.getElementById('endpointLat');
  const endpointLngEl = document.getElementById('endpointLng');
  const resContainer = document.getElementById('endpointSearchResults');

  if (endpointNameEl) endpointNameEl.value = name;
  else console.error('[applyEndpointAddress] endpointName element not found');
  if (endpointLatEl) endpointLatEl.value = lat;
  else console.error('[applyEndpointAddress] endpointLat element not found');
  if (endpointLngEl) endpointLngEl.value = lng;
  else console.error('[applyEndpointAddress] endpointLng element not found');

  if (resContainer) resContainer.classList.add('hidden');
  else console.warn('[applyEndpointAddress] endpointSearchResults not found');

  console.log('[applyEndpointAddress] Fields updated successfully');
}

// ==========================================
// 7bis. SÉLECTEUR DE RATTACHEMENT UNIQUE (v2.6) — 2 entrées, 1 modale, 1 écriture
// ==========================================

/**
 * Échappement pour les libellés du sélecteur de rattachement : nœuds de texte et
 * valeurs d'attribut uniquement. `state.js:esc()` fait la même chose et sert de
 * point d'entrée aux trois scripts ; les usages existants restent ici pour ne pas
 * faire bouger les 15 appels du module. Pour un argument de gestionnaire en ligne
 * (`onclick="fn(...)"`), ce n'est PAS suffisant : utiliser `jsArg()`.
 */
function escAttachHtml(text) {
  return String(text == null ? '' : text).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

/** Le modal Point ne fait QUE LIRE le rattachement : seul le sélecteur l'écrit. */
function renderModalAttachment(itemType, item) {
  const prefix = itemType === ITEM_TYPE.BONPLAN ? 'bpAttach' : 'spotAttach';
  const label = document.getElementById(prefix + 'Label');
  const button = document.getElementById(prefix + 'Button');
  if (!label) return;
  if (!item) {
    label.innerText = 'Nouveau point — à rattacher depuis une tournée ou depuis la banque';
    if (button) button.classList.add('hidden');
    return;
  }
  label.innerText = attachLabel(item.attach);
  if (button) {
    button.classList.remove('hidden');
    button.onclick = () => openAttachPicker(cidOfItem(item), itemType, item.id);
  }
}

const attachPicker = { cid: null, itemType: null, itemId: null };

/**
 * @param {string|null} cid      conteneur visé (mode ajout) — null en mode déplacement
 * @param {string|null} itemType 'spot' | 'bonplan' (mode déplacement)
 * @param {string|null} itemId   item à rattacher (mode déplacement)
 */
function openAttachPicker(cid, itemType, itemId) {
  attachPicker.cid = cid || null;
  attachPicker.itemType = itemType || null;
  attachPicker.itemId = itemId || null;

  const search = document.getElementById('attachPickerSearch');
  if (search) search.value = '';
  const title = document.getElementById('attachPickerTitle');
  const subtitle = document.getElementById('attachPickerSubtitle');

  if (itemId) {
    const item = findItem(itemType, itemId);
    const from = cidOfItem(item);
    if (title) title.innerText = 'Rattacher « ' + itemName(item) + ' »';
    if (subtitle) subtitle.innerHTML = 'Une seule relation à la fois : le point quitte <strong>'
      + escAttachHtml(from ? getContainerLabel(from) : 'aucun conteneur')
      + '</strong>. Le bouton ⇄ de la tournée fait l’aller-retour sans ouvrir cette fenêtre.';
  } else {
    const day = dayFromCid(cid);
    if (title) {
      title.innerText = day === null
        ? 'Ajouter une étape à « ' + getContainerLabel(cid) + ' »'
        : 'Ajouter un point à la ' + getContainerLabel(cid);
    }
    if (subtitle) {
      subtitle.innerHTML = 'Tri par <strong>' + (day === null ? 'distance au tracé' : 'distance au départ du jour')
        + '</strong> · 1 clic = attacher en fin de tournée · sans changer d’onglet.';
    }
  }

  renderAttachPicker();
  openModal('attachPickerModal');
}

function closeAttachPicker() { closeModal('attachPickerModal'); }
function attachPickerFilter() { renderAttachPicker(); }

/** Point de départ du conteneur : extrémité du trajet, ou départ de la tournée du jour. */
function attachOriginOf(cid) {
  const day = dayFromCid(cid);
  if (day !== null) {
    const route = calculateDayRoute(day);
    if (route.originPoint) return route.originPoint;
    const zone = getZoneForDay(day);
    return (zone ? getZoneAnchorPoint(zone.id) : null) || appState.departurePoint;
  }
  const ends = getTransitEnds(getTransits().find(t => t.id === String(cid)));
  return ends.from || appState.departurePoint;
}

function attachPickerRow(o) {
  return `<button onclick="${o.fn}" class="w-full text-left p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-indigo-400 dark:hover:border-indigo-600 flex items-center gap-2.5">
    <span class="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-xs ${o.cls}"><i class="fa-solid ${o.ico}"></i></span>
    <span class="min-w-0 flex-1"><span class="block truncate text-xs font-semibold">${o.title}</span><span class="block text-[11px] text-slate-500 dark:text-slate-400">${o.sub}</span></span>
    ${o.badge ? `<span class="text-[10px] px-1.5 py-0.5 rounded ${o.badgeCls} font-semibold flex-shrink-0">${o.badge}</span>` : '<i class="fa-solid fa-plus text-slate-400 text-xs"></i>'}
  </button>`;
}

/* SUPPRIME : ancienne version de renderAttachPicker, double emploi avec la
   version complete qui suit (groupes, libelle de jour sans date invalide). */

/** Les deux modes du sélecteur : ajouter un point à un conteneur, ou déplacer un point. */
function renderAttachPicker() {
  const body = document.getElementById('attachPickerList');
  if (!body) return;
  const search = document.getElementById('attachPickerSearch');
  const q = (search ? search.value : '').trim().toLowerCase();
  const hit = txt => !q || String(txt).toLowerCase().includes(q);
  const rows = [];
  const groupTitle = t => '<p class="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-2 mb-1">' + t + '</p>';

  if (attachPicker.itemId) {
    const item = findItem(attachPicker.itemType, attachPicker.itemId);
    const current = cidOfItem(item);

    if (hit('libre aucun rattachement banque')) {
      rows.push(attachPickerRow({
        fn: "attachPickerPick('')", ico: 'fa-circle-dotted',
        cls: 'bg-slate-100 dark:bg-slate-800 text-slate-500',
        title: 'Aucun rattachement — rester dans la banque',
        sub: 'Le point ne sera compté dans aucune tournée'
      }));
    }

    const legs = getTransits().filter(t => hit((t.label || '') + ' ' + (t.name || '') + ' trajet'));
    if (legs.length) {
      rows.push(groupTitle('Trajets'));
      legs.forEach(t => rows.push(attachPickerRow({
        fn: 'attachPickerPick(' + jsArg(t.id) + ')', ico: 'fa-van-shuttle',
        cls: 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300',
        title: escAttachHtml(t.label || t.name),
        sub: 'Jour J+' + (t.day === null || t.day === undefined ? '?' : t.day)
          + (Number.isFinite(Number(t.day)) ? ' · ' + deltaToDateStr(t.day) : '')
          + (t.isNightTransit ? ' · nuit à bord' : ''),
        badge: current === t.id ? 'actuel' : '',
        badgeCls: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
      })));
    }

    const dayRows = [];
    for (let d = 0; d < getTotalDays(); d++) {
      const zone = getZoneForDay(d);
      if (hit('jour ' + (d + 1) + ' ' + deltaToDateStr(d) + ' ' + (zone ? zone.name : 'hors secteur'))) dayRows.push({ d, zone });
    }
    if (dayRows.length) {
      rows.push(groupTitle('Journées'));
      dayRows.forEach(entry => rows.push(attachPickerRow({
        fn: 'attachPickerPick(' + jsArg(dayCid(entry.d)) + ')', ico: 'fa-calendar-day',
        cls: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
        title: 'Journée du ' + escAttachHtml(deltaToDateStr(entry.d)) + ' (J+' + entry.d + ')',
        sub: escAttachHtml(entry.zone ? entry.zone.name : 'Hors secteur'),
        badge: current === dayCid(entry.d) ? 'actuel' : '',
        badgeCls: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
      })));
    }
    if (!rows.length) rows.push('<p class="p-3 text-xs text-slate-500">Aucun conteneur disponible.</p>');
    body.innerHTML = rows.join('');
    return;
  }

  const cid = attachPicker.cid;
  const isLeg = dayFromCid(cid) === null;
  const ends = isLeg ? getTransitEnds(getTransits().find(t => t.id === String(cid))) : null;
  const origin = attachOriginOf(cid);

  const candidates = [];
  forEachItem((item, type) => {
    if (!hit(itemName(item))) return;
    const distanceKm = (isLeg && ends.from && ends.to)
      ? distanceToSegmentKm(item, ends.from, ends.to)
      : haversineDistanceKm(origin.lat, origin.lng, item.lat, item.lng);
    candidates.push({ item, type, distanceKm });
  });
  candidates.sort((a, b) => a.distanceKm - b.distanceKm);

  const here = candidates.filter(c => cidOfItem(c.item) === cid);
  const near = candidates.filter(c => cidOfItem(c.item) !== cid && c.distanceKm <= COHERENCE.LEG_OFF_TRACK_KM);
  const elsewhere = candidates.filter(c => cidOfItem(c.item) !== cid && c.distanceKm > COHERENCE.LEG_OFF_TRACK_KM);

  const group = (title, list) => {
    if (!list.length) return;
    rows.push(groupTitle(title + ' (' + list.length + ')'));
    list.forEach(c => rows.push(attachPickerRow({
      fn: 'attachPickerPick(' + jsArg(c.type + '|' + c.item.id) + ', 1)',
      ico: c.type === ITEM_TYPE.BONPLAN ? 'fa-lightbulb' : 'fa-location-dot',
      cls: c.type === ITEM_TYPE.BONPLAN
        ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
        : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
      title: escAttachHtml(itemName(c.item)),
      sub: c.distanceKm.toFixed(1) + ' km ' + (isLeg ? 'du tracé' : 'du départ') + ' · '
        + Number(c.item.lat).toFixed(3) + ', ' + Number(c.item.lng).toFixed(3),
      badge: isItemAttached(c.item)
        ? 'déjà ' + (c.item.attach.kind === 'transit' ? 'sur un trajet' : 'dans une journée') : '',
      badgeCls: 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200'
    })));
  };

  group(isLeg ? 'Sur le trajet' : 'Dans cette tournée', here);
  group('À moins de ' + COHERENCE.LEG_OFF_TRACK_KM + ' km', near);
  group('Ailleurs dans le voyage', elsewhere);
  if (!rows.length) rows.push('<p class="p-3 text-xs text-slate-500">Aucun point ne correspond à cette recherche.</p>');
  body.innerHTML = rows.join('');
}

function attachPickerPick(value, asAdd) {
  if (asAdd) {
    const parts = String(value).split('|');
    applyAttachment(parts[0], parts[1], attachPicker.cid, 'ajouté à la tournée depuis le panneau du jour');
  } else {
    applyAttachment(attachPicker.itemType, attachPicker.itemId, value || null,
      'rattachement déplacé en un geste, sans changer d’onglet');
  }
  closeAttachPicker();
}

/** Écrit le rattachement, amène l'utilisateur sur le conteneur, le lui dit. */
function applyAttachment(itemType, itemId, cid, note) {
  const res = setAttachment(itemType, itemId, cid);
  const item = findItem(itemType, itemId);
  if (!res.ok) {
    showAppFeedback('<i class="fa-solid fa-triangle-exclamation mr-1 text-amber-500"></i>' + escAttachHtml(res.message));
    return res;
  }

  const day = dayFromCid(res.cid);
  if (day !== null) appState.currentSelectedDay = day;
  else {
    const leg = getTransits().find(t => t.id === res.cid);
    if (leg && Number.isFinite(Number(leg.day))) appState.currentSelectedDay = Number(leg.day);
  }

  showAppFeedback('<i class="fa-solid fa-circle-check mr-1 text-emerald-600"></i><strong>' + escAttachHtml(itemName(item))
    + '</strong> ' + (res.cid
      ? 'rattaché à <strong>' + escAttachHtml(getContainerLabel(res.cid)) + '</strong>'
      : 'rendu <strong>libre</strong> — il reste dans la banque')
    + (note ? ' <span class="opacity-70">— ' + escAttachHtml(note) + '</span>' : ''));

  invalidateRouteCache();
  renderApp();
  saveToLocalStorage();
  return res;
}

/** ✕ Retirer de la tournée : le point n'est jamais supprimé du voyage. */
function attachDetach(itemType, itemId) {
  const item = findItem(itemType, itemId);
  removeAttachment(itemType, itemId);
  showAppFeedback('<i class="fa-solid fa-link-slash mr-1 text-amber-600"></i><strong>' + escAttachHtml(itemName(item))
    + '</strong> quitte la tournée mais <strong>reste dans la banque</strong> : rien n’est supprimé du voyage.');
  invalidateRouteCache();
  renderApp();
  saveToLocalStorage();
}

/** ⇄ Basculer entre le trajet du jour et la tournée de la journée. */
function attachToggle(itemType, itemId) {
  const res = toggleAttachmentContainer(itemType, itemId);
  if (!res.ok) {
    showAppFeedback('<i class="fa-solid fa-circle-info mr-1"></i>' + escAttachHtml(res.message));
    return;
  }
  applyAttachment(itemType, itemId, res.cid, 'bascule ⇄ depuis la tournée');
}

/** ↑ ↓ Réordonner dans le seul conteneur du point. */
function attachMove(itemType, itemId, direction) {
  const res = moveAttachment(itemType, itemId, direction);
  if (!res.ok) {
    showAppFeedback('<i class="fa-solid fa-circle-info mr-1"></i>' + escAttachHtml(res.message));
    return;
  }
  invalidateRouteCache();
  renderApp();
  saveToLocalStorage();
}

/** Réparation proposée par la cohérence : rattachement au trajet le plus proche. */
function attachRepairNearest(itemType, itemId) {
  const item = findItem(itemType, itemId);
  const best = nearestLegForItem(item);
  if (!best) {
    showAppFeedback('Aucun trajet sur lequel réparer « ' + escAttachHtml(itemName(item)) + ' ».');
    return;
  }
  applyAttachment(itemType, itemId, best.transit.id,
    'réparé automatiquement : ' + best.distanceKm.toFixed(1) + ' km du tracé');
}

// __PICKER_LIST__

// ==========================================
// 8. IMPORT / EXPORT ZIP ET IMAGES EXIF
// ==========================================

function handlePhotoUpload(event, type) {
  const file = event.target.files[0];
  if (!file) return;

  EXIF.getData(file, function() {
    const lat = EXIF.getTag(this, 'GPSLatitude');
    const latRef = EXIF.getTag(this, 'GPSLatitudeRef');
    const lng = EXIF.getTag(this, 'GPSLongitude');
    const lngRef = EXIF.getTag(this, 'GPSLongitudeRef');

    if (lat && lng && latRef && lngRef) {
      const decLat = convertDMSToDD(lat[0], lat[1], lat[2], latRef);
      const decLng = convertDMSToDD(lng[0], lng[1], lng[2], lngRef);
      if (type === 'spot') {
        document.getElementById('spotLat').value = decLat.toFixed(6);
        document.getElementById('spotLng').value = decLng.toFixed(6);
      }
    }
  });

  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;
      const max_size = 800;

      if (width > height) {
        if (width > max_size) { height *= max_size / width; width = max_size; }
      } else {
        if (height > max_size) { width *= max_size / height; height = max_size; }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      const resizedBase64 = canvas.toDataURL('image/jpeg', 0.7);

      if (type === 'spot') {
        const imgThumb = document.getElementById('spotImgThumb');
        const preview = document.getElementById('spotPhotoPreview');
        if (imgThumb) imgThumb.src = resizedBase64;
        if (preview) preview.classList.remove('hidden');
      }
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function convertDMSToDD(degrees, minutes, seconds, direction) {
  let dd = degrees + minutes / 60 + seconds / 3600;
  if (direction === 'S' || direction === 'W') {
    dd = dd * -1;
  }
  return dd;
}

async function exportZIP() {
  if (typeof JSZip === 'undefined') {
    alert('Bibliothèque JSZip non disponible.');
    return;
  }

  const zip = new JSZip();
  const exportData = JSON.parse(JSON.stringify(appState));
  
  exportData.pivotDate = appState.pivotDate;

  delete exportData.routeCache;

  const imagesFolder = zip.folder('images');
  let imgCount = 0;

  exportData.spots.forEach(s => {
    if (s.imageBase64) {
      const filename = `spot_${safeFileToken(s.id)}.jpg`;
      const base64Data = s.imageBase64.replace(/^data:image\/(png|jpg|jpeg);base64,/, '');
      imagesFolder.file(filename, base64Data, { base64: true });
      s.imagePath = `images/${filename}`;
      delete s.imageBase64;
      imgCount++;
    }
  });

  zip.file('voyage.json', JSON.stringify(exportData, null, 2));

  try {
    const content = await zip.generateAsync({ type: 'blob' });
    const cleanName = (appState.name || 'Voyage').toLowerCase().replace(/[^a-z0-9]/g, '_');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(content);
    a.download = `${cleanName}.pvi`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch (err) {
    console.error('Erreur lors de l\'exportation ZIP :', err);
    alert('Échec de la création du fichier .pvi');
  }
}

/* ==========================================================================
   IMPORT .pvi — une étape = une cause = un message.
   Le lecteur distingue les contenant (ZIP historique, JSON plat que le champ
   fichier accepte déjà) et les contenus (schéma reconnu, ancien, plus récent).
   Rien n'est engagé avant qu'un rendu n'ait validé le paquet : un échec ne
   détruit plus le voyage affiché et n'est plus résumé à « lecture impossible ».
   ========================================================================== */

/** Causes d'échec d'import, traduites une par une à l'écran. */
const PVI_IMPORT_CAUSES = {
  read: 'le fichier est illisible (archive tronquée ou corrompue)',
  parse: 'son contenu n\'est pas du JSON exploitable',
  structure: 'aucun document de voyage n\'a été trouvé dans ce fichier',
  'too-recent': 'il a été écrit par une version plus récente que celle-ci',
  migrate: 'sa conversion vers le schéma actuel a échoué',
  render: 'il est importé mais ne s\'affiche pas'
};

function pviImportError(step, cause) {
  const err = new Error('[import .pvi] ' + step + ((cause && cause.message) ? ': ' + cause.message : ''));
  err.importStep = step;
  err.importCause = cause || null;
  return err;
}

/** Noms d'entrée déjà produits par l'application, par ordre de préférence. */
const PVI_ENTRY_CANDIDATES = ['voyage.json', 'data.json', 'state.json'];

/**
 * Extrait le document d'un paquet, quel que soit son contenant.
 * @returns {Promise<{state: Object, zip: Object|null}>} `zip` null si JSON plat.
 */
async function readPviPayload(file) {
  let buffer;
  try {
    buffer = await file.arrayBuffer();
  } catch (e) { throw pviImportError('read', e); }

  const head = new Uint8Array(buffer.byteLength >= 4 ? buffer.slice(0, 4) : 4);
  const isZip = head.length === 4 && head[0] === 0x50 && head[1] === 0x4B
    && head[2] === 0x03 && head[3] === 0x04;

  if (!isZip) {
    try {
      return { state: JSON.parse(new TextDecoder('utf-8').decode(buffer)), zip: null };
    } catch (e) { throw pviImportError('parse', e); }
  }

  let zip;
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch (e) { throw pviImportError('read', e); }

  let entry = null;
  for (const name of PVI_ENTRY_CANDIDATES) {
    entry = zip.file(name);
    if (entry) break;
  }
  if (!entry) {
    // Paquet d'une autre venue : un unique .json à la racine, sans deviner au-delà.
    const roots = Object.keys(zip.files)
      .filter(n => !zip.files[n].dir && /\.json$/i.test(n) && n.indexOf('/') === -1);
    if (roots.length === 1) entry = zip.file(roots[0]);
  }
  if (!entry) throw pviImportError('structure');

  try {
    return { state: JSON.parse(await entry.async('string')), zip: zip };
  } catch (e) { throw pviImportError('parse', e); }
}

/** Version de schéma déclarée : absente des paquets historiques, donc tenue pour 1. */
function importedSchemaVersion(raw) {
  const n = Number(raw && raw.schemaVersion);
  return (Number.isFinite(n) && n > 0) ? Math.floor(n) : 1;
}

/**
 * Paquet brut -> état v2.6 + rapport. Un paquet plus récent est refusé : le
 * normaliser vers le bas amputerait silencieusement le voyage d'autrui.
 */
function prepareImportedState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw pviImportError('structure');
  if (!Array.isArray(raw.zones) && !Array.isArray(raw.spots)) throw pviImportError('structure');

  const from = importedSchemaVersion(raw);
  if (from > STATE_SCHEMA_VERSION) {
    throw pviImportError('too-recent',
      new Error('schéma v' + from + ', application au schéma v' + STATE_SCHEMA_VERSION));
  }
  if (from < STATE_SCHEMA_VERSION || hasLegacyAttachments(raw)) {
    const migrated = migrateStateV1ToV2(raw);
    return { state: migrated.state, report: migrated.report, from: from, migrated: true };
  }
  return { state: normalizeState(raw), report: null, from: from, migrated: false };
}

async function importZIP(event) {
  const input = event && event.target;
  const file = input && input.files && input.files[0];
  if (!file) return;

  if (typeof JSZip === 'undefined') {
    alert('Bibliothèque JSZip non disponible.');
    if (input) input.value = '';
    return;
  }

  const fail = (err) => {
    const step = (err && err.importStep) || 'read';
    console.error('[import .pvi] échec à l\'étape « ' + step + ' »', err);
    const cause = (err && err.importCause && err.importCause.message)
      ? ' — ' + err.importCause.message : '';
    alert('Import impossible : ' + (PVI_IMPORT_CAUSES[step] || PVI_IMPORT_CAUSES.read) + '.' + cause
      + '\n\nLe voyage affiché n\'a pas été modifié.');
    if (input) input.value = '';
  };

  let payload;
  try {
    payload = await readPviPayload(file);
  } catch (err) { return fail(err); }

  let prepared;
  try {
    prepared = prepareImportedState(payload.state);
  } catch (err) { return fail(err); }

  // Images : un média absent ou illisible se signale, il n'annule pas le voyage.
  let missingMedia = 0;
  if (payload.zip) {
    for (const spot of prepared.state.spots || []) {
      if (!spot.imagePath) continue;
      try {
        const imgFile = payload.zip.file(spot.imagePath);
        if (!imgFile) { missingMedia++; continue; }
        spot.imageBase64 = `data:image/jpeg;base64,${await imgFile.async('base64')}`;
      } catch (e) { missingMedia++; }
    }
  }

  // Engagement : l'état précédent reste sous la main jusqu'à preuve du contraire.
  const previous = appState;
  appState = Object.assign(prepared.state, {
    viewMode: previous.viewMode,
    activeTab: previous.activeTab,
    mapFocusMode: previous.mapFocusMode,
    currentSelectedDay: 0
  });
  appState.routeCache = {};
  appState.isCacheStale = true;

  const pivotInput = document.getElementById('pivotDateInput');
  if (pivotInput) pivotInput.value = appState.pivotDate;
  const tripNameInput = document.getElementById('tripNameInput');
  if (tripNameInput) tripNameInput.value = appState.name;
  shouldFitBoundsOnce = true;

  if (typeof invalidateRouteCache === 'function') {
    invalidateRouteCache();
  }

  // Le rendu sert de validation : un voyage qui ne s'affiche pas n'est pas sauvegardé.
  try {
    renderApp();
  } catch (err) {
    appState = previous;
    try { renderApp(); } catch (e) { /* l'affichage était déjà hors service */ }
    return fail(pviImportError('render', err));
  }

  await saveToLocalStorage();
  if (input) input.value = '';

  const notes = [];
  if (missingMedia) notes.push(missingMedia + ' image(s) du paquet sont restées inaccessibles.');

  if (prepared.migrated) {
    const summary = summarizeMigrationReport(prepared.report);
    const detail = (prepared.report && prepared.report.details && prepared.report.details.length)
      ? '\nDétail : ' + prepared.report.details.map(d => d.kind + ' (' + d.id + ')').join(', ')
      : '';
    showAppFeedback('<i class="fa-solid fa-database mr-1 text-indigo-500"></i><strong>Migration v'
      + prepared.from + ' → v2.6</strong> — ' + escAttachHtml(summary)
      + '. Les rattachements orphelins sont réparables dans l\'analyse de cohérence.');
    alert('Voyage importé et converti du schéma v' + prepared.from + ' vers le schéma actuel :\n'
      + summary + '.' + detail
      + (notes.length ? '\n\n' + notes.join(' ') : '')
      + '\n\nLe fichier .pvi d\'origine est resté inchangé sur votre disque.');
    return;
  }

  alert('Voyage importé (schéma v' + prepared.from + ').'
    + (notes.length ? '\n\n' + notes.join(' ') : ''));
}
