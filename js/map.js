/**
 * 探險足跡地圖頁（map.html）邏輯
 */
window.EcologyApp.boot("map", (store) => {
  const { esc, getLocationStats } = window.EcologyApp;
  document.title = `探險足跡地圖｜${store.site.title}`;

  const params = new URLSearchParams(window.location.search);
  const requestedLoc = params.get("loc");
  let activeLocationId =
    (requestedLoc && store.locationMap[requestedLoc] && requestedLoc) ||
    store.locations[0]?.id ||
    null;

  let mapInstance = null;
  const mapMarkers = {};

  // Top Map KPIs
  const uniqueRegions = [...new Set(store.locations.map((l) => l.region))].length;
  const kpis = [
    { value: store.locations.length, label: "已解鎖地點" },
    { value: store.lessons.length, label: "累計出隊次數" },
    { value: uniqueRegions, label: "橫跨鄉鎮地區" },
    { value: store.species.length, label: "累計收集生物" }
  ];
  document.getElementById("map-kpis").innerHTML = kpis
    .map(
      (k) => `
      <div class="kpi-stamp">
        <span class="kpi-value">${k.value}</span>
        <span class="kpi-label">${esc(k.label)}</span>
      </div>`
    )
    .join("");

  function renderLocationsPanel() {
    document.getElementById("locations-list").innerHTML = store.locations
      .map((loc) => {
        const stats = getLocationStats(store, loc.id);
        const isActive = activeLocationId === loc.id;
        return `
          <article class="journal-card location-card ${isActive ? "active" : ""}" data-select-location="${esc(loc.id)}">
            <div class="location-header">
              <div>
                <div class="location-region">${esc(loc.region)} · ${esc(loc.elevation)}</div>
                <h2 class="location-name">${esc(loc.name)}</h2>
                ${loc.alias ? `<div class="location-alias">${esc(loc.alias)}</div>` : ""}
              </div>
              <a href="collection.html?loc=${encodeURIComponent(loc.id)}" class="btn btn-secondary" style="padding:7px 14px; font-size:0.8rem;">
                此地物種 →
              </a>
            </div>

            <div class="location-stats-row">
              <div class="loc-stat-box">
                <span class="loc-stat-num">${String(stats.visitCount).padStart(2, "0")}</span>
                <span class="loc-stat-label">造訪場次</span>
              </div>
              <div class="loc-stat-box">
                <span class="loc-stat-num">${String(stats.speciesCount).padStart(2, "0")}</span>
                <span class="loc-stat-label">累計物種</span>
              </div>
            </div>

            <div class="habitat-tags">
              ${(loc.habitats || []).map((h) => `<span class="habitat-tag">${esc(h)}</span>`).join("")}
            </div>

            <p class="location-desc">${esc(loc.description)}</p>

            ${
              loc.tips
                ? `<div class="location-tips"><strong>田野觀察提醒：</strong>${esc(loc.tips)}</div>`
                : ""
            }

            <div class="location-visits-list">
              <h4 class="location-species-title">出隊紀錄</h4>
              <div class="species-chip-list">
                ${stats.visits
                  .map(
                    (l) =>
                      `<a href="lessons.html?id=${encodeURIComponent(l.id)}" class="species-chip lesson-visit-chip">NO.${String(l.number).padStart(2, "0")} · ${esc(l.date)}（${l.photoCount} 張）</a>`
                  )
                  .join("")}
              </div>
            </div>

            <div class="location-species-list">
              <h4 class="location-species-title">當地記錄物種（點擊檢視規格檔案）</h4>
              <div class="species-chip-list">
                ${stats.speciesList
                  .map(
                    (sp) =>
                      `<button type="button" class="species-chip" data-open-species="${esc(sp.id)}">${esc(sp.name.split("（")[0])}</button>`
                  )
                  .join("")}
              </div>
            </div>
          </article>`;
      })
      .join("");
  }

  function initMap() {
    if (typeof L === "undefined" || !store.locations.length) return;
    const focusLoc = store.locationMap[activeLocationId] || store.locations[0];

    mapInstance = L.map("ecology-map", {
      scrollWheelZoom: false
    }).setView([focusLoc.lat, focusLoc.lng], store.locations.length === 1 ? 13 : 9);

    L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: "abcd",
      maxZoom: 19
    }).addTo(mapInstance);

    const bounds = [];
    store.locations.forEach((loc) => {
      const stats = getLocationStats(store, loc.id);
      const shortName = loc.name.split("（")[0];
      const pinIcon = L.divIcon({
        className: "custom-map-pin",
        html: `<div class="pin-bubble"><span>${esc(shortName)}</span><span class="pin-count">${stats.speciesCount}</span></div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
        popupAnchor: [0, -38]
      });

      const marker = L.marker([loc.lat, loc.lng], {
        icon: pinIcon,
        riseOnHover: true
      }).addTo(mapInstance);
      marker.bindPopup(
        `<div style="font-family:'Noto Sans TC',sans-serif; min-width:200px; line-height:1.55;">
          <strong style="font-size:15px; color:#141916;">${esc(loc.name)}</strong><br/>
          <span style="font-size:12px; color:#666;">${esc(loc.address)}</span><br/>
          <div style="margin-top:6px; font-size:13px;">
            造訪 <strong>${stats.visitCount}</strong> 次 · 記錄 <strong>${stats.speciesCount}</strong> 種物種
          </div>
          <div style="margin-top:8px;">
            <a href="collection.html?loc=${encodeURIComponent(loc.id)}" style="color:#0071E3; font-weight:700; font-size:12px;">檢視此地物種 ›</a>
          </div>
        </div>`
      );

      marker.on("click", () => {
        activeLocationId = loc.id;
        renderLocationsPanel();
      });

      mapMarkers[loc.id] = marker;
      bounds.push([loc.lat, loc.lng]);
    });

    if (bounds.length > 1 && !requestedLoc) {
      mapInstance.fitBounds(bounds, {
        paddingTopLeft: [65, 55],
        paddingBottomRight: [80, 55]
      });
    }
  }

  document.addEventListener("click", (e) => {
    const locCard = e.target.closest("[data-select-location]");
    if (locCard && !e.target.closest("a, button")) {
      const locId = locCard.dataset.selectLocation;
      activeLocationId = locId;
      renderLocationsPanel();
      const loc = store.locationMap[locId];
      if (loc && mapInstance && mapMarkers[locId]) {
        mapInstance.flyTo([loc.lat, loc.lng], 14, { duration: 0.7 });
        mapMarkers[locId].openPopup();
      }
    }
  });

  renderLocationsPanel();
  initMap();
});
