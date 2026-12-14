/**
 * 課程紀錄與相簿頁（lessons.html）邏輯
 * 支援選擇「哪一次上課」的獨立照片目錄，瀏覽完整照片牆（全部照片）或當次生物清單
 */
window.EcologyApp.boot("lessons", (store) => {
  const { esc, renderSpeciesCardHtml, openLightbox } = window.EcologyApp;
  document.title = `課程紀錄與相簿｜${store.site.title}`;

  const params = new URLSearchParams(window.location.search);
  const requestedId = params.get("id");
  const initialLesson =
    (requestedId && store.lessonMap[requestedId]) || store.lessons[0];

  const state = {
    lessonId: initialLesson?.id || null,
    subTab: "photos", // "photos" | "species"
    photoCategory: "all"
  };

  function syncUrl() {
    if (!state.lessonId) return;
    const url = new URL(window.location.href);
    url.searchParams.set("id", state.lessonId);
    window.history.replaceState({}, "", url.toString());
  }

  // Render Lesson Selector (dropdown + quick buttons)
  function renderLessonSelector() {
    const selectEl = document.getElementById("lesson-select");
    selectEl.innerHTML = store.lessons
      .map((l) => {
        const loc = store.locationMap[l.locationId];
        return `<option value="${esc(l.id)}" ${l.id === state.lessonId ? "selected" : ""}>
          第 ${String(l.number).padStart(2, "0")} 堂｜${esc(l.date)} ${esc(loc ? loc.name : "")}（${l.photoCount} 張照片・${l.speciesCount} 種生物）
        </option>`;
      })
      .join("");

    const tabsEl = document.getElementById("lesson-tabs");
    tabsEl.innerHTML = store.lessons
      .map((l) => {
        const loc = store.locationMap[l.locationId];
        const active = l.id === state.lessonId;
        return `
          <button type="button" class="lesson-selector-card ${active ? "active" : ""}" data-select-lesson="${esc(l.id)}">
            <span class="ls-num">第 ${String(l.number).padStart(2, "0")} 堂</span>
            <strong class="ls-title">${esc(l.monthLabel || l.date)}・${esc(loc ? loc.name : "")}</strong>
            <span class="ls-meta">📷 ${l.photoCount} 張　🦋 ${l.speciesCount} 種</span>
          </button>`;
      })
      .join("");
  }

  function renderActiveLesson() {
    const lesson = store.lessonMap[state.lessonId];
    if (!lesson) return;
    const loc = store.locationMap[lesson.locationId];

    // Lesson Info Header Card
    document.getElementById("lesson-detail-card").innerHTML = `
      <div class="lesson-top">
        <div class="lesson-stamp-group">
          <span class="lesson-num-stamp">第 ${String(lesson.number).padStart(2, "0")} 堂課</span>
          <span class="lesson-date-stamp">${esc(lesson.date)}</span>
          <span class="lesson-meta-chip">⏰ ${esc(lesson.timeRange)}</span>
          <span class="lesson-meta-chip">🌤️ ${esc(lesson.season)}</span>
          ${
            loc
              ? `<a href="map.html?loc=${encodeURIComponent(loc.id)}" class="lesson-meta-chip lesson-loc-link">📍 ${esc(loc.name)}（${esc(loc.region)}）</a>`
              : ""
          }
        </div>
        <div class="lesson-top-actions">
          ${
            lesson.pcloudAlbumUrl
              ? `<a href="${esc(lesson.pcloudAlbumUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-orange" style="padding:8px 16px; font-size:0.86rem;">
                  ☁️ pCloud 高畫質原圖相簿
                </a>`
              : ""
          }
        </div>
      </div>

      <div class="folder-badge-row">
        <span class="folder-chip">📁 獨立照片目錄：<strong>${esc(lesson.folderName)}</strong></span>
        <span class="folder-chip">📷 本堂共 <strong>${lesson.photoCount}</strong> 張紀錄照</span>
        <span class="folder-chip">🦋 發現 <strong>${lesson.speciesCount}</strong> 種生物</span>
      </div>

      <h2 class="lesson-title">${esc(lesson.title)}</h2>
      <p class="lesson-summary">${esc(lesson.summary)}</p>

      ${
        lesson.highlights?.length
          ? `<div class="lesson-highlights">
              <h4>✨ 本堂課觀察亮點</h4>
              <ul>${lesson.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>
            </div>`
          : ""
      }
    `;

    // Update sub-tab counts & active styles
    document.getElementById("tab-photos-count").textContent = lesson.photoCount;
    document.getElementById("tab-species-count").textContent = lesson.speciesCount;
    document.querySelectorAll("[data-lesson-subtab]").forEach((btn) => {
      const active = btn.dataset.lessonSubtab === state.subTab;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    const photosPane = document.getElementById("lesson-photos-pane");
    const speciesPane = document.getElementById("lesson-species-pane");
    photosPane.classList.toggle("hidden", state.subTab !== "photos");
    speciesPane.classList.toggle("hidden", state.subTab !== "species");

    // Render Category Filter Pills for Photos
    const photoFilterEl = document.getElementById("lesson-photo-filters");
    const allPill = `
      <button type="button" class="filter-pill ${state.photoCategory === "all" ? "active" : ""}" data-photo-cat="all">
        📷 全部照片 (${lesson.photoCount})
      </button>`;
    const catPills = store.categories
      .map((cat) => {
        const cnt = lesson.allPhotos.filter((p) => p.category === cat.id).length;
        if (cnt === 0) return "";
        return `
          <button type="button" class="filter-pill ${state.photoCategory === cat.id ? "active" : ""}" data-photo-cat="${esc(cat.id)}">
            ${cat.icon} ${esc(cat.label)} (${cnt})
          </button>`;
      })
      .join("");
    photoFilterEl.innerHTML = allPill + catPills;

    // Render Full Photo Wall (all 45 photos or filtered by category)
    const filteredPhotos =
      state.photoCategory === "all"
        ? lesson.allPhotos
        : lesson.allPhotos.filter((p) => p.category === state.photoCategory);

    const wallEl = document.getElementById("lesson-photo-wall");
    wallEl.innerHTML = filteredPhotos
      .map((p, idx) => {
        const cat = store.categoryMap[p.category];
        return `
          <figure class="album-photo-card">
            <div class="album-photo-frame" data-wall-lightbox="${idx}" tabindex="0" role="button" aria-label="全螢幕檢視 #${esc(p.photoNo)} ${esc(p.speciesName)}">
              <img src="${esc(p.thumb)}" alt="${esc(p.speciesName)} - ${esc(p.caption)}" loading="lazy" />
              ${p.photoNo ? `<span class="album-photo-no">#${esc(p.photoNo)}</span>` : ""}
              <span class="album-zoom-icon" aria-hidden="true">🔍</span>
            </div>
            <figcaption class="album-photo-meta">
              <div class="album-photo-head">
                <strong class="album-photo-species">${cat ? cat.icon : ""} ${esc(p.speciesName.split("（")[0])}</strong>
                <button type="button" class="album-info-btn" data-open-species="${esc(p.speciesId)}" data-lesson-id="${esc(lesson.id)}">
                  觀察卡 →
                </button>
              </div>
              <p class="album-photo-cap">${esc(p.caption)}</p>
            </figcaption>
          </figure>`;
      })
      .join("");

    wallEl.querySelectorAll("[data-wall-lightbox]").forEach((el) => {
      el.addEventListener("click", () => {
        const items = filteredPhotos.map((p) => ({
          title: `${p.photoNo ? `#${p.photoNo} ` : ""}${p.speciesName}`,
          full: p.full,
          caption: p.caption
        }));
        openLightbox(items, Number(el.dataset.wallLightbox));
      });
    });

    // Render Species Grid for THIS lesson
    const lessonSpeciesList = lesson.speciesIds
      .map((id) => store.speciesMap[id])
      .filter(Boolean);
    document.getElementById("lesson-species-grid").innerHTML = lessonSpeciesList
      .map((sp) => renderSpeciesCardHtml(store, sp, lesson.id))
      .join("");
  }

  // Events
  document.getElementById("lesson-select").addEventListener("change", (e) => {
    state.lessonId = e.target.value;
    state.photoCategory = "all";
    syncUrl();
    renderLessonSelector();
    renderActiveLesson();
  });

  document.addEventListener("click", (e) => {
    const lessonBtn = e.target.closest("[data-select-lesson]");
    if (lessonBtn) {
      state.lessonId = lessonBtn.dataset.selectLesson;
      state.photoCategory = "all";
      syncUrl();
      renderLessonSelector();
      renderActiveLesson();
      return;
    }

    const subTabBtn = e.target.closest("[data-lesson-subtab]");
    if (subTabBtn) {
      state.subTab = subTabBtn.dataset.lessonSubtab;
      renderActiveLesson();
      return;
    }

    const catBtn = e.target.closest("[data-photo-cat]");
    if (catBtn) {
      state.photoCategory = catBtn.dataset.photoCat;
      renderActiveLesson();
    }
  });

  renderLessonSelector();
  renderActiveLesson();
});
