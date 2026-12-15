/**
 * 課程紀錄與相簿頁（lessons.html）邏輯
 * 方案 B：單行橫向滑動相簿列（絕不換行，附年份篩選、精選封面縮圖與左右捲動箭頭）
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
    selectedYear: "all",
    subTab: "photos", // "photos" | "species"
    photoCategory: "all"
  };

  const trackEl = document.getElementById("album-shelf-track");
  const leftBtn = document.getElementById("shelf-scroll-left");
  const rightBtn = document.getElementById("shelf-scroll-right");

  function syncUrl() {
    if (!state.lessonId) return;
    const url = new URL(window.location.href);
    url.searchParams.set("id", state.lessonId);
    window.history.replaceState({}, "", url.toString());
  }

  function getLessonCoverThumb(lesson) {
    const featuredId = lesson.featuredSpeciesIds?.[0];
    if (featuredId) {
      const p = lesson.allPhotos.find((photo) => photo.speciesId === featuredId);
      if (p?.thumb) return p.thumb;
    }
    return lesson.allPhotos[0]?.thumb || "";
  }

  function getYearStr(lesson) {
    const match = String(lesson.date || "").match(/^(\d{4})/);
    return match ? match[1] : "其他";
  }

  function getShortYearMonth(lesson) {
    const match = String(lesson.date || "").match(/^(\d{4})-(\d{2})/);
    return match ? `${match[1]}.${match[2]}` : lesson.date || "";
  }

  function updateShelfArrows() {
    if (!trackEl || !leftBtn || !rightBtn) return;
    const maxScroll = Math.max(0, trackEl.scrollWidth - trackEl.clientWidth);
    const cur = trackEl.scrollLeft;
    leftBtn.disabled = cur <= 4;
    rightBtn.disabled = maxScroll <= 4 || cur >= maxScroll - 4;
  }

  function scrollActiveCardIntoView() {
    const activeCard = trackEl?.querySelector(".album-shelf-card.active");
    if (activeCard && typeof activeCard.scrollIntoView === "function") {
      activeCard.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }
  }

  function renderAlbumShelf() {
    // 1. Year filter pills
    const yearCounts = {};
    const years = [];
    store.lessons.forEach((l) => {
      const y = getYearStr(l);
      if (!yearCounts[y]) {
        yearCounts[y] = 0;
        years.push(y);
      }
      yearCounts[y] += 1;
    });

    const yearPillsEl = document.getElementById("album-year-pills");
    const allYearPill = `
      <button type="button" class="year-pill ${state.selectedYear === "all" ? "active" : ""}" data-select-year="all">
        全部 (${store.lessons.length})
      </button>`;
    const eachYearPills = years
      .map(
        (y) => `
          <button type="button" class="year-pill ${state.selectedYear === y ? "active" : ""}" data-select-year="${esc(y)}">
            ${esc(y)} 年 (${yearCounts[y]})
          </button>`
      )
      .join("");
    yearPillsEl.innerHTML = allYearPill + eachYearPills;

    // 2. Single-row horizontal album cards
    const filteredLessons =
      state.selectedYear === "all"
        ? store.lessons
        : store.lessons.filter((l) => getYearStr(l) === state.selectedYear);

    trackEl.innerHTML = filteredLessons
      .map((l) => {
        const loc = store.locationMap[l.locationId];
        const shortLoc = loc ? loc.name.split("（")[0] : l.title;
        const active = l.id === state.lessonId;
        const cover = getLessonCoverThumb(l);
        return `
          <button
            type="button"
            class="album-shelf-card ${active ? "active" : ""}"
            data-select-lesson="${esc(l.id)}"
            aria-current="${active ? "page" : "false"}"
          >
            <div class="asc-cover">
              ${cover ? `<img src="${esc(cover)}" alt="${esc(shortLoc)} 精選封面" loading="lazy" />` : `<div class="asc-placeholder">🌿</div>`}
              <span class="asc-num-badge">第 ${String(l.number).padStart(2, "0")} 堂</span>
              <span class="asc-date-badge">${esc(getShortYearMonth(l))}</span>
            </div>
            <div class="asc-body">
              <strong class="asc-loc">${esc(shortLoc)}</strong>
              <span class="asc-meta">📷 ${l.photoCount} 張 · 🦋 ${l.speciesCount} 種</span>
            </div>
          </button>`;
      })
      .join("");

    requestAnimationFrame(updateShelfArrows);
  }

  function updatePagerButtons() {
    const idx = store.lessons.findIndex((l) => l.id === state.lessonId);
    const hasNewer = idx > 0;
    const hasOlder = idx >= 0 && idx < store.lessons.length - 1;

    document.querySelectorAll('[data-step-lesson="older"]').forEach((btn) => {
      btn.disabled = !hasOlder;
    });
    document.querySelectorAll('[data-step-lesson="newer"]').forEach((btn) => {
      btn.disabled = !hasNewer;
    });
  }

  function renderActiveLesson() {
    const lesson = store.lessonMap[state.lessonId];
    if (!lesson) return;
    const loc = store.locationMap[lesson.locationId];

    // Lesson Info Header Card (date only, no timeRange)
    document.getElementById("lesson-detail-card").innerHTML = `
      <div class="lesson-top">
        <div class="lesson-stamp-group">
          <span class="lesson-num-stamp">第 ${String(lesson.number).padStart(2, "0")} 堂課</span>
          <span class="lesson-date-stamp">${esc(lesson.date)}</span>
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

    updatePagerButtons();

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

    // Render Full Photo Wall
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

  function selectLesson(newId) {
    if (!newId || !store.lessonMap[newId] || newId === state.lessonId) return;
    state.lessonId = newId;
    state.photoCategory = "all";
    syncUrl();
    renderAlbumShelf();
    renderActiveLesson();
    requestAnimationFrame(scrollActiveCardIntoView);
  }

  // Horizontal shelf arrow scrolling
  leftBtn.addEventListener("click", () => {
    trackEl.scrollBy({ left: -Math.max(260, trackEl.clientWidth * 0.65), behavior: "smooth" });
  });
  rightBtn.addEventListener("click", () => {
    trackEl.scrollBy({ left: Math.max(260, trackEl.clientWidth * 0.65), behavior: "smooth" });
  });
  trackEl.addEventListener("scroll", updateShelfArrows, { passive: true });
  window.addEventListener("resize", updateShelfArrows, { passive: true });

  // Events
  document.addEventListener("click", (e) => {
    const yearBtn = e.target.closest("[data-select-year]");
    if (yearBtn) {
      state.selectedYear = yearBtn.dataset.selectYear;
      const matching =
        state.selectedYear === "all"
          ? store.lessons
          : store.lessons.filter((l) => getYearStr(l) === state.selectedYear);
      if (matching.length && !matching.some((l) => l.id === state.lessonId)) {
        state.lessonId = matching[0].id;
        state.photoCategory = "all";
        syncUrl();
        renderActiveLesson();
      }
      renderAlbumShelf();
      trackEl.scrollTo({ left: 0, behavior: "smooth" });
      return;
    }

    const lessonBtn = e.target.closest("[data-select-lesson]");
    if (lessonBtn) {
      selectLesson(lessonBtn.dataset.selectLesson);
      return;
    }

    const stepBtn = e.target.closest("[data-step-lesson]");
    if (stepBtn && !stepBtn.disabled) {
      const idx = store.lessons.findIndex((l) => l.id === state.lessonId);
      const dir = stepBtn.dataset.stepLesson;
      const nextIdx = dir === "older" ? idx + 1 : idx - 1;
      if (store.lessons[nextIdx]) {
        const nextLesson = store.lessons[nextIdx];
        if (state.selectedYear !== "all" && getYearStr(nextLesson) !== state.selectedYear) {
          state.selectedYear = "all";
        }
        selectLesson(nextLesson.id);
      }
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

  renderAlbumShelf();
  renderActiveLesson();
  requestAnimationFrame(scrollActiveCardIntoView);
});
