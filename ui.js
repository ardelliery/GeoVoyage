/* ==========================================================================
   GeoVoyage - Gestion de l'Interface Utilisateur (ui.js)
   Version complète avec prise en charge des transits de nuit (isNightTransit & fromPoint/toPoint)
   ========================================================================== */

/**
 * Purge le cache des itinéraires OSRM et relance le calcul manuellement sur action de l'utilisateur
 */
async function recalculateOsrmRoutes() {
  const btn = document.getElementById('recalculateOsrmBtn');
  const icon = document.getElementById('recalculateOsrmIcon');
  const text = document.getElementById('recalculateOsrmText');
  
  if (btn) btn.disabled = true;
  if (icon) icon.className = 'fa-solid fa-hourglass-half fa-spin text-base text-amber-500';
  if (text) text.innerText = 'Calcul...';
  
  invalidateRouteCache();
  
  try {
    await enrichTripWithOsrmRoutes();
    appState.isCacheStale = false;
    renderApp();
  } catch (err) {
    console.error("Erreur lors du recalcul OSRM :", err);
  } finally {
    if (icon) icon.className = 'fa-solid fa-stopwatch text-base text-indigo-500 dark:text-indigo-400';
    if (text) text.innerText = 'Calculer OSRM';
    if (typeof updateRecalculateButtonState === 'function') {
      updateRecalculateButtonState();
    }
  }
}

function formatDuration(minutes) {
  if (!minutes || minutes <= 0) return '';
  const totalMin = Math.round(minutes);
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;

  if (hrs === 0) {
    return `${mins} min`;
  } else if (mins === 0) {
    return `${hrs}h`;
  } else {
    const minsStr = mins < 10 ? `0${mins}` : `${mins}`;
    return `${hrs}h ${minsStr} min`;
  }
}

function isRoadTransitMode(mode, isNightTransit) {
  if (isNightTransit) return false;
  const normalized = (mode || 'Voiture').toLowerCase();
  if (normalized.includes('avion') || 
      normalized.includes('train') || 
      normalized.includes('bateau') || 
      normalized.includes('ferry') ||
      normalized.includes('vol')) {
    return false;
  }
  return true;
}

function updateThemeUI() {
  const isDark = document.documentElement.classList.contains('dark');
  const icon = document.getElementById('themeToggleIcon');
  if (icon) {
    icon.className = isDark ? 'fa-solid fa-moon text-indigo-400' : 'fa-solid fa-sun text-amber-500';
  }
}

function toggleTheme() {
  const isDark = document.documentElement.classList.toggle('dark');
  localStorage.setItem('pvi-theme', isDark ? 'dark' : 'light');
  // Un seul jeu de tuiles pour la carte : rien à recalculer côté Leaflet
  // (l'ancien appel à updateMapTileLayer visait une fonction jamais définie).
  updateThemeUI();
}

// === Fonctions d'initialisation UI (doivent être définies avant window.onload) ===
function switchLeftTab(tab) {
  appState.activeTab = tab;
  ['Structure', 'Planning', 'AllSpots'].forEach(t => {
    const content = document.getElementById(`tabContent${t}`);
    const btn = document.getElementById(`tabBtn${t}`);
    if (content) content.classList.add('hidden');
    if (btn) btn.className = 'flex-1 py-2.5 text-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200';
  });

  if (tab === 'structure') {
    document.getElementById('tabContentStructure')?.classList.remove('hidden');
    const btn = document.getElementById('tabBtnStructure');
    if (btn) btn.className = 'flex-1 py-2.5 text-center text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-500 font-semibold';
    renderStructureUI();
  } else if (tab === 'planning') {
    document.getElementById('tabContentPlanning')?.classList.remove('hidden');
    const btn = document.getElementById('tabBtnPlanning');
    if (btn) btn.className = 'flex-1 py-2.5 text-center text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-500 font-semibold';
    renderPlanningUI();
  } else {
    document.getElementById('tabContentAllSpots')?.classList.remove('hidden');
    const btn = document.getElementById('tabBtnAllSpots');
    if (btn) btn.className = 'flex-1 py-2.5 text-center text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-500 font-semibold flex items-center justify-center space-x-1.5';
    renderAllSpotsUI();
  }

  setTimeout(() => { if (map) { map.invalidateSize(); renderMapMarkers(); } }, 150);
  renderTimelineHeader();
}

function openCoherenceModal() { openModal('coherenceModal'); }

window.onload = async function() {
  updateThemeUI();
  await loadFromLocalStorage();
  
  const tripNameInput = document.getElementById('tripNameInput');
  if (tripNameInput) {
    tripNameInput.value = appState.name;
    tripNameInput.addEventListener('input', (e) => {
      appState.name = e.target.value || 'Mon Voyage';
      saveToLocalStorage();
    });
  }

  const pivotInput = document.getElementById('pivotDateInput');
  if (pivotInput) {
    pivotInput.value = appState.pivotDate;
    pivotInput.addEventListener('change', (e) => {
      appState.pivotDate = e.target.value;
      invalidateRouteCache();
      renderApp();
      saveToLocalStorage();
    });
  }

  const firstZoneAnchor = (appState.zones.length > 0 && typeof getZoneAnchorPoint === 'function')
    ? getZoneAnchorPoint(appState.zones[0].id)
    : (appState.hotels[0] || null);
  const initialLat = firstZoneAnchor ? firstZoneAnchor.lat : 48.591;
  const initialLng = firstZoneAnchor ? firstZoneAnchor.lng : 2.217;

  map = L.map('map').setView([initialLat, initialLng], 7);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap'
  }).addTo(map);

  map.on('click', onMapClick);

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#spotParentSearch') && !e.target.closest('#spotParentDropdown')) {
      document.getElementById('spotParentDropdown')?.classList.add('hidden');
    }
  });

  const openPrintRoadbookBtn = document.getElementById('openPrintRoadbookBtn');
  const closeRoadbookBtn = document.getElementById('closeRoadbookBtn');
  const triggerPrintBtn = document.getElementById('triggerPrintBtn');

  if (openPrintRoadbookBtn) {
    openPrintRoadbookBtn.addEventListener('click', async () => {
      await generateRoadbookContent();
      document.getElementById('roadbookModal').classList.remove('hidden');
    });
  }

  if (closeRoadbookBtn) {
    closeRoadbookBtn.addEventListener('click', () => {
      document.getElementById('roadbookModal').classList.add('hidden');
    });
  }

  if (triggerPrintBtn) {
    triggerPrintBtn.addEventListener('click', () => {
      window.print();
    });
  }

  const recalculateBtn = document.getElementById('recalculateOsrmBtn');
  if (recalculateBtn) {
    recalculateBtn.addEventListener('click', recalculateOsrmRoutes);
  }

  switchViewMode(appState.viewMode || 'designer');
  switchLeftTab(appState.activeTab || 'structure');
  if (appState.mapFocusMode) {
    appState.mapFocusMode = false;
    toggleMapFocus();
  }
  renderApp();

  // Migration éventuellement exécutée à l'ouverture de la base (ancien voyage
  // conservé localement) : la conversion des rattachements doit être annoncée.
  const startupReport = (typeof consumeMigrationReport === 'function') ? consumeMigrationReport() : null;
  if (startupReport) {
    showAppFeedback('<i class="fa-solid fa-database mr-1 text-indigo-500"></i>'
      + '<strong>Voyage mis à jour vers le schéma v' + STATE_SCHEMA_VERSION + '</strong> — '
      + escAttachHtml(summarizeMigrationReport(startupReport))
      + '. Une copie de l\'état d\'origine est conservée par le navigateur.');
  }

  enrichTripWithOsrmRoutes().then(() => {
    appState.isCacheStale = false;
    if (typeof updateRecalculateButtonState === 'function') {
      updateRecalculateButtonState();
    }
    renderApp();
  });

  setTimeout(() => {
    if (map) {
      map.invalidateSize();
      shouldFitBoundsOnce = true;
      renderMapMarkers();
    }
  }, 300);

  // ==========================================
  // AUTO-SAVE PÉRIODIQUE (toutes les 5 secondes)
  // ==========================================
  let autoSaveInterval = setInterval(() => {
    if (typeof saveToLocalStorage === 'function') {
      saveToLocalStorage();
    }
  }, 5000);

  // ==========================================
  // SAUVEGARDE AVANT FERMETURE DU NAVIGATEUR
  // ==========================================
  window.addEventListener('beforeunload', () => {
    if (typeof saveToLocalStorage === 'function') {
      saveToLocalStorage();
    }
    if (typeof clearInterval === 'function' && autoSaveInterval) {
      clearInterval(autoSaveInterval);
    }
  });
};

function switchViewMode(mode) {
  appState.viewMode = mode;
  const designerView = document.getElementById('designerView');
  const travelerView = document.getElementById('travelerView');
  const modeBtnDesigner = document.getElementById('modeBtnDesigner');
  const modeBtnTraveler = document.getElementById('modeBtnTraveler');
  const designerElements = document.querySelectorAll('.designer-only');

  if (mode === 'traveler') {
    designerView.classList.add('hidden');
    travelerView.classList.remove('hidden');
    modeBtnDesigner.className = 'px-3 py-1.5 rounded-lg transition text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white';
    modeBtnTraveler.className = 'px-3 py-1.5 rounded-lg transition bg-indigo-600 text-white';
    designerElements.forEach(el => el.classList.add('hidden'));
    renderTravelerUI();
  } else {
    travelerView.classList.add('hidden');
    designerView.classList.remove('hidden');
    modeBtnDesigner.className = 'px-3 py-1.5 rounded-lg transition bg-indigo-600 text-white';
    modeBtnTraveler.className = 'px-3 py-1.5 rounded-lg transition text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white';
    designerElements.forEach(el => el.classList.remove('hidden'));
    setTimeout(() => { if (map) map.invalidateSize(); }, 200);
  }
  renderTimelineHeader();
  saveToLocalStorage();
}

function toggleMapFocus() {
  appState.mapFocusMode = !appState.mapFocusMode;
  const designerView = document.getElementById('designerView');
  const leftCol = designerView.querySelector('section:first-child');
  const rightCol = designerView.querySelector('section:last-child');
  const icon = document.getElementById('mapFocusIcon');

  if (appState.mapFocusMode) {
    leftCol.classList.add('hidden');
    rightCol.className = 'col-span-12 flex flex-col h-[85vh] relative';
    icon.className = 'fa-solid fa-compress text-indigo-500 dark:text-indigo-400';
  } else {
    leftCol.classList.remove('hidden');
    rightCol.className = 'lg:col-span-7 flex flex-col h-[500px] lg:h-auto min-h-[400px] relative';
    icon.className = 'fa-solid fa-expand text-indigo-500 dark:text-indigo-400';
  }
  setTimeout(() => { if (map) map.invalidateSize(); }, 200);
}

function centerMapOnCoords(lat, lng) {
  if (map) {
    map.setView([lat, lng], 15);
    setTimeout(() => map.invalidateSize(), 150);
  }
}

function jumpToDay(dayNum) {
  appState.currentSelectedDay = parseInt(dayNum);
  if (appState.viewMode === 'designer') {
    switchLeftTab('planning');
  } else {
    renderTravelerUI();
    renderTimelineHeader();
  }
}

function renderTimelineHeader() {
  const container = document.getElementById('timelineHeader');
  if (!container) return;
  container.innerHTML = '';
  const totalDays = getTotalDays();
  const computed = getZoneComputedDates();
  const isTraveler = (appState.viewMode === 'traveler');

  for (let d = 0; d < totalDays; d++) {
    const zone = appState.zones.find(z => {
      const comp = computed[z.id];
      return comp && d >= comp.checkinDay && d <= comp.checkoutDay;
    });
    const color = zone ? zone.color : '#6366f1';
    const isSelected = (appState.currentSelectedDay === d);

    const btn = document.createElement('button');
    btn.className = `px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition flex items-center space-x-1.5 ${isSelected ? 'ring-2 ring-indigo-500 shadow-lg scale-105' : 'opacity-80 hover:opacity-100'}`;
    btn.style.backgroundColor = color;
    btn.style.color = (typeof readableTextColor === 'function') ? readableTextColor(color) : '#ffffff';

    if (isTraveler) {
      const shortDate = deltaToShortDateStr(d);
      btn.innerHTML = `<span>${shortDate}</span><span class="text-[10px] opacity-85 font-normal">(J+${d})</span>`;
    } else {
      btn.innerHTML = `<span>J+${d}</span><span class="text-[10px] opacity-80 font-normal">(${deltaToDateStr(d)})</span>`;
    }

    btn.dataset.day = String(d);
    btn.onclick = () => {
      appState.currentSelectedDay = d;
      if (isTraveler) {
        renderTravelerUI();
        renderTimelineHeader();
      } else {
        switchLeftTab('planning');
      }
    };
    container.appendChild(btn);
  }

  // La frise étant désormais collante, on garde le jour actif dans le champ
  // visible (recentrage seulement si la pastille est hors champ, pour ne jamais
  // contrarier un scroll horizontal manuel).
  const selectedBtn = container.querySelector(`[data-day="${dayIndex(appState.currentSelectedDay)}"]`);
  if (selectedBtn) {
    const visibleLeft = container.scrollLeft;
    const visibleRight = visibleLeft + container.clientWidth;
    const isOffscreen = selectedBtn.offsetLeft < visibleLeft ||
      (selectedBtn.offsetLeft + selectedBtn.offsetWidth) > visibleRight;
    if (isOffscreen) {
      const target = selectedBtn.offsetLeft - (container.clientWidth - selectedBtn.offsetWidth) / 2;
      const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
      container.scrollLeft = Math.max(0, Math.min(target, maxScroll));
    }
  }
}

function renderApp() {
  const maxDays = getTotalDays();
  if (appState.currentSelectedDay >= maxDays) appState.currentSelectedDay = Math.max(0, maxDays - 1);

  const badge = document.getElementById('totalDaysBadge');
  if (badge) badge.innerText = `${maxDays} jours`;
  renderTimelineHeader();

  if (appState.viewMode === 'traveler') {
    renderTravelerUI();
  } else {
    renderStructureUI();
    renderPlanningUI();
    renderAllSpotsUI();
    renderMapMarkers();
  }
  // EF-Q-02 / EF-Q-08 (constat A16) : le contrôle de cohérence et son compteur sont les
  // mêmes dans les deux modes, sinon le badge affiche un chiffre périmé en consultation.
  checkCoherence();
  saveToLocalStorage();
}

function moveZoneOrder(index, direction) {
  const targetIndex = index + direction;
  if (targetIndex < 0 || targetIndex >= appState.zones.length) return;
  // Le rattachement de trajet est transportable : on image les positions de jambe
  // avant la permutation, puis on les retrouve après.
  const before = legPositionsSnapshot();
  const temp = appState.zones[index];
  appState.zones[index] = appState.zones[targetIndex];
  appState.zones[targetIndex] = temp;
  reportLegRemap(remapAttachmentsByLegPosition(before));
  invalidateRouteCache();
  renderApp();
  saveToLocalStorage();
}

function renderTransitEndpointsSummary(transit) {
  if (!transit || (!transit.fromPoint && !transit.toPoint)) return '';
  const parts = [];
  if (transit.fromPoint && transit.fromPoint.name) {
    parts.push(`<span><i class="fa-solid fa-location-dot text-emerald-500 mr-1"></i><strong>De :</strong> ${esc(transit.fromPoint.name)}</span>`);
  }
  if (transit.toPoint && transit.toPoint.name) {
    parts.push(`<span><i class="fa-solid fa-flag-checkered text-indigo-500 mr-1"></i><strong>À :</strong> ${esc(transit.toPoint.name)}</span>`);
  }
  if (parts.length === 0) return '';
  return `<div class="text-[11px] text-slate-600 dark:text-slate-300 flex flex-wrap gap-x-3 gap-y-1 bg-white/60 dark:bg-slate-900/60 px-2 py-1 rounded border border-slate-200/70 dark:border-slate-800">${parts.join('')}</div>`;
}

function renderTravelerUI() {
  const curDay = dayIndex(appState.currentSelectedDay);
  const formattedDate = deltaToFormattedDateStr(curDay);
  const shortDate = deltaToShortDateStr(curDay);

  const dayLabel = document.getElementById('travelerDayLabel');
  const dayDate = document.getElementById('travelerDayDate');
  if (dayLabel) dayLabel.innerText = formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);
  if (dayDate) dayDate.innerText = `${shortDate} (J+${curDay})`;

  // === HEURES LEVER/COUCHER SOLEIL ===
  const dayRoute = calculateDayRoute(curDay);
  const computed = getZoneComputedDates();
  const currentZone = appState.zones.find(z => {
    const comp = computed[z.id];
    return comp && curDay >= comp.checkinDay && curDay <= comp.checkoutDay;
  });
  const activeHotel = dayRoute.activeHotel;
  const dateStr = deltaToDateStr(curDay);
  const sunRise = (dayRoute.originPoint && dateStr) ? getSunTimes(dayRoute.originPoint.lat, dayRoute.originPoint.lng, dateStr) : null;
  const sunSet = (dayRoute.destPoint && dateStr) ? getSunTimes(dayRoute.destPoint.lat, dayRoute.destPoint.lng, dateStr) : null;
  const sunEl = document.getElementById('travelerSunInfo');
  if (sunEl) {
    if (sunRise && !sunRise.error) {
      sunEl.innerHTML = `🌅 ${sunRise.sunriseLocal} / 🌇 ${sunSet?.sunsetLocal ?? '--:--'} <span class="text-[9px] text-slate-400">(${sunRise.timezoneDiff}h)</span>`;
    } else {
      sunEl.innerHTML = '';
    }
  }

  const transits = getTransits().filter(t => t.day === curDay);
  const activeTransit = transits.length > 0 ? transits[0] : null;

  const banner = document.getElementById('travelerContextBanner');
  if (banner) {
    if (activeTransit && activeTransit.isNightTransit) {
      const modeIcon = getTransitModeIcon(activeTransit.mode);
      const tCalc = calculateTransitDistances(activeTransit);
      banner.className = 'p-4 rounded-2xl border text-sm bg-amber-500/10 dark:bg-amber-950/40 border-amber-400 dark:border-amber-800/80 text-amber-900 dark:text-amber-200 shadow-md space-y-2';
      banner.innerHTML = `
        <div class="flex items-center justify-between flex-wrap gap-2">
          <span class="font-bold flex items-center gap-1.5">
            <span class="text-base">${modeIcon}</span> 🛌 Transport de nuit (${esc(activeTransit.nightCount || 1)} nuit(s) à bord)
          </span>
          <span class="text-xs font-mono font-bold text-amber-600 dark:text-amber-400">${esc(activeTransit.name)}</span>
        </div>
        ${(tCalc.originPoint || tCalc.destPoint) ? `
          <div class="text-xs flex flex-wrap gap-x-4 gap-y-1 text-amber-800 dark:text-amber-200">
            ${tCalc.originPoint ? `<span><strong>De :</strong> ${esc(tCalc.originPoint.name)}</span>` : ''}
            ${tCalc.destPoint ? `<span><strong>À :</strong> ${esc(tCalc.destPoint.name)}</span>` : ''}
          </div>` : ''}
        ${activeTransit.desc ? `
          <div class="pt-2 border-t border-amber-300 dark:border-amber-900/60 text-xs text-amber-800 dark:text-amber-200">
            <i class="fa-solid fa-clipboard-list mr-1.5"></i><strong>Réservation & Infos :</strong>
            <p class="mt-1 whitespace-pre-line font-mono bg-white/50 dark:bg-slate-900/50 p-2.5 rounded-xl border border-amber-200 dark:border-amber-900/40 text-slate-800 dark:text-slate-200">${esc(activeTransit.desc)}</p>
          </div>` : ''}
      `;
    } else if (currentZone) {
      const zoneAnchor = (!activeHotel && typeof getZoneAnchorPoint === 'function') ? getZoneAnchorPoint(currentZone.id) : null;
      banner.className = 'p-4 rounded-2xl border text-sm bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-800/80 text-indigo-900 dark:text-indigo-200 shadow-md space-y-2';
      banner.innerHTML = `
        <div class="flex items-center justify-between">
          <span class="font-bold"><i class="fa-solid fa-map-pin text-indigo-600 dark:text-indigo-400 mr-2"></i>Secteur : ${esc(currentZone.name)}</span>
        </div>
        ${activeHotel ? `
          <div class="pt-2 border-t border-indigo-200 dark:border-indigo-900/60 flex items-center justify-between text-xs">
            <div>
              <i class="fa-solid fa-hotel text-blue-500 dark:text-blue-400 mr-1.5"></i><strong>Hôtel :</strong> ${esc(activeHotel.name)}
              ${activeHotel.desc ? `<div class="text-slate-600 dark:text-slate-300 mt-0.5 text-[11px] italic">${esc(activeHotel.desc)}</div>` : ''}
            </div>
            <div class="flex space-x-2 shrink-0">
              <button${centerClickAttr(activeHotel.lat, activeHotel.lng)} class="bg-indigo-600 text-white px-2.5 py-1 rounded-lg text-xs font-semibold">Centrer</button>
              <a href="${getGoogleMapsUrl(activeHotel.lat, activeHotel.lng)}" target="_blank" rel="noopener noreferrer" class="bg-blue-600 text-white px-2.5 py-1 rounded-lg text-xs font-semibold">Maps</a>
              <a href="${getGeoUrl(activeHotel.lat, activeHotel.lng)}" target="_blank" class="bg-sky-600 text-white px-2.5 py-1 rounded-lg text-xs font-semibold">GPS</a>
            </div>
          </div>` : (zoneAnchor ? `
          <div class="pt-2 border-t border-indigo-200 dark:border-indigo-900/60 flex items-center justify-between text-xs">
            <div>
              <i class="fa-solid fa-location-dot text-indigo-500 mr-1.5"></i><strong>Point de repère secteur :</strong> ${esc(zoneAnchor.name)}
            </div>
            <div class="flex space-x-2 shrink-0">
              <button${centerClickAttr(zoneAnchor.lat, zoneAnchor.lng)} class="bg-indigo-600 text-white px-2.5 py-1 rounded-lg text-xs font-semibold">Centrer</button>
              <a href="${getGoogleMapsUrl(zoneAnchor.lat, zoneAnchor.lng)}" target="_blank" rel="noopener noreferrer" class="bg-blue-600 text-white px-2.5 py-1 rounded-lg text-xs font-semibold">Maps</a>
              <a href="${getGeoUrl(zoneAnchor.lat, zoneAnchor.lng)}" target="_blank" class="bg-sky-600 text-white px-2.5 py-1 rounded-lg text-xs font-semibold">GPS</a>
            </div>
          </div>` : '')}
      `;
    } else {
      banner.className = 'p-4 rounded-2xl border text-sm bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 shadow-md';
      banner.innerHTML = `<i class="fa-solid fa-circle-info mr-2"></i>Aucun secteur spécifique aujourd'hui.`;
    }
  }

  const routeContainer = document.getElementById('travelerRouteList');
  if (!routeContainer) return;
  routeContainer.innerHTML = '';

  // v2.6 : une seule tournée pour la journée — les étapes du trajet du jour, puis
  // les points rattachés à la journée, dans l'ordre de passage réel.
  const tour = dayRoute.tour || [];

  if (tour.length === 0 && !activeHotel && !activeTransit) {
    routeContainer.innerHTML = '<p class="text-sm text-slate-500 italic py-4 text-center">Aucune étape enregistrée pour cette journée.</p>';
  } else {
    if (activeTransit) {
      const tCalc = calculateTransitDistances(activeTransit);
      const transitEl = document.createElement('div');
      transitEl.className = 'bg-amber-500/10 dark:bg-amber-950/30 border border-amber-400/60 dark:border-amber-800/50 rounded-2xl p-4 space-y-2 shadow-sm';
      transitEl.innerHTML = `
        <div class="flex items-center justify-between">
          <span class="text-amber-900 dark:text-amber-200 font-bold text-sm truncate">
            ${getTransitModeIcon(activeTransit.mode)} ${esc(activeTransit.name)}
          </span>
          ${activeTransit.isNightTransit ? '<span class="text-xs bg-amber-500 text-slate-950 px-2 py-0.5 rounded-full font-bold">🛌 Nuit à bord</span>' : ''}
        </div>
        ${(tCalc.originPoint || tCalc.destPoint) ? `
          <div class="text-xs text-amber-900 dark:text-amber-200 flex flex-wrap gap-x-4 gap-y-1">
            ${tCalc.originPoint ? `<span><strong>De :</strong> ${esc(tCalc.originPoint.name)}</span>` : ''}
            ${tCalc.destPoint ? `<span><strong>À :</strong> ${esc(tCalc.destPoint.name)}</span>` : ''}
          </div>` : ''}
        ${activeTransit.desc ? `<p class="text-xs text-amber-800 dark:text-amber-100 whitespace-pre-line font-mono bg-white/40 dark:bg-slate-900/40 p-2 rounded-xl border border-amber-200/50 dark:border-amber-800/30">${esc(activeTransit.desc)}</p>` : ''}
        ${tCalc.destPoint ? `
          <div class="flex space-x-2 pt-2 border-t border-amber-200/60 dark:border-amber-800/40">
            <button${centerClickAttr(tCalc.destPoint.lat, tCalc.destPoint.lng)} class="py-1.5 px-3 bg-indigo-600 text-white rounded-xl text-xs font-semibold flex items-center justify-center shadow"><i class="fa-solid fa-crosshairs mr-1"></i> Arrivée</button>
            <a href="${getGoogleMapsUrl(tCalc.destPoint.lat, tCalc.destPoint.lng)}" target="_blank" rel="noopener noreferrer" class="flex-1 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-semibold flex items-center justify-center shadow"><i class="fa-solid fa-location-arrow mr-1.5"></i> Maps Arrivée</a>
            <a href="${getGeoUrl(tCalc.destPoint.lat, tCalc.destPoint.lng)}" target="_blank" class="flex-1 py-1.5 bg-sky-600 text-white rounded-xl text-xs font-semibold flex items-center justify-center shadow"><i class="fa-solid fa-compass mr-1.5"></i> GPS Arrivée</a>
          </div>` : ''}
      `;
      routeContainer.appendChild(transitEl);
    }

    if (activeHotel) {
      const hotelEl = document.createElement('div');
      hotelEl.className = 'bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 rounded-2xl p-4 space-y-2 shadow-sm';
      hotelEl.innerHTML = `
        <div class="flex items-center justify-between">
          <span class="text-blue-900 dark:text-blue-200 font-bold text-sm truncate cursor-pointer hover:underline"${centerClickAttr(activeHotel.lat, activeHotel.lng)}><i class="fa-solid fa-hotel text-blue-500 dark:text-blue-400 mr-2"></i>Hébergement : ${esc(activeHotel.name)}</span>
        </div>
        ${activeHotel.desc ? `<p class="text-xs text-blue-800 dark:text-blue-100">${esc(activeHotel.desc)}</p>` : ''}
        <div class="flex space-x-2 pt-2 border-t border-blue-200 dark:border-blue-900/40">
          <button${centerClickAttr(activeHotel.lat, activeHotel.lng)} class="py-2 px-3 bg-indigo-600 text-white rounded-xl text-xs font-semibold flex items-center justify-center shadow"><i class="fa-solid fa-crosshairs mr-1"></i> Centrer</button>
          <a href="${getGoogleMapsUrl(activeHotel.lat, activeHotel.lng)}" target="_blank" rel="noopener noreferrer" class="flex-1 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold flex items-center justify-center shadow"><i class="fa-solid fa-location-arrow mr-1.5"></i> Maps</a>
          <a href="${getGeoUrl(activeHotel.lat, activeHotel.lng)}" target="_blank" class="flex-1 py-2 bg-sky-600 text-white rounded-xl text-xs font-semibold flex items-center justify-center shadow"><i class="fa-solid fa-compass mr-1.5"></i> GPS</a>
        </div>
      `;
      routeContainer.appendChild(hotelEl);
    }

    const isRoadDay = activeTransit ? isRoadTransitMode(activeTransit.mode, activeTransit.isNightTransit) : true;

    tour.forEach((row, idx) => {
      if (row.itemType !== 'spot') return;
      const spot = row.item;
      // idx = rang dans la tournée fusionnée : c'est aussi l'index du segment
      // menant à cette étape (segmentsDistances[0] part de l'origine du jour).
      const segDist = dayRoute.segmentsDistances[idx] !== undefined ? dayRoute.segmentsDistances[idx] : 0;
      const parentSpot = spot.parentId ? appState.spots.find(p => p.id === spot.parentId) : null;

      let segmentDisplay = `+${segDist.toFixed(1)} km`;
      if (isRoadDay) {
        const segData = getSegmentOsrmData(`day_${curDay}`, idx, segDist, dayRoute.totalDist);
        const durFormatted = formatDuration(segData.durationMin);
        segmentDisplay = segData.isOsrm 
          ? `🚗 +${segData.distanceKm.toFixed(1)} km${durFormatted ? ` (~${durFormatted})` : ''}`
          : `+${segDist.toFixed(1)} km`;
      }

      const spotImg = safeDataImg(spot.imageBase64);
      const el = document.createElement('div');
      el.className = 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5 shadow-sm';
      el.innerHTML = `
        <div class="flex items-center justify-between">
          <div class="flex items-center space-x-2.5 truncate">
            <span class="w-7 h-7 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">${idx + 1}</span>
            <div class="truncate">
              <span class="text-slate-900 dark:text-white font-bold text-sm truncate block cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400"${centerClickAttr(spot.lat, spot.lng)}>${esc(spot.name)}</span>
              ${parentSpot ? `<span class="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium block">↳ Sous-spot de : ${esc(parentSpot.name)}</span>` : ''}
            </div>
          </div>
          <span class="text-xs text-emerald-600 dark:text-emerald-400 font-mono shrink-0">${segmentDisplay}</span>
        </div>
        ${spot.desc ? `<p class="text-xs text-slate-600 dark:text-slate-300">${esc(spot.desc)}</p>` : ''}
        ${spotImg ? `<div><img src="${esc(spotImg)}" class="w-full h-40 object-cover rounded-xl border border-slate-200 dark:border-slate-700"></div>` : ''}
        <div class="flex space-x-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button${centerClickAttr(spot.lat, spot.lng)} class="py-2.5 px-3 bg-indigo-600 text-white rounded-xl text-xs font-semibold flex items-center justify-center shadow"><i class="fa-solid fa-crosshairs mr-1"></i> Centrer</button>
          <a href="${getGoogleMapsUrl(spot.lat, spot.lng)}" target="_blank" rel="noopener noreferrer" class="flex-1 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-semibold flex items-center justify-center shadow"><i class="fa-solid fa-location-arrow mr-1.5"></i> Maps</a>
          <a href="${getGeoUrl(spot.lat, spot.lng)}" target="_blank" class="flex-1 py-2.5 bg-sky-600 text-white rounded-xl text-xs font-semibold flex items-center justify-center shadow"><i class="fa-solid fa-compass mr-1.5"></i> GPS</a>
        </div>
      `;
      routeContainer.appendChild(el);
    });

    tour.filter(r => r.itemType === 'bonplan').forEach((row) => {
      const bp = row.item;
      const el = document.createElement('div');
      el.className = 'bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/50 rounded-2xl p-4 space-y-2 shadow-sm';
      el.innerHTML = `
        <div class="flex items-center justify-between">
          <span class="text-amber-900 dark:text-amber-200 font-bold text-sm truncate cursor-pointer hover:underline"${centerClickAttr(bp.lat, bp.lng)}><i class="fa-solid fa-lightbulb text-amber-500 dark:text-amber-400 mr-2"></i>${esc(bp.title)} (${esc(bp.category)})</span>
        </div>
        ${bp.desc ? `<p class="text-xs text-amber-800 dark:text-amber-100">${esc(bp.desc)}</p>` : ''}
        <div class="flex space-x-2 pt-2 border-t border-amber-200 dark:border-amber-900/40">
          <button${centerClickAttr(bp.lat, bp.lng)} class="py-2 px-3 bg-indigo-600 text-white rounded-xl text-xs font-semibold flex items-center justify-center shadow"><i class="fa-solid fa-crosshairs mr-1"></i> Centrer</button>
          <a href="${getGoogleMapsUrl(bp.lat, bp.lng)}" target="_blank" rel="noopener noreferrer" class="flex-1 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold flex items-center justify-center shadow"><i class="fa-solid fa-location-arrow mr-1.5"></i> Maps</a>
          <a href="${getGeoUrl(bp.lat, bp.lng)}" target="_blank" class="flex-1 py-2 bg-sky-600 text-white rounded-xl text-xs font-semibold flex items-center justify-center shadow"><i class="fa-solid fa-compass mr-1.5"></i> GPS</a>
        </div>
      `;
      routeContainer.appendChild(el);
    });
  }

  const dayRouteCalc = calculateDayRoute(curDay);
  const transitsForDay = getTransits().filter(t => t.day === curDay);
  const activeTForDay = transitsForDay.length > 0 ? transitsForDay[0] : null;
  const isRoadDayForDist = activeTForDay ? isRoadTransitMode(activeTForDay.mode, activeTForDay.isNightTransit) : true;
  const dayRouteInfo = isRoadDayForDist ? getEffectiveDistanceAndDuration(`day_${curDay}`, dayRouteCalc.totalDist) : { isOsrm: false, distanceKm: dayRouteCalc.totalDist, durationMin: null };

  const distEl = document.getElementById('travelerDayDistance');
  if (distEl) {
    const durStr = dayRouteInfo.durationMin ? ` (~${formatDuration(dayRouteInfo.durationMin)})` : '';
    distEl.innerText = dayRouteInfo.isOsrm 
      ? `🚗 ${dayRouteInfo.distanceKm.toFixed(1)} km${durStr}`
      : `${dayRouteInfo.distanceKm.toFixed(1)} km`;
  }
}

function changeTravelerDay(delta) {
  const nextDay = appState.currentSelectedDay + delta;
  if (nextDay >= 0 && nextDay < getTotalDays()) {
    appState.currentSelectedDay = nextDay;
    renderApp();
    saveToLocalStorage();
  }
}

/**
 * Ligne d'une borne du voyage (départ ou arrivée) pour le panneau Structure.
 *
 * Le nom provient de l'état, donc d'un .pvi importé : il passe obligatoirement
 * par `esc()` (constat A1). Les coordonnées viennent de `coordPair()`, qui rend
 * une chaîne vide quand elles sont inutilisables — la ligne reste lisible.
 * Les trois autres arguments sont des littéraux du gabarit, jamais des données.
 */
function renderEndpointRow(label, icon, iconClass, point, type) {
  const current = point || {};
  const hasName = !!(current.name && String(current.name).trim());
  // Une borne importée sans coordonnées porte souvent '' : finiteCoords lirait 0, 0
  // et la ligne afficherait un point fantôme au milieu de l'océan.
  const isBlank = (v) => v === '' || v === null || v === undefined;
  const coords = (isBlank(current.lat) || isBlank(current.lng)) ? '' : coordPair(current.lat, current.lng);
  const detail = hasName
    ? `<span class="font-semibold text-slate-800 dark:text-slate-200">${esc(current.name)}</span>` +
      (coords ? `<span class="ml-1.5 font-mono text-[10px] text-slate-400 dark:text-slate-500">${esc(coords)}</span>` : `<span class="ml-1.5 text-[10px] text-amber-500">coordonnées à compléter</span>`)
    : '<span class="italic text-slate-400 dark:text-slate-500">non défini</span>';

  return `
    <div class="flex items-center justify-between gap-2">
      <span class="flex items-center min-w-0 text-xs">
        <i class="fa-solid ${icon} ${iconClass} mr-2"></i>
        <span class="mr-1.5 text-slate-500 dark:text-slate-400">${label} :</span>
        <span class="truncate">${detail}</span>
      </span>
      <button type="button" onclick="openEndpointModal('${type}')" class="shrink-0 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-semibold transition">
        <i class="fa-solid fa-pen mr-1"></i>${hasName ? 'Modifier' : 'Définir'}
      </button>
    </div>`;
}

function renderStructureUI() {
  const container = document.getElementById('tabContentStructure');
  if (!container) return;
  container.innerHTML = '';

  const totalDays = getTotalDays();
  const computedDates = getZoneComputedDates();
  const transits = getTransits();
  const totalDist = calculateTotalTripDistance();
  const j0Date = appState.pivotDate
    ? new Date(appState.pivotDate).toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
    : 'Date non définie';

  // === BILAN GLOBAL ===
  const bilanEl = document.createElement('div');
  bilanEl.className = 'bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm';
  bilanEl.innerHTML = `
    <div class="flex items-center justify-between">
      <h3 class="font-bold text-sm text-slate-800 dark:text-slate-200 flex items-center">
        <i class="fa-solid fa-chart-pie mr-2 text-indigo-500"></i>Bilan global
      </h3>
    </div>
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2 text-xs">
      <div class="bg-indigo-50 dark:bg-indigo-950/50 rounded-lg p-2 text-center">
        <div class="font-bold text-indigo-600 dark:text-indigo-400 text-base">${totalDays}</div>
        <div class="text-slate-500 dark:text-slate-400">jours</div>
      </div>
      <div class="bg-emerald-50 dark:bg-emerald-950/50 rounded-lg p-2 text-center">
        <div class="font-bold text-emerald-600 dark:text-emerald-400 text-base">${totalDist.toFixed(0)}</div>
        <div class="text-slate-500 dark:text-slate-400">km total</div>
      </div>
      <div class="bg-blue-50 dark:bg-blue-950/50 rounded-lg p-2 text-center">
        <div class="font-bold text-blue-600 dark:text-blue-400 text-base">${appState.zones.length}</div>
        <div class="text-slate-500 dark:text-slate-400">zones</div>
      </div>
      <div class="bg-purple-50 dark:bg-purple-950/50 rounded-lg p-2 text-center">
        <div class="font-bold text-purple-600 dark:text-purple-400 text-base">${appState.hotels.length}</div>
        <div class="text-slate-500 dark:text-slate-400">hôtels</div>
      </div>
    </div>
    <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-2 text-center">${j0Date}</div>
  `;
  container.appendChild(bilanEl);

  // === BORNES DU VOYAGE (point de départ / point d'arrivée) ===
  const endpointsEl = document.createElement('div');
  endpointsEl.className = 'bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm space-y-2';
  endpointsEl.innerHTML = `
    <div class="flex items-center justify-between">
      <h3 class="font-bold text-sm text-slate-800 dark:text-slate-200 flex items-center">
        <i class="fa-solid fa-flag mr-2 text-indigo-500"></i>Bornes du voyage
      </h3>
    </div>
    ${renderEndpointRow('Départ', 'fa-location-dot', 'text-emerald-500', appState.departurePoint, 'departure')}
    ${renderEndpointRow('Arrivée', 'fa-flag-checkered', 'text-indigo-500', appState.arrivalPoint, 'arrival')}
    <div class="text-[10px] text-slate-400 dark:text-slate-500">Le voyage commence et se termine à ces deux points ; le roadbook et la carte s'y alignent.</div>
  `;
  container.appendChild(endpointsEl);


  // === CHRONOLOGIE PAR ZONE ===
  const chronoEl = document.createElement('div');
  chronoEl.className = 'space-y-3';

  // Déterminer le dernier jour affecté aux zones
  let lastZoneDay = 0;
  for (const zone of appState.zones) {
    const comp = computedDates[zone.id];
    if (comp && comp.checkoutDay > lastZoneDay) {
      lastZoneDay = comp.checkoutDay;
    }
  }

  // === BLOC PAR ZONE ===
  appState.zones.forEach((zone, zoneIdx) => {
    const comp = computedDates[zone.id] || { checkinDay: 0, checkoutDay: 0, nights: 0 };
    const zoneColor = safeColor(zone.color, '#6366f1');

    const zoneBlock = document.createElement('div');
    zoneBlock.className = 'bg-white dark:bg-slate-950 rounded-xl shadow-sm overflow-hidden';

    const zoneHeader = document.createElement('div');
    zoneHeader.className = 'px-3 py-2.5 cursor-pointer hover:opacity-80 transition flex items-center justify-between';
    zoneHeader.onclick = () => { jumpToDay(comp.checkinDay); switchLeftTab('planning'); };
    zoneHeader.innerHTML = `
      <div class="flex items-center space-x-2">
        <span class="w-3.5 h-3.5 rounded-full shrink-0" style="background:${zoneColor}"></span>
        <span class="font-bold text-sm text-slate-800 dark:text-slate-200">${esc(zone.name)}</span>
        <span class="text-[11px] text-slate-500 dark:text-slate-400">J+${comp.checkinDay} → J+${comp.checkoutDay}</span>
      </div>
      <span class="text-[11px] text-slate-500 dark:text-slate-400">${comp.nights} nuit${comp.nights > 1 ? 's' : ''}</span>
    `;
    zoneBlock.appendChild(zoneHeader);

    const daysContent = document.createElement('div');
    daysContent.className = 'p-2.5 pt-0 space-y-2';

    for (let day = comp.checkinDay; day <= comp.checkoutDay; day++) {
      const dateStr = deltaToDateStr(day);
      const shortDate = deltaToShortDateStr(day);
      const dayRoute = calculateDayRoute(day);
      // v2.6 : le rattachement fait foi. Les points de la journée sont les lignes
      // de tournée dont le conteneur est la journée elle-même.
      const dayRows = getDayTour(day).filter(r => r.kind === ATTACH_KIND.DAY);
      const daySpots = dayRows.filter(r => r.itemType === 'spot').map(r => r.item);
      const dayBps = dayRows.filter(r => r.itemType === 'bonplan').map(r => r.item);
      const dayTransits = dayRoute.transits || [];
      const activeHotel = dayRoute.activeHotel;

      const isRoadDay = !dayTransits.some(t => !isRoadTransitMode(t.mode, t.isNightTransit));
      const dayRouteInfo = isRoadDay || dayTransits.length === 0
        ? getEffectiveDistanceAndDuration(`day_${day}`, dayRoute.totalDist)
        : { isOsrm: false, distanceKm: dayRoute.totalDist, durationMin: null };
      const dayDurStr = dayRouteInfo.durationMin ? ` ~${formatDuration(dayRouteInfo.durationMin)}` : '';
      const dayDistDisplay = dayRouteInfo.isOsrm
        ? `🚗 ${dayRouteInfo.distanceKm.toFixed(1)} km${dayDurStr}`
        : `${dayRouteInfo.distanceKm.toFixed(1)} km`;

      // === HEURES LEVER/COUCHER SOLEIL ===
      const sunrisePoint = dayRoute.originPoint;
      const sunsetPoint = dayRoute.destPoint;
      const sunRise = (sunrisePoint && dateStr) ? getSunTimes(sunrisePoint.lat, sunrisePoint.lng, dateStr) : null;
      const sunSet = (sunsetPoint && dateStr) ? getSunTimes(sunsetPoint.lat, sunsetPoint.lng, dateStr) : null;
      const sunInfo = (sunRise && !sunRise.error) ? `🌅 ${sunRise.sunriseLocal} / 🌇 ${sunSet?.sunsetLocal ?? '--:--'} <span class="text-[9px] text-slate-400">(${sunRise.timezoneDiff}h)</span>` : '';

      const dayCard = document.createElement('div');
      dayCard.style.borderLeft = `4px solid ${zoneColor}`;
      dayCard.className = 'bg-white dark:bg-slate-950/80 rounded-lg overflow-hidden';

      const dayHeader = document.createElement('div');
      dayHeader.className = 'flex items-center justify-between px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900/80 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition';
      dayHeader.onclick = (e) => { if (e.target.closest('button')) return; jumpToDay(day); switchLeftTab('planning'); };
      dayHeader.innerHTML = `
        <div class="flex items-center space-x-1.5 text-xs">
          <i class="fa-solid fa-calendar-day text-slate-400"></i>
          <span class="font-semibold text-slate-700 dark:text-slate-200">J+${day}</span>
          <span class="text-slate-500 dark:text-slate-400">${shortDate}</span>
        </div>
        <div class="flex items-center space-x-1.5">
          ${sunInfo ? `<span class="text-[10px] text-amber-600 dark:text-amber-400">${sunInfo}</span>` : ''}
          <span class="text-[11px] font-mono ${dayRouteInfo.isOsrm ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-500 dark:text-slate-400'}">${dayDistDisplay}</span>
          <i class="fa-solid fa-chevron-right text-[10px] text-slate-300"></i>
        </div>
      `;
      dayCard.appendChild(dayHeader);

      const dayBody = document.createElement('div');
      dayBody.className = 'px-2.5 py-1.5 space-y-1.5';
      let hasContent = false;
      // --- Bloc Transit ---
      if (dayTransits.length > 0) {
        hasContent = true;
        dayTransits.forEach((t) => {
          const tCalc = calculateTransitDistances(t);
          const isRoad = isRoadTransitMode(t.mode, t.isNightTransit);
          const legRows = getContainerSequence(t.id);
          const transitBps = legRows.filter(r => r.itemType === 'bonplan').map(r => r.item);
          const transitSpotIds = legRows.filter(r => r.itemType === 'spot').map(r => r.item);
          const tRouteInfo = isRoad
            ? getEffectiveDistanceAndDuration(t.id, tCalc.totalDist)
            : { isOsrm: false, distanceKm: tCalc.totalDist, durationMin: null };
          const tDurStr = tRouteInfo.durationMin ? ` ~${formatDuration(tRouteInfo.durationMin)}` : '';
          const tDistDisplay = tRouteInfo.isOsrm
            ? `${tRouteInfo.distanceKm.toFixed(1)} km${tDurStr}`
            : `${tCalc.totalDist.toFixed(1)} km`;

          const tEl = document.createElement('div');
          tEl.className = 'bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50 rounded-lg p-2 space-y-1.5';

          let tInner = `
            <div class="flex items-center justify-between">
              <div class="flex items-center space-x-1.5">
                <span class="text-sm">${getTransitModeIcon(t.mode)}</span>
                <span class="font-semibold text-xs text-amber-900 dark:text-amber-200">${esc(t.name)}</span>
              </div>
              <span class="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">${tDistDisplay}</span>
            </div>
          `;
          if (t.isNightTransit) {
            tInner += `<div class="text-[10px] text-amber-700 dark:text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded inline-block"><i class="fa-solid fa-bed mr-1"></i>🛌 Nuit à bord${t.nightCount > 1 ? ' (' + Number(t.nightCount) + ' nuits)' : ''}</div>`;
          }
          if (tCalc.originPoint) {
            tInner += `<div class="text-[10px] text-slate-600 dark:text-slate-400"><span class="cursor-pointer hover:underline"${centerClickAttr(tCalc.originPoint.lat, tCalc.originPoint.lng, true)}><i class="fa-solid fa-circle-dot text-emerald-500"></i> ${esc(tCalc.originPoint.name || 'Départ')}</span> <i class="fa-solid fa-arrow-right text-[9px]"></i> <span class="cursor-pointer hover:underline"${centerClickAttr(tCalc.destPoint ? tCalc.destPoint.lat : tCalc.originPoint.lat, tCalc.destPoint ? tCalc.destPoint.lng : tCalc.originPoint.lng, true)}><i class="fa-solid fa-flag-checkered text-blue-500"></i> ${esc(tCalc.destPoint ? tCalc.destPoint.name : 'Arrivée')}</span></div>`;
          }
          if (transitSpotIds.length > 0) {
            tInner += transitSpotIds.map((s) => `
              <div class="flex items-center justify-between text-[11px] py-1 px-2 bg-white/60 dark:bg-slate-900/60 rounded border border-slate-200 dark:border-slate-800/40">
                <span class="cursor-pointer hover:text-emerald-600 dark:hover:text-emerald-400"${rowRevealClickAttr(day, s.lat, s.lng)}>↳ ${esc(s.name)}</span>
                <div class="flex items-center space-x-0.5">
                  <button${centerClickAttr(s.lat, s.lng, true)} class="p-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-emerald-600 dark:text-emerald-400 rounded" title="Centrer"><i class="fa-solid fa-crosshairs text-[10px]"></i></button>
                  <button onclick="event.stopPropagation();editSpot(${jsArg(s.id)})" class="p-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-indigo-600 dark:text-indigo-400 rounded" title="Éditer"><i class="fa-solid fa-pen-to-square text-[10px]"></i></button>
                </div>
              </div>
            `).join('');
          }
          if (transitBps.length > 0) {
            tInner += transitBps.map((bp) => `
              <div class="flex items-center justify-between text-[11px] py-1 px-2 bg-amber-50/80 dark:bg-amber-950/40 rounded border border-amber-200 dark:border-amber-900/30">
                <span class="cursor-pointer hover:text-emerald-600 dark:hover:text-emerald-400 text-amber-900 dark:text-amber-200"${rowRevealClickAttr(day, bp.lat, bp.lng)}>💡 ${esc(bp.title)}</span>
                <div class="flex items-center space-x-0.5">
                  <button${centerClickAttr(bp.lat, bp.lng, true)} class="p-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-emerald-600 dark:text-emerald-400 rounded" title="Centrer"><i class="fa-solid fa-crosshairs text-[10px]"></i></button>
                  <button onclick="event.stopPropagation();editBonPlan(${jsArg(bp.id)})" class="p-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-indigo-600 dark:text-indigo-400 rounded" title="Éditer"><i class="fa-solid fa-pen-to-square text-[10px]"></i></button>
                </div>
              </div>
            `).join('');
          }

          tEl.innerHTML = tInner;
          dayBody.appendChild(tEl);
        });
      }

      // --- Bloc Hébergement ---
      if (activeHotel) {
        hasContent = true;
        const hEl = document.createElement('div');
        hEl.className = 'bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/50 rounded-lg p-2';
        const rawNights = parseInt(activeHotel.nights) || 0;
        hEl.innerHTML = `
          <div class="flex items-center justify-between">
            <div class="flex items-center space-x-1.5 cursor-pointer hover:underline"${centerClickAttr(activeHotel.lat, activeHotel.lng)}>
              <span class="text-sm">🏨</span>
              <span class="font-semibold text-xs text-blue-900 dark:text-blue-200">${esc(activeHotel.name)}</span>
              <span class="text-[10px] text-slate-500 dark:text-slate-400">(${rawNights}n)</span>
            </div>
            <div class="flex items-center space-x-0.5">
              <button${centerClickAttr(activeHotel.lat, activeHotel.lng, true)} class="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-emerald-600 dark:text-emerald-400 rounded" title="Centrer"><i class="fa-solid fa-crosshairs"></i></button>
              <button onclick="event.stopPropagation();editHotel(${jsArg(activeHotel.id)})" class="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-indigo-600 dark:text-indigo-400 rounded" title="Éditer"><i class="fa-solid fa-pen-to-square"></i></button>
              <button onclick="event.stopPropagation();deleteHotel(${jsArg(activeHotel.id)})" class="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-red-600 dark:text-red-400 rounded" title="Supprimer"><i class="fa-solid fa-trash-can"></i></button>
            </div>
          </div>
          ${activeHotel.desc ? `<div class="text-[10px] text-slate-600 dark:text-slate-400 mt-1 ml-7 italic">${esc(activeHotel.desc)}</div>` : ''}
        `;
        dayBody.appendChild(hEl);
      }

      // --- Bloc Spots ---
      if (daySpots.length > 0) {
        hasContent = true;
        const spotsEl = document.createElement('div');
        spotsEl.className = 'space-y-1';
        spotsEl.innerHTML = `
          <div class="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Spots du jour</div>
          ${daySpots.map((s, idx) => `
            <div class="flex items-center justify-between text-[11px] py-1 px-2 bg-white dark:bg-slate-900/80 rounded border border-slate-200 dark:border-slate-800/60">
              <span class="cursor-pointer hover:text-emerald-600 dark:hover:text-emerald-400 font-medium"${rowRevealClickAttr(day, s.lat, s.lng)}>
                ${idx === 0 ? '📍' : '↳'} ${esc(s.name)}
              </span>
              <div class="flex items-center space-x-0.5">
                <button${centerClickAttr(s.lat, s.lng, true)} class="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-emerald-600 dark:text-emerald-400 rounded" title="Centrer"><i class="fa-solid fa-crosshairs"></i></button>
                <button onclick="event.stopPropagation();editSpot(${jsArg(s.id)})" class="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-indigo-600 dark:text-indigo-400 rounded" title="Éditer"><i class="fa-solid fa-pen-to-square"></i></button>
                <button onclick="event.stopPropagation();detachSpotFromDay(${day}, ${jsArg(s.id)})" class="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-amber-600 dark:text-amber-400 rounded" title="Détacher"><i class="fa-solid fa-link-slash"></i></button>
              </div>
            </div>
          `).join('')}
        `;
        dayBody.appendChild(spotsEl);
      }
      // --- Bloc Bons plans ---
      if (dayBps.length > 0) {
        hasContent = true;
        const bpsEl = document.createElement('div');
        bpsEl.className = 'space-y-1';
        bpsEl.innerHTML = `
          <div class="text-[10px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide">Bons plans</div>
          ${dayBps.map((bp) => `
            <div class="flex items-center justify-between text-[11px] py-1 px-2 bg-amber-50 dark:bg-amber-950/20 rounded border border-amber-200 dark:border-amber-900/30">
              <span class="cursor-pointer hover:text-emerald-600 dark:hover:text-emerald-400 font-medium text-amber-900 dark:text-amber-200"${rowRevealClickAttr(day, bp.lat, bp.lng)}>
                💡 ${esc(bp.title)} ${bp.category ? `<span class="text-[9px] text-amber-600 dark:text-amber-400">(${esc(bp.category)})</span>` : ''}
              </span>
              <div class="flex items-center space-x-0.5">
                <button${centerClickAttr(bp.lat, bp.lng, true)} class="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-emerald-600 dark:text-emerald-400 rounded" title="Centrer"><i class="fa-solid fa-crosshairs"></i></button>
                <button onclick="event.stopPropagation();editBonPlan(${jsArg(bp.id)})" class="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-indigo-600 dark:text-indigo-400 rounded" title="Éditer"><i class="fa-solid fa-pen-to-square"></i></button>
                <button onclick="event.stopPropagation();detachBonPlanFromDay(${day}, ${jsArg(bp.id)})" class="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-amber-600 dark:text-amber-400 rounded" title="Détacher"><i class="fa-solid fa-link-slash"></i></button>
              </div>
            </div>
          `).join('')}
        `;
        dayBody.appendChild(bpsEl);
      }

      // --- Aucun activité ---
      if (!hasContent) {
        const emptyEl = document.createElement('div');
        emptyEl.className = 'text-[11px] text-slate-400 dark:text-slate-500 italic py-2 text-center';
        emptyEl.innerHTML = '<i class="fa-solid fa-mug-hot mr-1"></i>Jour tranquille';
        dayBody.appendChild(emptyEl);
      }

      dayCard.appendChild(dayBody);
      daysContent.appendChild(dayCard);
    }

    zoneBlock.appendChild(daysContent);
    chronoEl.appendChild(zoneBlock);
  });
  // === BLOC "RETOUR" pour les jours hors zones ===
  if (lastZoneDay < totalDays - 1) {
    const returnBlock = document.createElement('div');
    returnBlock.className = 'bg-white dark:bg-slate-950 rounded-xl shadow-sm overflow-hidden border-r-4 border-slate-300 dark:border-slate-600';

    const returnHeader = document.createElement('div');
    returnHeader.className = 'px-3 py-2.5 bg-slate-100 dark:bg-slate-900 cursor-pointer hover:opacity-80 transition flex items-center justify-between';
    returnHeader.onclick = () => { jumpToDay(lastZoneDay + 1); switchLeftTab('planning'); };
    returnHeader.innerHTML = `
      <div class="flex items-center space-x-2">
        <span class="text-sm">🏠</span>
        <span class="font-bold text-sm text-slate-600 dark:text-slate-300">Retour</span>
        <span class="text-[11px] text-slate-500 dark:text-slate-400">J+${lastZoneDay + 1} → J+${totalDays - 1}</span>
      </div>
    `;
    returnBlock.appendChild(returnHeader);

    const returnDays = document.createElement('div');
    returnDays.className = 'p-2.5 pt-0 space-y-2';

    for (let day = lastZoneDay + 1; day < totalDays; day++) {
      const dateStr = deltaToDateStr(day);
      const shortDate = deltaToShortDateStr(day);
      const dayRoute = calculateDayRoute(day);
      const dayRows = getDayTour(day).filter(r => r.kind === ATTACH_KIND.DAY);
      const daySpots = dayRows.filter(r => r.itemType === 'spot').map(r => r.item);
      const dayBps = dayRows.filter(r => r.itemType === 'bonplan').map(r => r.item);
      const dayTransits = dayRoute.transits || [];
      const activeHotel = dayRoute.activeHotel;

      const isRoadDay = !dayTransits.some(t => !isRoadTransitMode(t.mode, t.isNightTransit));
      const dayRouteInfo = isRoadDay || dayTransits.length === 0
        ? getEffectiveDistanceAndDuration(`day_${day}`, dayRoute.totalDist)
        : { isOsrm: false, distanceKm: dayRoute.totalDist, durationMin: null };
      const dayDistDisplay = dayRouteInfo.isOsrm
        ? `🚗 ${dayRouteInfo.distanceKm.toFixed(1)} km${dayRouteInfo.durationMin ? ' ~' + formatDuration(dayRouteInfo.durationMin) : ''}`
        : `${dayRouteInfo.distanceKm.toFixed(1)} km`;

      // === HEURES LEVER/COUCHER SOLEIL ===
      const sunrisePoint = dayRoute.originPoint;
      const sunsetPoint = dayRoute.destPoint;
      const sunRise = (sunrisePoint && dateStr) ? getSunTimes(sunrisePoint.lat, sunrisePoint.lng, dateStr) : null;
      const sunSet = (sunsetPoint && dateStr) ? getSunTimes(sunsetPoint.lat, sunsetPoint.lng, dateStr) : null;
      const sunInfo = (sunRise && !sunRise.error) ? `🌅 ${sunRise.sunriseLocal} / 🌇 ${sunSet?.sunsetLocal ?? '--:--'} <span class="text-[9px] text-slate-400">(${sunRise.timezoneDiff}h)</span>` : '';

      const dayCard = document.createElement('div');
      dayCard.className = 'bg-white dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800/60 rounded-lg overflow-hidden';

      const dayHeader = document.createElement('div');
      dayHeader.className = 'flex items-center justify-between px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900/80 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition';
      dayHeader.onclick = (e) => { if (e.target.closest('button')) return; jumpToDay(day); switchLeftTab('planning'); };
      dayHeader.innerHTML = `
        <div class="flex items-center space-x-1.5 text-xs">
          <i class="fa-solid fa-calendar-day text-slate-400"></i>
          <span class="font-semibold text-slate-700 dark:text-slate-200">J+${day}</span>
          <span class="text-slate-500 dark:text-slate-400">${shortDate}</span>
        </div>
        <div class="flex items-center space-x-1.5">
          ${sunInfo ? `<span class="text-[10px] text-amber-600 dark:text-amber-400">${sunInfo}</span>` : ''}
          <span class="text-[11px] font-mono ${dayRouteInfo.isOsrm ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-500 dark:text-slate-400'}">${dayDistDisplay}</span>
          <i class="fa-solid fa-chevron-right text-[10px] text-slate-300"></i>
        </div>
      `;
      dayCard.appendChild(dayHeader);

      const dayBody = document.createElement('div');
      dayBody.className = 'px-2.5 py-1.5 space-y-1.5';
      let hasContent = false;
      // Return block content - Transit
      if (dayTransits.length > 0) {
        hasContent = true;
        dayTransits.forEach((t) => {
          const tCalc = calculateTransitDistances(t);
          const isRoad = isRoadTransitMode(t.mode, t.isNightTransit);
          const tRouteInfo = isRoad ? getEffectiveDistanceAndDuration(t.id, tCalc.totalDist) : { isOsrm: false, distanceKm: tCalc.totalDist, durationMin: null };
          const tDurStr = tRouteInfo.durationMin ? ` ~${formatDuration(tRouteInfo.durationMin)}` : '';
          const tDistDisplay = tRouteInfo.isOsrm ? `${tRouteInfo.distanceKm.toFixed(1)} km${tDurStr}` : `${tCalc.totalDist.toFixed(1)} km`;

          const tEl = document.createElement('div');
          tEl.className = 'bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50 rounded-lg p-2 space-y-1.5';
          let tInner = `
            <div class="flex items-center justify-between">
              <div class="flex items-center space-x-1.5">
                <span class="text-sm">${getTransitModeIcon(t.mode)}</span>
                <span class="font-semibold text-xs text-amber-900 dark:text-amber-200">${esc(t.name)}</span>
              </div>
              <span class="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">${tDistDisplay}</span>
            </div>
          `;
          if (t.isNightTransit) {
            tInner += `<div class="text-[10px] text-amber-700 dark:text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded inline-block"><i class="fa-solid fa-bed mr-1"></i>🛌 Nuit à bord${t.nightCount > 1 ? ' (' + Number(t.nightCount) + ' nuits)' : ''}</div>`;
          }
          if (tCalc.originPoint) {
            tInner += `<div class="text-[10px] text-slate-600 dark:text-slate-400"><span class="cursor-pointer hover:underline"${centerClickAttr(tCalc.originPoint.lat, tCalc.originPoint.lng, true)}><i class="fa-solid fa-circle-dot text-emerald-500"></i> ${esc(tCalc.originPoint.name || 'Départ')}</span> <i class="fa-solid fa-arrow-right text-[9px]"></i> <span class="cursor-pointer hover:underline"${centerClickAttr(tCalc.destPoint ? tCalc.destPoint.lat : tCalc.originPoint.lat, tCalc.destPoint ? tCalc.destPoint.lng : tCalc.originPoint.lng, true)}><i class="fa-solid fa-flag-checkered text-blue-500"></i> ${esc(tCalc.destPoint ? tCalc.destPoint.name : 'Arrivée')}</span></div>`;
          }
          tEl.innerHTML = tInner;
          dayBody.appendChild(tEl);
        });
      }
      if (activeHotel) {
        hasContent = true;
        const hEl = document.createElement('div');
        hEl.className = 'bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/50 rounded-lg p-2';
        const rawNights = parseInt(activeHotel.nights) || 0;
        hEl.innerHTML = `
          <div class="flex items-center justify-between">
            <div class="flex items-center space-x-1.5 cursor-pointer hover:underline"${centerClickAttr(activeHotel.lat, activeHotel.lng)}>
              <span class="text-sm">🏨</span>
              <span class="font-semibold text-xs text-blue-900 dark:text-blue-200">${esc(activeHotel.name)}</span>
              <span class="text-[10px] text-slate-500 dark:text-slate-400">(${rawNights}n)</span>
            </div>
            <div class="flex items-center space-x-0.5">
              <button${centerClickAttr(activeHotel.lat, activeHotel.lng, true)} class="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-emerald-600 dark:text-emerald-400 rounded" title="Centrer"><i class="fa-solid fa-crosshairs"></i></button>
              <button onclick="event.stopPropagation();editHotel(${jsArg(activeHotel.id)})" class="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-indigo-600 dark:text-indigo-400 rounded" title="Éditer"><i class="fa-solid fa-pen-to-square"></i></button>
              <button onclick="event.stopPropagation();deleteHotel(${jsArg(activeHotel.id)})" class="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-red-600 dark:text-red-400 rounded" title="Supprimer"><i class="fa-solid fa-trash-can"></i></button>
            </div>
          </div>
          ${activeHotel.desc ? `<div class="text-[10px] text-slate-600 dark:text-slate-400 mt-1 ml-7 italic">${esc(activeHotel.desc)}</div>` : ''}
        `;
        dayBody.appendChild(hEl);
      }

      if (daySpots.length > 0) {
        hasContent = true;
        const spotsEl = document.createElement('div');
        spotsEl.className = 'space-y-1';
        spotsEl.innerHTML = `
          <div class="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Spots du jour</div>
          ${daySpots.map((s, idx) => `
            <div class="flex items-center justify-between text-[11px] py-1 px-2 bg-white dark:bg-slate-900/80 rounded border border-slate-200 dark:border-slate-800/60">
              <span class="cursor-pointer hover:text-emerald-600 dark:hover:text-emerald-400 font-medium"${rowRevealClickAttr(day, s.lat, s.lng)}>
                ${idx === 0 ? '📍' : '↳'} ${esc(s.name)}
              </span>
              <div class="flex items-center space-x-0.5">
                <button${centerClickAttr(s.lat, s.lng, true)} class="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-emerald-600 dark:text-emerald-400 rounded" title="Centrer"><i class="fa-solid fa-crosshairs"></i></button>
                <button onclick="event.stopPropagation();editSpot(${jsArg(s.id)})" class="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-indigo-600 dark:text-indigo-400 rounded" title="Éditer"><i class="fa-solid fa-pen-to-square"></i></button>
                <button onclick="event.stopPropagation();detachSpotFromDay(${day}, ${jsArg(s.id)})" class="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-amber-600 dark:text-amber-400 rounded" title="Détacher"><i class="fa-solid fa-link-slash"></i></button>
              </div>
            </div>
          `).join('')}
        `;
        dayBody.appendChild(spotsEl);
      }

      if (dayBps.length > 0) {
        hasContent = true;
        const bpsEl = document.createElement('div');
        bpsEl.className = 'space-y-1';
        bpsEl.innerHTML = `
          <div class="text-[10px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide">Bons plans</div>
          ${dayBps.map((bp) => `
            <div class="flex items-center justify-between text-[11px] py-1 px-2 bg-amber-50 dark:bg-amber-950/20 rounded border border-amber-200 dark:border-amber-900/30">
              <span class="cursor-pointer hover:text-emerald-600 dark:hover:text-emerald-400 font-medium text-amber-900 dark:text-amber-200"${rowRevealClickAttr(day, bp.lat, bp.lng)}>
                💡 ${esc(bp.title)} ${bp.category ? `<span class="text-[9px] text-amber-600 dark:text-amber-400">(${esc(bp.category)})</span>` : ''}
              </span>
              <div class="flex items-center space-x-0.5">
                <button${centerClickAttr(bp.lat, bp.lng, true)} class="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-emerald-600 dark:text-emerald-400 rounded" title="Centrer"><i class="fa-solid fa-crosshairs"></i></button>
                <button onclick="event.stopPropagation();editBonPlan(${jsArg(bp.id)})" class="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-indigo-600 dark:text-indigo-400 rounded" title="Éditer"><i class="fa-solid fa-pen-to-square"></i></button>
                <button onclick="event.stopPropagation();detachBonPlanFromDay(${day}, ${jsArg(bp.id)})" class="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-amber-600 dark:text-amber-400 rounded" title="Détacher"><i class="fa-solid fa-link-slash"></i></button>
              </div>
            </div>
          `).join('')}
        `;
        dayBody.appendChild(bpsEl);
      }

      if (!hasContent) {
        const emptyEl = document.createElement('div');
        emptyEl.className = 'text-[11px] text-slate-400 dark:text-slate-500 italic py-2 text-center';
        emptyEl.innerHTML = '<i class="fa-solid fa-mug-hot mr-1"></i>Jour tranquille';
        dayBody.appendChild(emptyEl);
      }

      dayCard.appendChild(dayBody);
      returnDays.appendChild(dayCard);
    }

    returnBlock.appendChild(returnDays);
    chronoEl.appendChild(returnBlock);
  }

  container.appendChild(chronoEl);
  // === DÉTAIL PAR ZONE ===
  const zoneDetailEl = document.createElement('div');
  zoneDetailEl.className = 'bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm mt-2';
  zoneDetailEl.innerHTML = `
    <div class="flex items-center justify-between gap-2">
      <div class="font-bold text-sm text-slate-800 dark:text-slate-200 flex items-center">
        <i class="fa-solid fa-map-location-dot mr-2 text-indigo-500"></i>Détail par Zone
      </div>
      <button onclick="applyZonePalette()" title="Réattribuer une palette de couleurs optimisées et bien distinctes à toutes les zones (les zones géographiquement proches reçoivent des teintes encore plus contrastées)" class="shrink-0 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition">
        <i class="fa-solid fa-palette mr-1 text-indigo-500 dark:text-indigo-400"></i>Palette
      </button>
    </div>
  `;

  if (appState.zones.length > 0) {
    const zoneList = document.createElement('div');
    zoneList.className = 'mt-2 space-y-2';

    appState.zones.forEach((zone, zoneIdx) => {
      const comp = computedDates[zone.id] || { checkinDay: 0, checkoutDay: 0, nights: 0 };
      const zoneHotels = appState.hotels.filter(h => h.zoneId === zone.id);
      const zoneColor = safeColor(zone.color, '#6366f1');
      const firstZoneDay = comp.checkinDay;

      let outboundTransit = null;
      if (zoneIdx < appState.zones.length - 1) {
        const nextZoneId = appState.zones[zoneIdx + 1].id;
        const transitId = `transit_${zone.id}_${nextZoneId}`;
        outboundTransit = transits.find(t => t && t.id === transitId);
      }

      let inboundTransit = null;
      if (zoneIdx > 0) {
        const prevZoneId = appState.zones[zoneIdx - 1].id;
        const transitId = `transit_${prevZoneId}_${zone.id}`;
        inboundTransit = transits.find(t => t && t.id === transitId);
      }

      const zoneCard = document.createElement('div');
      zoneCard.className = 'border border-slate-200 dark:border-slate-800 rounded-lg p-2.5';

      let zoneCardInner = `
        <div class="flex items-center justify-between">
          <div class="flex items-center space-x-2 flex-1 cursor-pointer hover:opacity-80 transition" onclick="jumpToDay(${firstZoneDay});switchLeftTab('planning');">
            <span class="w-3 h-3 rounded-full shrink-0" style="background:${zoneColor}"></span>
            <span class="font-semibold text-xs sm:text-sm text-slate-800 dark:text-slate-200">${esc(zone.name)}</span>
            <span class="text-[11px] text-slate-500 dark:text-slate-400">J+${comp.checkinDay} -> J+${comp.checkoutDay}</span>
          </div>
          <div class="flex items-center space-x-1 shrink-0">
            <input type="color" value="${zoneColor}" title="Couleur d'identification de la zone" onclick="event.stopPropagation()" onchange="event.stopPropagation();quickZoneColor(${jsArg(zone.id)}, this.value)" class="w-6 h-6 p-0 rounded cursor-pointer border border-slate-300 dark:border-slate-700 bg-transparent">
            <button onclick="event.stopPropagation();editZone(${jsArg(zone.id)})" class="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-indigo-600 dark:text-indigo-400 rounded transition" title="Éditer"><i class="fa-solid fa-pen-to-square"></i></button>
            <button onclick="event.stopPropagation();deleteZone(${jsArg(zone.id)})" class="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-red-600 dark:text-red-400 rounded transition" title="Supprimer"><i class="fa-solid fa-trash-can"></i></button>
            <button onclick="event.stopPropagation();moveZoneOrder(${zoneIdx}, -1)" class="p-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded transition" title="Monter"><i class="fa-solid fa-caret-up"></i></button>
            <button onclick="event.stopPropagation();moveZoneOrder(${zoneIdx}, 1)" class="p-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded transition" title="Descendre"><i class="fa-solid fa-caret-down"></i></button>
          </div>
        </div>
        <div class="mt-1.5 ml-5 space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
      `;

      if (zoneHotels.length > 0) {
        zoneCardInner += zoneHotels.map(h => {
          const hNights = parseInt(h.nights) || 0;
          return `<div class="flex items-center gap-1"><i class="fa-solid fa-hotel text-blue-500"></i> ${esc(h.name)} <span class="text-slate-400">(${hNights}n)</span></div>`;
        }).join('');
      } else if (comp.nightTransitConsumed > 0) {
        zoneCardInner += `<div class="flex items-center gap-1"><i class="fa-solid fa-bed text-amber-500"></i> Nuit(s) couverte(s) par transport de nuit (${comp.nightTransitConsumed}n)</div>`;
      } else {
        zoneCardInner += `<div class="flex items-center gap-1 text-amber-600"><i class="fa-solid fa-triangle-exclamation"></i> Aucun hébergement</div>`;
      }

      if (inboundTransit) {
        zoneCardInner += `<div class="flex items-center gap-1"><i class="fa-solid fa-route text-amber-500"></i> <- ${esc(inboundTransit.name)} ${inboundTransit.isNightTransit ? '🛌' : ''}</div>`;
      }

      if (outboundTransit) {
        zoneCardInner += `<div class="flex items-center gap-1"><i class="fa-solid fa-route text-amber-500"></i> -> ${esc(outboundTransit.name)} ${outboundTransit.isNightTransit ? '🛌' : ''}</div>`;
      }

      zoneCardInner += '</div>';
      zoneCard.innerHTML = zoneCardInner;
      zoneList.appendChild(zoneCard);
    });

    zoneDetailEl.appendChild(zoneList);
  } else {
    zoneDetailEl.innerHTML += '<div class="text-xs text-slate-500 dark:text-slate-400 mt-2 italic">Aucune zone définie.</div>';
  }

  container.appendChild(zoneDetailEl);
}

function detachSpotFromDay(day, spotId) { attachDetach(ITEM_TYPE.SPOT, spotId); }

function detachBonPlanFromDay(day, bonPlanId) { attachDetach(ITEM_TYPE.BONPLAN, bonPlanId); }

/**
 * Carte d'identification d'une jambe, affichee en tete de la tournee du jour.
 * v2.6 : la jambe ne liste plus ses etapes — elles ont un rang dans la tournee.
 */
function transitBannerEl(transit) {
  const tCalc = calculateTransitDistances(transit);
  let directKm = 0;
  if (tCalc.originPoint && tCalc.destPoint) {
    directKm = haversineDistanceKm(tCalc.originPoint.lat, tCalc.originPoint.lng,
      tCalc.destPoint.lat, tCalc.destPoint.lng);
  }
  const el = document.createElement('div');
  el.className = 'bg-amber-50 dark:bg-amber-950/20 border border-amber-300 dark:border-amber-800/50 rounded-xl p-2.5 text-xs sm:text-sm';
  el.innerHTML = `
    <div class="flex items-center justify-between gap-2 flex-wrap">
      <div class="flex items-center space-x-2 min-w-0">
        <span class="text-sm shrink-0">${getTransitModeIcon(transit.mode)}</span>
        <span class="font-semibold text-amber-900 dark:text-amber-200 truncate">${esc(transitLabel(transit))}</span>
        ${transit.isNightTransit ? `<span class="text-[10px] bg-amber-500 text-slate-950 px-1.5 py-0.5 rounded-full font-bold shrink-0">🛌 Nuit à bord${transit.nightCount > 1 ? ` (${Math.max(1, intValue(transit.nightCount, 1))} nuits)` : ''}</span>` : ''}
      </div>
      <div class="flex items-center space-x-1.5 shrink-0">
        <span class="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">${tCalc.totalDist.toFixed(1)} km</span>
        <span class="text-[11px] text-slate-500 dark:text-slate-400" title="Distance ajoutée par le tracé et les étapes">détour +${Math.max(0, tCalc.totalDist - directKm).toFixed(1)} km</span>
        <button onclick="openAttachPicker(${jsArg(transit.id)})" class="px-2 py-1 rounded-lg bg-amber-200 dark:bg-amber-800/60 hover:bg-amber-300 dark:hover:bg-amber-700 text-amber-950 dark:text-white font-semibold text-[11px]" title="Ajouter une étape sur ce trajet"><i class="fa-solid fa-plus mr-1"></i>Étape</button>
        <button onclick="editTransitModal(${jsArg(transit.id)})" class="p-1.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition" title="Configurer le trajet"><i class="fa-solid fa-gear"></i></button>
      </div>
    </div>
    ${renderTransitEndpointsSummary(transit)}
  `;
  return el;
}

/**
 * Une ligne de la tournee du jour. Le rang affiche est le rang reel de passage :
 * etapes de jambe et points de journee partagent la meme numerotation, donc
 * ctx.segments[idx] est bien le segment qui mene a cette ligne.
 */
function tourRowEl(row, idx, ctx) {
  const it = row.item;
  const onLeg = row.kind === ATTACH_KIND.TRANSIT;
  const isBp = row.itemType === ITEM_TYPE.BONPLAN;
  const kind = isBp ? ITEM_TYPE.BONPLAN : ITEM_TYPE.SPOT;
  const segDist = ctx.segments[idx] !== undefined ? ctx.segments[idx] : 0;

  let segmentDisplay = `+${segDist.toFixed(1)} km`;
  if (ctx.isRoad) {
    const segData = getSegmentOsrmData(ctx.dayCid, idx, segDist, ctx.totalDist);
    const durFormatted = formatDuration(segData.durationMin);
    segmentDisplay = segData.isOsrm
      ? `🚗 +${segData.distanceKm.toFixed(1)} km${durFormatted ? ` (~${durFormatted})` : ''}`
      : `+${segDist.toFixed(1)} km`;
  }

  const parentSpot = (!isBp && it.parentId) ? appState.spots.find(p => p.id === it.parentId) : null;
  const el = document.createElement('div');
  el.id = isBp ? `card-bonplan-${it.id}` : `card-spot-${it.id}`;
  el.className = isBp
    ? 'bg-amber-50 dark:bg-amber-950/20 border border-amber-300 dark:border-amber-800/40 rounded-xl p-3 space-y-1 text-xs sm:text-sm shadow-sm'
    : (onLeg
      ? 'bg-amber-50 dark:bg-amber-950/20 border border-amber-300 dark:border-amber-800/50 rounded-xl p-3 space-y-1 text-xs sm:text-sm'
      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-1 text-xs sm:text-sm shadow-sm');

  const titleHtml = isBp
    ? `<i class="fa-solid fa-lightbulb text-amber-500 mr-1"></i>${esc(it.title)}${it.category ? ` <span class="text-xs text-amber-600 dark:text-amber-400">(${esc(it.category)})</span>` : ''}`
    : esc(it.name);
  const warm = isBp || onLeg;
  const rowImage = safeDataImg(it.imageBase64);

  el.innerHTML = `
    <div class="flex items-center justify-between">
      <div class="flex items-center space-x-2.5 truncate">
        <span class="w-6 h-6 rounded-full ${warm ? 'bg-amber-600' : 'bg-indigo-600'} text-white text-xs font-bold flex items-center justify-center shrink-0 cursor-pointer"${centerClickAttr(it.lat, it.lng)} title="Centrer">${idx + 1}</span>
        <div class="truncate cursor-pointer hover:underline"${centerClickAttr(it.lat, it.lng)}>
          <span class="${warm ? 'text-amber-900 dark:text-amber-200' : 'text-slate-900 dark:text-slate-200'} font-semibold truncate block">${titleHtml}</span>
          ${parentSpot ? `<span class="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium block">↳ Sous-spot de : ${esc(parentSpot.name)}</span>` : ''}
          ${onLeg ? `<span class="text-[10px] text-amber-700 dark:text-amber-300 block"><i class="fa-solid fa-route mr-1"></i>étape de ${esc(transitLabel(row.transit))}</span>` : ''}
        </div>
      </div>
      <div class="flex items-center space-x-1 shrink-0">
        <button${centerClickAttr(it.lat, it.lng)} class="p-1.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition" title="Centrer"><i class="fa-solid fa-crosshairs"></i></button>
        <a href="${getGoogleMapsUrl(it.lat, it.lng)}" target="_blank" rel="noopener noreferrer" class="p-1.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition" title="Maps"><i class="fa-solid fa-map-location-dot"></i></a>
        <button onclick="${isBp ? 'editBonPlan(' + jsArg(it.id) + ')' : 'editSpot(' + jsArg(it.id) + ')'}" class="p-1.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition" title="Modifier"><i class="fa-solid fa-pen-to-square"></i></button>
        <button onclick="attachMove(${jsArg(kind)}, ${jsArg(it.id)}, -1)" class="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white transition" title="Monter dans la tournée"><i class="fa-solid fa-arrow-up text-xs"></i></button>
        <button onclick="attachMove(${jsArg(kind)}, ${jsArg(it.id)}, 1)" class="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white transition" title="Descendre dans la tournée"><i class="fa-solid fa-arrow-down text-xs"></i></button>
        <button onclick="attachToggle(${jsArg(kind)}, ${jsArg(it.id)})" class="p-1.5 text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 transition" title="Basculer du trajet à la tournée du jour et inversement"><i class="fa-solid fa-right-left text-xs"></i></button>
        <button onclick="attachDetach(${jsArg(kind)}, ${jsArg(it.id)})" class="p-1.5 text-amber-600 dark:text-amber-400 hover:text-amber-500 transition" title="Retirer de la tournée (rien n'est supprimé du voyage)"><i class="fa-solid fa-link-slash"></i></button>
      </div>
    </div>
    ${it.desc ? `<p class="text-xs ${isBp ? 'text-amber-800 dark:text-amber-100' : 'text-slate-600 dark:text-slate-300'} pl-8">${esc(it.desc)}</p>` : ''}
    ${it.url ? `<div class="pl-8 pt-0.5">${listedUrlLine(it.url)}</div>` : ''}
    <div class="text-xs text-emerald-600 dark:text-emerald-400 font-mono pl-8 pt-0.5">➔ Distance : ${segmentDisplay}</div>
    ${rowImage ? `<div class="pl-8 pt-1.5"><img src="${esc(rowImage)}" class="w-28 h-20 object-cover rounded-xl border border-slate-300 dark:border-slate-700"></div>` : ''}
  `;
  return el;
}

function renderPlanningUI() {
  const curDay = dayIndex(appState.currentSelectedDay);
  const dateStr = deltaToDateStr(curDay);

  const dayLabel = document.getElementById('selectedDayLabel');
  const dayDate = document.getElementById('selectedDayDate');
  if (dayLabel) dayLabel.innerText = `Jour J+${curDay}`;
  if (dayDate) dayDate.innerText = dateStr;

  const dayRoute = calculateDayRoute(curDay);
  const computed = getZoneComputedDates();
  const currentZone = appState.zones.find(z => {
    const comp = computed[z.id];
    return comp && curDay >= comp.checkinDay && curDay <= comp.checkoutDay;
  });
  const activeHotel = dayRoute.activeHotel;

  const banner = document.getElementById('dayContextBanner');
  if (banner) {
    if (dayRoute.transits && dayRoute.transits.length > 0) {
      const t = dayRoute.transits[0];
      const tCalc = calculateTransitDistances(t);
      const isTuningRoad = isRoadTransitMode(t.mode, t.isNightTransit);
      const tRouteInfo = isTuningRoad ? getEffectiveDistanceAndDuration(t.id, tCalc.totalDist) : { isOsrm: false, distanceKm: tCalc.totalDist, durationMin: null };
      const modeIcon = getTransitModeIcon(t.mode);
      const durStr = tRouteInfo.durationMin ? ` (~${formatDuration(tRouteInfo.durationMin)})` : '';
      banner.className = 'p-3.5 rounded-xl border text-xs sm:text-sm bg-amber-50 dark:bg-amber-950/45 border-amber-300 dark:border-amber-800/80 text-amber-900 dark:text-amber-200 space-y-2';
      banner.innerHTML = `
        <div class="flex justify-between items-center flex-wrap gap-2">
          <div><span class="mr-2 text-base">${modeIcon}</span><strong>${esc(t.name)} :</strong> Mode : <em>${esc(t.mode || 'Voiture')}</em> • Distance transit : <span class="text-emerald-600 dark:text-emerald-400 font-mono font-bold">${tRouteInfo.isOsrm ? `🚗 ${tRouteInfo.distanceKm.toFixed(1)} km${durStr}` : `${tCalc.totalDist.toFixed(1)} km`}</span>${t.isNightTransit ? ' • <span class="text-amber-500 font-bold">🛌 Nuit à bord</span>' : ''}.</div>
          <button onclick="editTransitModal(${jsArg(t.id)})" class="bg-amber-200 dark:bg-amber-800/60 hover:bg-amber-300 dark:hover:bg-amber-700 text-amber-950 dark:text-white px-2.5 py-1 rounded-lg text-xs font-semibold"><i class="fa-solid fa-gear mr-1"></i>Configurer</button>
        </div>
        ${renderTransitEndpointsSummary(t)}
        ${t.desc ? `<div class="text-xs text-amber-900 dark:text-amber-100 bg-white/50 dark:bg-slate-900/50 p-2 rounded-lg border border-amber-200/70 dark:border-amber-800/40 whitespace-pre-line font-mono">${esc(t.desc)}</div>` : ''}
      `;
    } else if (currentZone) {
      const zoneAnchor = (!activeHotel && typeof getZoneAnchorPoint === 'function') ? getZoneAnchorPoint(currentZone.id) : null;
      banner.className = 'p-3.5 rounded-xl border text-xs sm:text-sm bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800/80 text-indigo-900 dark:text-indigo-200 flex justify-between items-center flex-wrap gap-2';
      banner.innerHTML = `<div><i class="fa-solid fa-map-pin text-indigo-600 dark:text-indigo-400 mr-2"></i>Secteur actif : <strong>${esc(currentZone.name)}</strong></div>${activeHotel ? `<span class="text-xs bg-indigo-100 dark:bg-indigo-900 px-2.5 py-1 rounded-lg text-indigo-700 dark:text-indigo-300 cursor-pointer hover:underline"${centerClickAttr(activeHotel.lat, activeHotel.lng)}><i class="fa-solid fa-hotel mr-1"></i>${esc(activeHotel.name)}</span>` : (zoneAnchor ? `<span class="text-xs bg-indigo-100 dark:bg-indigo-900 px-2.5 py-1 rounded-lg text-indigo-700 dark:text-indigo-300 cursor-pointer hover:underline"${centerClickAttr(zoneAnchor.lat, zoneAnchor.lng)}><i class="fa-solid fa-location-dot mr-1"></i>${esc(zoneAnchor.name)}</span>` : '')}`;
    } else {
      banner.className = 'p-3.5 rounded-xl border text-xs sm:text-sm bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400';
      banner.innerHTML = `<i class="fa-solid fa-circle-info mr-2"></i>Aucun secteur défini pour cette journée.`;
    }
  }

  // v2.6 : les listes deroulantes « choisir un spot / un bon plan » ont laisse la
  // place au selecteur de rattachement, qui trie par proximity et reste dans
  // l'onglet. Rien a peupler ici.

  const routeContainer = document.getElementById('dayRouteList');
  if (!routeContainer) return;
  routeContainer.innerHTML = '';

  // v2.6 : une seule liste pour la journee — les etapes des jambes du jour, puis
  // les points rattaches a la journee. Un rang, une distance, une somme.
  const tour = dayRoute.tour || [];
  const activeTransit = (dayRoute.transits && dayRoute.transits.length > 0) ? dayRoute.transits[0] : null;
  const activeTransitId = activeTransit ? activeTransit.id : '';
  const isCurrentDayRoad = activeTransit ? isRoadTransitMode(activeTransit.mode, activeTransit.isNightTransit) : true;

  if (tour.length === 0 && !dayRoute.originPoint && !activeHotel) {
    routeContainer.innerHTML = '<p class="text-xs sm:text-sm text-slate-500 italic py-2">Aucun spot ou bon plan programmé pour cette journée.</p>';
  } else {
    if (activeHotel) {
      const hotelItem = document.createElement('div');
      hotelItem.id = `card-hotel-${activeHotel.id}`;
      hotelItem.className = 'bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 rounded-xl p-3 space-y-1 text-xs sm:text-sm';
      hotelItem.innerHTML = `
        <div class="flex items-center justify-between">
          <div class="flex items-center space-x-2.5 truncate cursor-pointer hover:underline"${centerClickAttr(activeHotel.lat, activeHotel.lng)}>
            <i class="fa-solid fa-hotel text-blue-500 dark:text-blue-400 shrink-0 text-base"></i>
            <span class="text-blue-900 dark:text-blue-200 font-semibold truncate">Hébergement : ${esc(activeHotel.name)}</span>
          </div>
          <div class="flex items-center space-x-1 shrink-0">
            <button${centerClickAttr(activeHotel.lat, activeHotel.lng)} class="p-1.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition" title="Centrer"><i class="fa-solid fa-crosshairs"></i></button>
            <a href="${getGoogleMapsUrl(activeHotel.lat, activeHotel.lng)}" target="_blank" rel="noopener noreferrer" class="p-1.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition" title="Maps"><i class="fa-solid fa-map-location-dot"></i></a>
            <button onclick="editHotel(${jsArg(activeHotel.id)})" class="p-1.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition" title="Modifier"><i class="fa-solid fa-pen-to-square"></i></button>
          </div>
        </div>
        ${activeHotel.desc ? `<p class="text-xs text-blue-800 dark:text-blue-100/90 pl-6">${esc(activeHotel.desc)}</p>` : ''}
      `;
      routeContainer.appendChild(hotelItem);
    }

    if (dayRoute.originPoint && !activeHotel) {
      const originItem = document.createElement('div');
      originItem.id = `card-endpoint-${dayRoute.originPoint.id || 'dep'}`;
      originItem.className = 'bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 text-xs sm:text-sm flex justify-between items-center text-slate-600 dark:text-slate-400';
      originItem.innerHTML = `
        <span class="cursor-pointer hover:text-slate-900 dark:hover:text-white"${centerClickAttr(dayRoute.originPoint.lat, dayRoute.originPoint.lng)}><i class="fa-solid fa-house text-indigo-500 dark:text-indigo-400 mr-2"></i>Départ : <strong>${esc(dayRoute.originPoint.name || 'Hébergement / Point')}</strong></span>
        <div class="flex space-x-1">
          <button${centerClickAttr(dayRoute.originPoint.lat, dayRoute.originPoint.lng)} class="p-1.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400" title="Centrer"><i class="fa-solid fa-crosshairs"></i></button>
          <a href="${getGoogleMapsUrl(dayRoute.originPoint.lat, dayRoute.originPoint.lng)}" target="_blank" rel="noopener noreferrer" class="p-1.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400" title="Maps"><i class="fa-solid fa-map-location-dot"></i></a>
        </div>
      `;
      routeContainer.appendChild(originItem);
    }

    // v2.6 : la jambe s'identifie, elle ne liste plus ses etapes a part.
    if (activeTransit) routeContainer.appendChild(transitBannerEl(activeTransit));

    // Tournee fusionnee : une liste, une numerotation, une somme.
    const tourCtx = {
      segments: dayRoute.segmentsDistances,
      totalDist: dayRoute.totalDist,
      isRoad: isCurrentDayRoad,
      dayCid: `day_${curDay}`
    };
    tour.forEach((row, idx) => routeContainer.appendChild(tourRowEl(row, idx, tourCtx)));

    // Ajouter un point a la journee : le selecteur trie par proximite du depart.
    const addRow = document.createElement('div');
    addRow.className = 'pt-1';
    addRow.innerHTML = `
      <button onclick="openAttachPicker(dayCid(${curDay}))" class="w-full py-2 rounded-xl border border-dashed border-indigo-300 dark:border-indigo-700 text-indigo-600 dark:text-indigo-400 text-xs font-semibold hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition">
        <i class="fa-solid fa-plus mr-1.5"></i>Ajouter un point à la tournée du jour
      </button>
    `;
    routeContainer.appendChild(addRow);

    if (dayRoute.destPoint && !activeHotel) {
      const destItem = document.createElement('div');
      destItem.className = 'bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 text-xs sm:text-sm flex justify-between items-center text-slate-600 dark:text-slate-400';
      destItem.innerHTML = `
        <span class="cursor-pointer hover:text-slate-900 dark:hover:text-white"${centerClickAttr(dayRoute.destPoint.lat, dayRoute.destPoint.lng)}><i class="fa-solid fa-flag-checkered text-emerald-500 mr-2"></i>Arrivée : <strong>${esc(dayRoute.destPoint.name || 'Destination')}</strong></span>
        <div class="flex space-x-1">
          <button${centerClickAttr(dayRoute.destPoint.lat, dayRoute.destPoint.lng)} class="p-1.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400" title="Centrer"><i class="fa-solid fa-crosshairs"></i></button>
          <a href="${getGoogleMapsUrl(dayRoute.destPoint.lat, dayRoute.destPoint.lng)}" target="_blank" rel="noopener noreferrer" class="p-1.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400" title="Maps"><i class="fa-solid fa-map-location-dot"></i></a>
        </div>
      `;
      routeContainer.appendChild(destItem);
    }
  }

  const dayRouteInfo = isCurrentDayRoad ? getEffectiveDistanceAndDuration(`day_${curDay}`, dayRoute.totalDist) : { isOsrm: false, distanceKm: dayRoute.totalDist, durationMin: null };
  const dayDistEl = document.getElementById('dayRouteDistance');
  if (dayDistEl) {
    const durStr = dayRouteInfo.durationMin ? ` (~${formatDuration(dayRouteInfo.durationMin)})` : '';
    dayDistEl.innerText = dayRouteInfo.isOsrm 
      ? `🚗 ${dayRouteInfo.distanceKm.toFixed(1)} km${durStr}`
      : `${dayRouteInfo.distanceKm.toFixed(1)} km`;
  }
}

function changeDay(delta) {
  const nextDay = appState.currentSelectedDay + delta;
  const maxDays = getTotalDays();
  if (nextDay >= 0 && nextDay < maxDays) {
    appState.currentSelectedDay = nextDay;
    renderApp();
    saveToLocalStorage();
  }
}


// v2.6 : les six helpers de rattachement v1 sont supprimés — addSpotToCurrentDay,
// addBonPlanToCurrentDay, moveSpotInDay, moveTransitSpot, removeSpotFromDay,
// removeBonPlanFromDay — ainsi que les tables dailyItineraries, dailyBonsPlans et
// transitSpotOrder. Ajouter, réordonner et retirer passent tous par attach*
// (modals.js), qui n'écrit que item.attach. Aucune référence restante : les
// listes déroulantes « choisir un spot » de l'onglet Planning ont laissé place au
// sélecteur de rattachement, qui trie par proximité et ne change pas d'onglet.

function renderAllSpotsUI() {
  const validTransits = getTransits();
  const spotsContainer = document.getElementById('allSpotsList');
  const bpContainer = document.getElementById('allBonsPlansList');
  if (!spotsContainer || !bpContainer) return;

  const countBadge = document.getElementById('allSpotsCountBadge');
  const spotsBadge = document.getElementById('allSpotsBadge');
  const bpBadge = document.getElementById('allBonsPlansBadge');

  if (countBadge) countBadge.innerText = appState.spots.length + appState.bonsPlans.length;
  if (spotsBadge) spotsBadge.innerText = appState.spots.length;
  if (bpBadge) bpBadge.innerText = appState.bonsPlans.length;

  spotsContainer.innerHTML = appState.spots.length === 0 ? '<p class="text-xs sm:text-sm text-slate-500 italic">Aucun spot créé</p>' : '';
  appState.spots.forEach(s => {
    const sCid = cidOfItem(s);
    const sDay = sCid && isDayCid(sCid) ? dayFromCid(sCid) : null;
    let attachmentBadges = '';
    if (sCid && sDay === null) {
      const tObj = validTransits.find(t => t.id === sCid);
      attachmentBadges += `<span class="text-[11px] bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800/40 px-2 py-0.5 rounded-md font-medium">Transit : ${tObj ? esc(tObj.name) : esc(sCid)}</span>`;
    }

    if (sDay !== null) {
      attachmentBadges += `<span class="text-[11px] bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/40 px-2 py-0.5 rounded-md font-medium cursor-pointer hover:underline" onclick="jumpToDay(${sDay})" title="Rang ${(getContainerSequence(sCid).findIndex(r => r.id === s.id) + 1)} dans la tournée">Jour : J+${sDay}</span>`;
    }

    let nearestZoneBadge = '';
    if (!sCid) {
      attachmentBadges = '<span class="text-[11px] bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-400 px-2 py-0.5 rounded-md font-medium">Libre</span>';
      const nearest = getNearestZoneInfo(s.lat, s.lng);
      if (nearest) {
        nearestZoneBadge = `<span class="text-[11px] bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700/50 px-2 py-0.5 rounded-md font-medium flex items-center" title="Proximité à vol d'oiseau calculée"><i class="fa-solid fa-location-crosshairs mr-1 text-indigo-500 dark:text-indigo-400"></i>📍 Proche : ${esc(nearest.zoneName)} (${nearest.distanceKm.toFixed(1)} km)</span>`;
      }
    }

    const parentSpot = s.parentId ? appState.spots.find(p => p.id === s.parentId) : null;
    const subSpots = appState.spots.filter(child => child.parentId === s.id);
    const spotImage = safeDataImg(s.imageBase64);

    let assignmentSelectOptions = '<option value="">-- Rattacher... --</option>';
    validTransits.forEach(t => {
      const isSelected = sCid === t.id ? 'selected' : '';
      assignmentSelectOptions += `<option value="transit:${esc(t.id)}" ${isSelected}>Transit: ${esc(t.name)}</option>`;
    });
    const totalDays = getTotalDays();
    for (let d = 0; d < totalDays; d++) {
      const isSelected = sDay === d ? 'selected' : '';
      const contextDesc = getDayContextDescription(d);
      assignmentSelectOptions += `<option value="day:${d}" ${isSelected}>Jour J+${d} (${deltaToDateStr(d)}) - ${esc(contextDesc)}</option>`;
    }

    const el = document.createElement('div');
    el.id = `card-spot-${s.id}`;
    el.className = `bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex flex-col space-y-2.5 text-xs sm:text-sm shadow-sm ${s.parentId ? 'ml-4 border-l-4 border-l-indigo-500' : ''}`;
    el.innerHTML = `
      <div class="flex items-center justify-between">
        <div class="flex items-center space-x-2.5 truncate">
          <i class="fa-solid ${s.parentId ? 'fa-turn-up rotate-90 text-indigo-500 dark:text-indigo-400' : 'fa-location-dot text-emerald-500 dark:text-emerald-400'} shrink-0 cursor-pointer hover:scale-125 transition"${centerClickAttr(s.lat, s.lng)} title="Centrer sur la carte"></i>
          <div class="truncate cursor-pointer hover:underline"${centerClickAttr(s.lat, s.lng)}>
            <span class="text-slate-900 dark:text-white font-bold truncate block">${esc(s.name)}</span>
            ${parentSpot ? `<span class="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium block">↳ Sous-spot de : ${esc(parentSpot.name)}</span>` : ''}
          </div>
        </div>
        <div class="flex items-center space-x-1 flex-wrap">${nearestZoneBadge} ${attachmentBadges}</div>
      </div>
      ${s.desc ? `<p class="text-xs text-slate-600 dark:text-slate-400">${esc(s.desc)}</p>` : ''}
      ${listedUrlLine(s.url)}
      ${subSpots.length > 0 ? `<div class="text-[11px] bg-slate-100 dark:bg-slate-900 p-2 rounded-lg text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800"><strong>Sous-spots associés (${subSpots.length}) :</strong> ${subSpots.map(sb => esc(sb.name)).join(', ')}</div>` : ''}
      ${spotImage ? `<div><img src="${esc(spotImage)}" class="w-32 h-24 object-cover rounded-xl border border-slate-200 dark:border-slate-700"></div>` : ''}
      <div class="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800 gap-2 flex-wrap">
        <div class="flex items-center space-x-1.5">
          <button${centerClickAttr(s.lat, s.lng)} class="p-2 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-emerald-600 dark:hover:text-emerald-400 rounded-xl transition" title="Centrer sur la carte"><i class="fa-solid fa-crosshairs"></i></button>
          <a href="${getGoogleMapsUrl(s.lat, s.lng)}" target="_blank" rel="noopener noreferrer" class="p-2 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-emerald-600 dark:hover:text-emerald-400 rounded-xl transition" title="Ouvrir dans Google Maps"><i class="fa-solid fa-map-location-dot"></i></a>
          <button onclick="editSpot(${jsArg(s.id)})" class="p-2 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-indigo-600 dark:text-indigo-400 rounded-xl transition" title="Éditer le spot"><i class="fa-solid fa-pen-to-square"></i></button>
          <button onclick="createSubSpot(${jsArg(s.id)})" class="p-2 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-amber-600 dark:text-amber-400 rounded-xl transition text-xs font-semibold" title="Ajouter un sous-spot"><i class="fa-solid fa-folder-plus mr-1"></i>+ Sous-spot</button>
          <button onclick="deleteSpot(${jsArg(s.id)})" class="p-2 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-red-600 dark:text-red-400 rounded-xl transition" title="Supprimer définitivement"><i class="fa-solid fa-trash-can"></i></button>
        </div>
        <select onchange="universalAssignSpot(${jsArg(s.id)}, this.value)" class="bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 rounded-xl px-2.5 py-2 focus:outline-none focus:border-indigo-500 font-medium">
          ${assignmentSelectOptions}
        </select>
      </div>
    `;
    spotsContainer.appendChild(el);
  });

  bpContainer.innerHTML = appState.bonsPlans.length === 0 ? '<p class="text-xs sm:text-sm text-slate-500 italic">Aucun bon plan créé</p>' : '';
  appState.bonsPlans.forEach(bp => {
    const bpCid = cidOfItem(bp);
    const bpDay = bpCid && isDayCid(bpCid) ? dayFromCid(bpCid) : null;
    let bpAttachmentLabel = '<span class="text-[11px] bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-400 px-2 py-0.5 rounded-md font-medium">Libre</span>';
    let nearestZoneBadge = '';

    if (bpCid && bpDay === null) {
      const tObj = validTransits.find(t => t.id === bpCid);
      bpAttachmentLabel = `<span class="text-[11px] bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800/40 px-2 py-0.5 rounded-md font-medium">Transit : ${tObj ? esc(tObj.name) : esc(bpCid)}</span>`;
    } else if (bpDay !== null) {
      bpAttachmentLabel = `<span class="text-[11px] bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/40 px-2 py-0.5 rounded-md font-medium cursor-pointer hover:underline" onclick="jumpToDay(${bpDay})" title="Rang ${(getContainerSequence(bpCid).findIndex(r => r.id === bp.id) + 1)} dans la tournée">Jour : J+${bpDay}</span>`;
    } else {
      const nearest = getNearestZoneInfo(bp.lat, bp.lng);
      if (nearest) {
        nearestZoneBadge = `<span class="text-[11px] bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700/50 px-2 py-0.5 rounded-md font-medium flex items-center" title="Proximité à vol d'oiseau calculée"><i class="fa-solid fa-location-crosshairs mr-1 text-indigo-500 dark:text-indigo-400"></i>📍 Proche : ${esc(nearest.zoneName)} (${nearest.distanceKm.toFixed(1)} km)</span>`;
      }
    }

    let bpAssignmentOptions = '<option value="">-- Rattacher... --</option>';
    validTransits.forEach(t => {
      const isSelected = bpCid === t.id ? 'selected' : '';
      bpAssignmentOptions += `<option value="transit:${esc(t.id)}" ${isSelected}>Transit: ${esc(t.name)}</option>`;
    });
    const totalDays = getTotalDays();
    for (let d = 0; d < totalDays; d++) {
      const isSelected = bpDay === d ? 'selected' : '';
      const contextDesc = getDayContextDescription(d);
      bpAssignmentOptions += `<option value="day:${d}" ${isSelected}>Jour J+${d} (${deltaToDateStr(d)}) - ${esc(contextDesc)}</option>`;
    }

    const el = document.createElement('div');
    el.id = `card-bonplan-${bp.id}`;
    el.className = 'bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex flex-col space-y-2.5 text-xs sm:text-sm shadow-sm';
    el.innerHTML = `
      <div class="flex items-center justify-between">
        <div class="flex items-center space-x-2.5 truncate">
          <i class="fa-solid fa-lightbulb text-amber-500 dark:text-amber-400 shrink-0 cursor-pointer hover:scale-125 transition"${centerClickAttr(bp.lat, bp.lng)} title="Centrer sur la carte"></i>
          <span class="text-slate-900 dark:text-white font-bold truncate cursor-pointer hover:underline"${centerClickAttr(bp.lat, bp.lng)}>${esc(bp.title)} <span class="text-xs text-amber-600 dark:text-amber-400 font-normal">(${esc(bp.category)})</span></span>
        </div>
        <div class="flex items-center space-x-1 flex-wrap">${nearestZoneBadge} ${bpAttachmentLabel}</div>
      </div>
      ${bp.desc ? `<p class="text-xs text-slate-600 dark:text-slate-400">${esc(bp.desc)}</p>` : ''}
      ${listedUrlLine(bp.url)}
      <div class="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800 gap-2 flex-wrap">
        <div class="flex items-center space-x-1.5">
          <button${centerClickAttr(bp.lat, bp.lng)} class="p-2 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-emerald-600 dark:text-emerald-400 rounded-xl transition" title="Centrer sur la carte"><i class="fa-solid fa-crosshairs"></i></button>
          <a href="${getGoogleMapsUrl(bp.lat, bp.lng)}" target="_blank" class="p-2 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-emerald-600 dark:text-emerald-400 rounded-xl transition" title="Ouvrir dans Google Maps"><i class="fa-solid fa-map-location-dot"></i></a>
          <button onclick="editBonPlan(${jsArg(bp.id)})" class="p-2 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-indigo-600 dark:text-indigo-400 rounded-xl transition" title="Éditer"><i class="fa-solid fa-pen-to-square"></i></button>
          <button onclick="deleteBonPlan(${jsArg(bp.id)})" class="p-2 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-red-600 dark:text-red-400 rounded-xl transition" title="Supprimer"><i class="fa-solid fa-trash-can"></i></button>
        </div>
        <select onchange="universalAssignBonPlan(${jsArg(bp.id)}, this.value)" class="bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 rounded-xl px-2.5 py-2 focus:outline-none focus:border-indigo-500 font-medium">
          ${bpAssignmentOptions}
        </select>
      </div>
    `;
    bpContainer.appendChild(el);
  });
}

/**
 * Anomalies de cohérence : les trois règles historiques du panneau, plus les classes du
 * moteur `scanCoherenceIssues` (constat A24 — orphelins, rattachements hors plage de jours,
 * étapes hors de leur trajet). Chaque ligne porte au moins une action corrective (EF-Q-04).
 * Un point libre n'est JAMAIS une anomalie : le réservoir est un état voulu (§7.5-2).
 * Les libellés sont posés en `innerText` par le rendu : aucune donnée du voyage ne passe
 * par `innerHTML` (constat A1 reste clos).
 */
function coherenceAlerts() {
  const alerts = [];
  const computed = getZoneComputedDates();
  
  appState.zones.forEach(zone => {
    const zoneHotels = appState.hotels.filter(h => h.zoneId === zone.id);
    const comp = computed[zone.id];
    const isCoveredByNightTransit = comp && comp.nightTransitConsumed > 0;

    if (zoneHotels.length === 0) {
      if (!isCoveredByNightTransit) {
        alerts.push({
          type: 'danger',
          key: 'zone-' + zone.id,
          text: `⚠️ La zone "${zone.name}" n'a aucun hébergement rattaché.`,
          actions: [{ key: 'zone', label: 'Ouvrir le secteur', run: () => openZoneModal(zone.id) }]
        });
      }
    } else if (comp) {
      const hotel = zoneHotels[0];
      const radius = hotel.radiusKm !== undefined ? hotel.radiusKm : 50;
      const effectiveCheckout = comp.checkinDay + comp.nights;
      
      for (let d = comp.checkinDay; d < effectiveCheckout; d++) {
        const daySpots = getDayTour(d).filter(r => r.kind === ATTACH_KIND.DAY && r.itemType === ITEM_TYPE.SPOT).map(r => r.item);
        daySpots.forEach(s => {
          const dist = haversineDistanceKm(hotel.lat, hotel.lng, s.lat, s.lng);
          if (dist > radius) {
            alerts.push({ 
              type: 'warning', 
              text: `⚠️ Le spot "${s.name}" (Jour J+${d}) est situé à ${dist.toFixed(1)} km de l'hébergement "${hotel.name}" (supérieur au rayon de confort de ${radius} km).`,
              key: 'radius-' + s.id,
              actions: [{ key: 'picker', label: 'Choisir un autre conteneur',
                          run: () => openAttachPicker(dayCid(d), ITEM_TYPE.SPOT, s.id) }] 
            });
          }
        });
      }
    }
  });

  const totalDays = getTotalDays();
  const transits = getTransits();
  for (let d = 0; d < totalDays; d++) {
    // v2.6 : une journee est occupee des qu'une etape y passe, jambe ou journee.
    const dayTour = getDayTour(d);
    const hasNightTransit = transits.some(t => t.day === d && t.isNightTransit);

    if (dayTour.length === 0 && !hasNightTransit) {
      const dateStr = deltaToDateStr(d);
      alerts.push({
        type: 'info',
        key: 'empty-' + d,
        text: `ℹ️ Jour J+${d} (${dateStr}) : Aucun spot n'est actuellement rattaché à cette journée (journée libre ou de repos).`,
        actions: [{ key: 'day', label: 'Ouvrir ce jour',
                    run: () => { appState.currentSelectedDay = d; renderApp(); } }]
      });
    }
  }

  coherenceEngineAlerts(alerts, totalDays);
  return alerts;
}

/**
 * Constat A24 : le moteur `scanCoherenceIssues` produisait trois classes d'anomalies
 * qu'aucun écran ne consommait. Elles entrent ici, chacune avec sa réparation en un clic
 * (EF-Q-03 : entité + contexte + cause ; EF-Q-04 : action obligatoire).
 */
function coherenceEngineAlerts(alerts, totalDays) {
  const issues = scanCoherenceIssues(appState);

  issues.orphans.forEach(o => {
    const item = findItem(o.itemType, o.id);
    const best = item ? nearestLegForItem(item) : null;
    const actions = best
      ? [{ key: 'repair', label: `Rattacher au trajet le plus proche (« ${getContainerLabel(best.transit.id)} »)`,
           run: () => attachRepairNearest(o.itemType, o.id) },
         { key: 'picker', label: 'Choisir un trajet', run: () => openAttachPicker(best.transit.id, o.itemType, o.id) }]
      : [{ key: 'picker', label: 'Choisir un conteneur', run: () => openAttachPicker(null, o.itemType, o.id) }];
    actions.push({ key: 'locate', label: 'Voir le point', run: () => locateAndHighlightItem(o.itemType, o.id) });

    alerts.push({
      type: 'danger',
      key: 'orphan-' + o.id,
      text: `⚠️ « ${o.name} » est rattaché à un trajet supprimé : aucune étape ne le dessert plus.`,
      actions
    });
  });

  issues.outOfRange.forEach(o => {
    const lastDay = Math.max(0, totalDays - 1);
    alerts.push({
      type: 'danger',
      key: 'range-' + o.id,
      text: `⚠️ « ${o.name} » est rattaché au jour J+${o.day}, hors du voyage qui compte ${totalDays} journée(s).`,
      actions: [
        { key: 'bring', label: `Ramener au jour J+${lastDay}`,
          run: () => applyAttachment(o.itemType, o.id, dayCid(lastDay), 'ramené dans la plage du voyage') },
        { key: 'detach', label: 'Rendre libre', run: () => attachDetach(o.itemType, o.id) }
      ]
    });
  });

  issues.offTrack.forEach(o => {
    const item = findItem(o.itemType, o.id);
    const best = item ? nearestLegForItem(item) : null;
    const actions = [];
    if (best && String(best.transit.id) !== String(o.cid)) {
      actions.push({ key: 'repair', label: `Rattacher au trajet le plus proche (« ${getContainerLabel(best.transit.id)} »)`,
                     run: () => attachRepairNearest(o.itemType, o.id) });
    }
    actions.push({ key: 'picker', label: 'Choisir un autre conteneur', run: () => openAttachPicker(o.cid, o.itemType, o.id) });
    actions.push({ key: 'locate', label: 'Voir le point', run: () => locateAndHighlightItem(o.itemType, o.id) });

    alerts.push({
      type: 'warning',
      key: 'offtrack-' + o.id,
      text: `⚠️ « ${o.name} » est à ${o.distanceKm.toFixed(1)} km du tracé de son trajet (au-delà de ${COHERENCE.LEG_OFF_TRACK_KM} km).`,
      actions
    });
  });
}

function coherenceRowClass(type) {
  if (type === 'danger') {
    return 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200';
  }
  if (type === 'info') {
    return 'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800/60 text-sky-900 dark:text-sky-200';
  }
  return 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200';
}

/** Identifiant d'ancre stable (testable, sans index de tableau) : alpha-numérique seulement. */
function coherenceSlug(value) {
  return String(value == null ? '' : value).replace(/[^A-Za-z0-9_-]+/g, '-');
}

function checkCoherence() {
  const alerts = coherenceAlerts();

  const badge = document.getElementById('alertBadge');
  if (badge) {
    if (alerts.length > 0) { badge.innerText = alerts.length; badge.classList.remove('hidden'); }
    else { badge.classList.add('hidden'); }
  }

  const container = document.getElementById('coherenceList');
  if (!container) return;
  container.innerHTML = '';

  if (alerts.length === 0) {
    const none = document.createElement('p');
    none.className = 'text-emerald-600 dark:text-emerald-400 text-sm';
    none.innerText = '✅ Aucune anomalie détectée !';
    container.appendChild(none);
    return;
  }

  alerts.forEach(a => {
    const row = document.createElement('div');
    row.className = `p-3 rounded-xl border text-sm ${coherenceRowClass(a.type)}`;
    const label = document.createElement('p');
    label.innerText = a.text;
    row.appendChild(label);

    const actions = a.actions || [];
    if (actions.length) {
      const bar = document.createElement('div');
      bar.className = 'mt-2 flex flex-wrap gap-2';
      actions.forEach(action => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = `coherence-${coherenceSlug(a.key)}-${coherenceSlug(action.key)}`;
        btn.className = 'px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-current/30 '
          + 'bg-white/70 dark:bg-slate-900/40 hover:bg-white dark:hover:bg-slate-800';
        btn.innerText = action.label;
        btn.addEventListener('click', () => action.run());
        bar.appendChild(btn);
      });
      row.appendChild(bar);
    }
    container.appendChild(row);
  });
}

async function enrichTripWithOsrmRoutes() {
  if (typeof initRouteCache === 'function') initRouteCache();
  const totalDays = getTotalDays();
  
  const transits = getTransits();
  for (const t of transits) {
    if (!isRoadTransitMode(t.mode, t.isNightTransit)) continue;

    const tCalc = calculateTransitDistances(t);
    const points = [];
    if (tCalc.originPoint) points.push(tCalc.originPoint);
    tCalc.transitSpots.forEach(s => points.push(s));
    if (tCalc.destPoint) points.push(tCalc.destPoint);

    if (points.length >= 2 && typeof fetchOsrmRoute === 'function') {
      const osrmRoutes = await fetchOsrmRoute(points, t.mode);
      if (osrmRoutes) {
        appState.routeCache[t.id] = osrmRoutes;
      }
    }
  }

  for (let d = 0; d < totalDays; d++) {
    const transitsForDay = transits.filter(t => t.day === d);
    const dayTransit = transitsForDay.length > 0 ? transitsForDay[0] : null;
    if (dayTransit && !isRoadTransitMode(dayTransit.mode, dayTransit.isNightTransit)) continue;

    const dayRoute = calculateDayRoute(d);
    let points = [];
    if (dayRoute.originPoint) points.push(dayRoute.originPoint);
    // v2.6 : la journee n'a qu'une sequence — les etapes de jambe, puis les
    // points de journee — donc la route OSRM suit exactement l'affichage.
    (dayRoute.tour || []).forEach(row => points.push(row.item));
    if (dayRoute.destPoint) points.push(dayRoute.destPoint);

    if (points.length >= 2 && typeof fetchOsrmRoute === 'function') {
      const osrmRoutes = await fetchOsrmRoute(points, 'Voiture');
      if (osrmRoutes) {
        appState.routeCache[`day_${d}`] = osrmRoutes;
      }
    }
  }
}

async function generateRoadbookContent() {
  await enrichTripWithOsrmRoutes();
  const roadbookPrintArea = document.getElementById('roadbookPrintArea');
  if (!roadbookPrintArea) return;
  const computedDates = getZoneComputedDates();
  const totalTripDist = calculateTotalTripDistance();
  const totalDays = getTotalDays();
  const j0DateStr = appState.pivotDate ? new Date(appState.pivotDate).toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : 'Non définie';

  // Gabarit entier lavé : toute donnée issue de l'état (donc d'un `.pvi` importé)
  // passe par esc(), safeColor(), roadbookUrlLine() ou roadbookImageBlock() avant
  // d'atteindre l'unique affectation `innerHTML` de la fin de fonction.
  let html = `
    <div class="border-b-2 border-slate-900 pb-6 mb-8 avoid-break">
      <div class="flex justify-between items-start">
        <div>
          <span class="text-xs font-bold uppercase tracking-widest text-indigo-600">Carnet de Voyage / Roadbook</span>
          <h1 class="text-4xl font-extrabold text-slate-900 mt-1">${esc(appState.name || 'Mon Voyage')}</h1>
          <p class="text-slate-600 mt-2 text-sm">Feuille de route, itinéraire quotidien et informations pratiques.</p>
        </div>
        <div class="text-right text-sm text-slate-600">
          <p><span class="font-semibold text-slate-900">Départ :</span> ${esc(appState.departurePoint.name)}</p>
          <p><span class="font-semibold text-slate-900">Arrivée :</span> ${esc(appState.arrivalPoint.name)}</p>
          <p><span class="font-semibold text-slate-900">Date (J0) :</span> ${j0DateStr}</p>
          <p><span class="font-semibold text-slate-900">Durée / Distance :</span> ${totalDays} jours • <strong class="text-indigo-600">${totalTripDist.toFixed(1)} km</strong></p>
        </div>
      </div>
    </div>

    <div class="bg-slate-50 p-5 rounded-xl border border-slate-200 mb-8 avoid-break">
      <h2 class="text-lg font-bold text-slate-800 mb-3 flex items-center"><i class="fas fa-map-signs mr-2 text-indigo-600"></i> Récapitulatif des Secteurs & Hébergements</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
  `;

  appState.zones.forEach(zone => {
    const comp = computedDates[zone.id] || { checkinDay: 0, checkoutDay: 0, nights: 0, nightTransitConsumed: 0 };
    const checkinDate = deltaToDateStr(comp.checkinDay);
    const checkoutDate = deltaToDateStr(comp.checkoutDay);
    const zoneHotels = appState.hotels.filter(h => h.zoneId === zone.id);
    const zoneAnchor = (zoneHotels.length === 0 && typeof getZoneAnchorPoint === 'function') ? getZoneAnchorPoint(zone.id) : null;
    const zoneDist = calculateZoneTotalDistance(zone);
    const zoneColor = safeColor(zone.color, '#6366f1');
    const nightSummary = comp.nightTransitConsumed > 0
      ? `${comp.nights} nuit(s) hôtel + ${comp.nightTransitConsumed} nuit(s) transport`
      : `${comp.nights} nuit(s)`;

    html += `
      <div class="p-3 bg-white rounded-lg border border-slate-200 flex flex-col justify-between" style="border-left: 4px solid ${zoneColor}">
        <div class="flex justify-between items-start">
          <div>
            <span class="font-bold text-slate-800 block">${esc(zone.name)}</span>
            ${zone.desc ? `<p class="text-xs text-slate-500 mt-0.5">${esc(zone.desc)}</p>` : ''}
            <span class="text-xs text-slate-500">J+${comp.checkinDay} ➔ J+${comp.checkoutDay} (${nightSummary} • ${checkinDate} à ${checkoutDate})</span>
            <span class="text-xs font-mono font-bold text-emerald-600 block mt-1">Distance secteur (local) : ${zoneDist.toFixed(1)} km</span>
          </div>
        </div>
        ${zoneHotels.length > 0 ? `
          <div class="mt-2 pt-2 border-t border-slate-100 text-xs text-blue-950 space-y-1">
            <div><i class="fas fa-hotel mr-1 text-blue-600"></i> <strong>Hébergement(s) :</strong> ${zoneHotels.map(h => esc(h.name) + (h.desc ? ` (${esc(h.desc)})` : '')).join(', ')}</div>
            ${zoneHotels.map(h => roadbookUrlLine(h.url)).join('')}
          </div>
        ` : (comp.nightTransitConsumed > 0
          ? `<div class="mt-2 text-xs text-amber-700 font-medium">🛌 Nuit(s) assurée(s) en transport de nuit${zoneAnchor ? ` • Point d'ancrage : ${esc(zoneAnchor.name)}` : ''}</div>`
          : '<div class="mt-2 text-xs text-amber-600 italic">⚠️ Aucun hébergement configuré (0 nuit)</div>')}
      </div>
    `;
  });

  html += `</div></div><div class="page-break"></div><div class="space-y-6"><h2 class="text-2xl font-bold text-slate-900 border-b pb-2">Programme Calendrier Jour par Jour</h2>`;

  for (let day = 0; day < totalDays; day++) {
    const dateStr = deltaToDateStr(day);
    const currentZone = appState.zones.find(z => { const comp = computedDates[z.id]; return comp && day >= comp.checkinDay && day <= comp.checkoutDay; });
    const dayRoute = calculateDayRoute(day);
    const activeHotel = dayRoute.activeHotel;

    const transitsForDay = getTransits().filter(t => t.day === day);
    const activeTForDay = transitsForDay.length > 0 ? transitsForDay[0] : null;
    const isDayRoad = activeTForDay ? isRoadTransitMode(activeTForDay.mode, activeTForDay.isNightTransit) : true;
    const dayRouteInfo = isDayRoad ? getEffectiveDistanceAndDuration(`day_${day}`, dayRoute.totalDist) : { isOsrm: false, distanceKm: dayRoute.totalDist, durationMin: null };

    // v2.6 : le roadbook suit la meme tournee fusionnee que l'onglet Planning.
    const tour = dayRoute.tour || [];
    const daySpots = tour.filter(r => r.itemType === ITEM_TYPE.SPOT).map(r => r.item);
    const dayBonsPlans = tour.filter(r => r.itemType === ITEM_TYPE.BONPLAN).map(r => r.item);

    const durText = dayRouteInfo.durationMin ? ` (~${formatDuration(dayRouteInfo.durationMin)})` : '';
    // couleur du pastillage : la valeur affichée et la valeur mesurée pour le
    // contraste doivent être la même, sinon le texte clair sur clair revient.
    const dayZoneColor = safeColor(currentZone && currentZone.color, '#6366f1');
    const dayZoneText = (typeof readableTextColor === 'function') ? readableTextColor(dayZoneColor) : '#ffffff';

    html += `
      <div class="avoid-break border border-slate-200 rounded-xl p-4 bg-white shadow-sm space-y-3">
        <div class="flex justify-between items-center border-b pb-2">
          <div>
            <span class="text-xs font-bold text-indigo-600 uppercase tracking-wider">Jour J+${day}</span>
            <h3 class="text-lg font-bold text-slate-900">${dateStr}</h3>
          </div>
          <div class="text-right flex items-center space-x-2">
            <span class="text-xs font-mono font-bold bg-emerald-100 text-emerald-800 px-2 py-1 rounded">
              Total jour : ${dayRouteInfo.isOsrm ? '🚗 ' : ''}${dayRouteInfo.distanceKm.toFixed(1)} km${durText}
            </span>
            ${currentZone ? `<span class="inline-block px-2.5 py-1 rounded text-xs font-bold" style="background-color: ${dayZoneColor}; color: ${dayZoneText}">${esc(currentZone.name)}</span>` : '<span class="text-xs bg-slate-200 text-slate-700 px-2 py-1 rounded">Sans zone</span>'}
          </div>
        </div>
    `;

    if (dayRoute.transits && dayRoute.transits.length > 0) {
      const t = dayRoute.transits[0];
      const tCalc = calculateTransitDistances(t);
      const isTRoad = isRoadTransitMode(t.mode, t.isNightTransit);
      const tRouteInfo = isTRoad ? getEffectiveDistanceAndDuration(t.id, tCalc.totalDist) : { isOsrm: false, distanceKm: tCalc.totalDist, durationMin: null };
      const modeIcon = getTransitModeIcon(t.mode);
      const tDurStr = tRouteInfo.durationMin ? ` (~${formatDuration(tRouteInfo.durationMin)})` : '';
      html += `<div class="bg-amber-50 border border-amber-200 p-2.5 rounded-lg text-xs text-amber-900 flex flex-col space-y-1">
        <div class="flex items-center justify-between">
          <div><span class="mr-2 text-sm">${modeIcon}</span><strong>${esc(t.name)} :</strong> Mode : <em>${esc(t.mode || 'Voiture')}</em>${t.isNightTransit ? ` • <strong>🛌 Nuit à bord (${esc(t.nightCount || 1)} nuit(s))</strong>` : ''}.</div>
          <span class="font-mono font-bold text-emerald-700">${tRouteInfo.isOsrm ? `🚗 ${tRouteInfo.distanceKm.toFixed(1)} km${tDurStr}` : `+${tCalc.totalDist.toFixed(1)} km`}</span>
        </div>
        ${(tCalc.originPoint || tCalc.destPoint) ? `<div class="text-[11px] text-amber-800 flex flex-wrap gap-x-4">
          ${tCalc.originPoint ? `<span><strong>De :</strong> ${esc(tCalc.originPoint.name)}</span>` : ''}
          ${tCalc.destPoint ? `<span><strong>À :</strong> ${esc(tCalc.destPoint.name)}</span>` : ''}
        </div>` : ''}
        ${t.desc ? `<div class="text-amber-800 whitespace-pre-line font-mono text-[11px] pt-1 border-t border-amber-200/70">${esc(t.desc)}</div>` : ''}
      </div>`;
    }

    if (activeHotel) {
      html += `<div class="bg-blue-50/70 border border-blue-200 p-2.5 rounded-lg text-xs text-blue-900 flex flex-col space-y-1"><div class="flex justify-between items-center"><span><i class="fas fa-hotel mr-1.5 text-blue-600"></i><strong>Hébergement actif :</strong> ${esc(activeHotel.name)}</span><span class="text-[10px] text-blue-700 bg-blue-100 px-2 py-0.5 rounded">Rayon: ${esc(activeHotel.radiusKm || 50)} km</span></div>${activeHotel.desc ? `<div class="text-blue-800 italic">${esc(activeHotel.desc)}</div>` : ''}${roadbookUrlLine(activeHotel.url)}</div>`;
    }

    html += `<div class="space-y-1.5"><h4 class="text-xs font-bold text-slate-500 uppercase">Tournée du jour</h4>`;
    if (daySpots.length === 0) {
      html += `<p class="text-xs text-slate-400 italic">Aucun spot programmé pour cette journée.</p>`;
    } else {
      html += `<div class="grid grid-cols-1 md:grid-cols-2 gap-2">`;
      tour.forEach((row, idx) => {
        if (row.itemType !== ITEM_TYPE.SPOT) return;
        const s = row.item;
        const isTransitSpot = row.kind === ATTACH_KIND.TRANSIT;
        const segDist = dayRoute.segmentsDistances[idx] !== undefined ? dayRoute.segmentsDistances[idx] : 0;
        const parentSpot = s.parentId ? appState.spots.find(p => p.id === s.parentId) : null;

        let segDisplay = `+${segDist.toFixed(1)} km`;
        if (isDayRoad) {
          const segData = getSegmentOsrmData(`day_${day}`, idx, segDist, dayRoute.totalDist);
          const durFormatted = formatDuration(segData.durationMin);
          segDisplay = segData.isOsrm 
            ? `+${segData.distanceKm.toFixed(1)} km${durFormatted ? ` (~${durFormatted})` : ''}`
            : `+${segDist.toFixed(1)} km`;
        }

        html += `
          <div class="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
            <div class="font-bold text-slate-800 flex items-center justify-between">
              <span class="flex items-center"><span class="w-4 h-4 rounded-full ${isTransitSpot ? 'bg-amber-600' : 'bg-emerald-600'} text-white text-[10px] flex items-center justify-center mr-1.5 font-mono">${idx + 1}</span>${esc(s.name)} ${isTransitSpot ? '(étape de jambe)' : ''}</span>
              <span class="text-[10px] text-emerald-600 font-mono">${segDisplay}</span>
            </div>
            ${parentSpot ? `<div class="text-[10px] text-indigo-600 font-medium">↳ Sous-spot de : ${esc(parentSpot.name)}</div>` : ''}
            ${s.desc ? `<p class="text-slate-600">${esc(s.desc)}</p>` : ''}
            ${roadbookUrlLine(s.url)}
            ${roadbookImageBlock(s.imageBase64)}
          </div>
        `;
      });
      html += `</div>`;
    }
    html += `</div>`;

    if (dayBonsPlans.length > 0) {
      html += `<div class="space-y-1.5 pt-2"><h4 class="text-xs font-bold text-amber-600 uppercase">Bons Plans du jour</h4><div class="grid grid-cols-1 md:grid-cols-2 gap-2">`;
      dayBonsPlans.forEach(bp => {
        html += `
          <div class="p-2.5 bg-amber-50 rounded-lg border border-amber-200 text-xs space-y-1">
            <div class="font-bold text-amber-950 flex justify-between">
              <span><i class="fas fa-lightbulb text-amber-600 mr-1.5"></i>${esc(bp.title)}</span>
              <span class="text-[10px] bg-amber-200 px-1.5 py-0.5 rounded text-amber-900">${esc(bp.category)}</span>
            </div>
            ${bp.desc ? `<p class="text-amber-900">${esc(bp.desc)}</p>` : ''}
            ${roadbookUrlLine(bp.url)}
          </div>
        `;
      });
      html += `</div></div>`;
    }
    html += `</div>`;
  }

  html += `</div><div class="page-break"></div><div class="space-y-6 pt-4"><div class="border-b pb-3"><h2 class="text-2xl font-bold text-slate-900 flex items-center"><i class="fas fa-compass text-amber-500 mr-3"></i> Répertoire Global</h2></div>`;

  if (appState.spots.length === 0 && appState.bonsPlans.length === 0) {
    html += `<p class="text-sm text-slate-400 italic">Aucun élément enregistré.</p>`;
  } else {
    if (appState.spots.length > 0) {
      html += `<div class="avoid-break space-y-3"><h3 class="text-lg font-bold text-slate-800 border-l-4 border-emerald-500 pl-2">Tous les Spots</h3><div class="grid grid-cols-1 md:grid-cols-2 gap-3">`;
      appState.spots.forEach(s => {
        const parentSpot = s.parentId ? appState.spots.find(p => p.id === s.parentId) : null;
        html += `
          <div class="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
            <h4 class="font-bold text-slate-800"><i class="fas fa-location-dot text-emerald-600 mr-1.5"></i>${esc(s.name)}</h4>
            ${parentSpot ? `<div class="text-[10px] text-indigo-600 font-medium">↳ Sous-spot de : ${esc(parentSpot.name)}</div>` : ''}
            ${s.desc ? `<p class="text-slate-600">${esc(s.desc)}</p>` : ''}
            ${roadbookUrlLine(s.url)}
            ${roadbookImageBlock(s.imageBase64)}
          </div>
        `;
      });
      html += `</div></div>`;
    }

    if (appState.bonsPlans.length > 0) {
      html += `<div class="avoid-break space-y-3 pt-4"><h3 class="text-lg font-bold text-slate-800 border-l-4 border-amber-500 pl-2">Tous les Bons Plans</h3><div class="grid grid-cols-1 md:grid-cols-2 gap-3">`;
      appState.bonsPlans.forEach(bp => {
        html += `
          <div class="p-3 bg-amber-50/70 rounded-lg border border-amber-200 text-xs space-y-1">
            <div class="font-bold text-amber-900 flex justify-between">
              <span><i class="fas fa-lightbulb text-amber-600 mr-1.5"></i>${esc(bp.title)}</span>
              <span class="text-[10px] bg-amber-200/60 px-1.5 py-0.5 rounded text-amber-800 font-medium">${esc(bp.category)}</span>
            </div>
            ${bp.desc ? `<p class="text-amber-800">${esc(bp.desc)}</p>` : ''}
            ${roadbookUrlLine(bp.url)}
          </div>
        `;
      });
      html += `</div></div>`;
    }
  }

  html += `</div>`;
  roadbookPrintArea.innerHTML = html;
}

function locateAndHighlightItem(type, id) {
  if (map) map.closePopup();

  // v2.6 : un point n'a qu'un conteneur. Si c'est une journee, on y va ; sinon
  // on reste dans la banque (l'etape de jambe se voit depuis le trajet concerné).
  let targetDay = null;

  if (type === 'spot' || type === 'bonplan') {
    const item = findItem(type, id);
    const cid = cidOfItem(item);
    if (cid && isDayCid(cid)) targetDay = dayFromCid(cid);

    if (targetDay !== null) {
      appState.currentSelectedDay = targetDay;
      switchLeftTab('planning');
    } else {
      switchLeftTab('allspots');
    }
  } else {
    switchLeftTab('structure');
  }

  setTimeout(() => {
    let cardId = '';
    if (type === 'spot') cardId = `card-spot-${id}`;
    else if (type === 'hotel') cardId = `card-hotel-${id}`;
    else if (type === 'bonplan') cardId = `card-bonplan-${id}`;
    else if (type === 'endpoint') cardId = `card-endpoint-${id}`;

    const card = document.getElementById(cardId);
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card.classList.add('ring-4', 'ring-indigo-500', 'transition-all', 'duration-500');
      setTimeout(() => {
        card.classList.remove('ring-4', 'ring-indigo-500');
      }, 2000);
    }
  }, 100);
}

/* ==========================================================================
   ROADBOOK — lignes réutilisables du gabarit imprimé (constat A1, vague 1)

   Le roadbook est le seul rendu qui doit rester une chaîne HTML : il est copié
   tel quel dans une fenêtre d'impression. Ces deux fabricants concentrent les
   décisions de lavage (protocole d'URL, image embarquée) pour que les six points
   d'appel n'aient pas à les rejouer chacun leur tour.
   ========================================================================== */

/** Lien du roadbook : cliquable si le protocole est admis, sinon texte signalant le refus. */
function roadbookUrlLine(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  const safe = safeHref(raw);
  if (!safe) {
    return '<div class="text-[10px] text-slate-400 italic"><i class="fas fa-link-slash mr-1"></i>'
         + 'lien masqué (protocole non autorisé) : ' + esc(raw) + '</div>';
  }
  return '<div><a href="' + esc(safe) + '" target="_blank" rel="noopener noreferrer"'
       + ' class="text-indigo-600 hover:underline"><i class="fas fa-link mr-1"></i>' + esc(safe) + '</a></div>';
}

/** Vignette d'illustration : seule une image réellement embarquée s'affiche. */
function roadbookImageBlock(src) {
  const raw = String(src || '').trim();
  if (!raw) return '';
  const img = safeDataImg(raw);
  if (!img) return '<p class="text-[10px] text-slate-400 italic">Image non affichée (source non reconnue).</p>';
  return '<div class="pt-1"><img src="' + esc(img)
       + '" class="w-full h-36 object-cover rounded border border-slate-300"></div>';
}

/** Lien externe des listes de l'application : cliquable si le protocole est admis, sinon refus signalé. */
function listedUrlLine(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  const safe = safeHref(raw);
  if (!safe) {
    return '<div class="text-xs text-amber-600 dark:text-amber-400 italic flex items-center">'
         + '<i class="fa-solid fa-link-slash mr-1"></i><span class="truncate">lien masqué (protocole non autorisé) : '
         + esc(raw) + '</span></div>';
  }
  return '<div><a href="' + esc(safe) + '" target="_blank" rel="noopener noreferrer"'
       + ' class="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center">'
       + '<i class="fa-solid fa-link mr-1"></i><span class="truncate">' + esc(safe) + '</span></a></div>';
}
