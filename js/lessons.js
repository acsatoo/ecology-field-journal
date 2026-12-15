/**
 * 課程紀錄與相簿頁（lessons.html）邏輯
 * 兩層乾淨結構：
 * 1. 無 ?id= 時：顯示「所有課程一覽」相簿卡片牆（含輕量年份篩選）
 * 2. 有 ?id= 時：專注顯示「單堂課程內頁」（頂部僅留一行「← 回到所有課程｜上一堂／下一堂」）
 */
window.EcologyApp.boot("lessons", (store) => {
  const { esc, renderSpeciesCardHtml, openLightbox } = window.EcologyApp;

  const state = {
    lessonId: null, // null = Archive Index view; string = Single Lesson Detail view
    selectedYear: "all",
    subTab: "photos", // "photos" | "species"
    photoCategory: "all",
    expandAllPhotos: false // false = group duplicate species into 1 cover card (click to expand)
  };

  const archiveBannerEl = document.getElementById("lessons-archive-banner");
  const archiveViewEl = document.getElementById("lessons-archive-view");
  const detailViewEl = document.getElementById("lesson-detail-view");

  function readLessonIdFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    return id && store.lessonMap[id] ? id : null;
  }

  function getLessonCoverThumb(lesson) {
    const preferredIds = [lesson.coverSpeciesId, ...(lesson.featuredSpeciesIds || [])].filter(Boolean);
    for (const spId of preferredIds) {
      const obs = lesson.observations?.find((o) => o.id === spId);
      if (obs?.photos?.[0]?.thumb) return obs.photos[0].thumb;
      const p = lesson.allPhotos.find((photo) => photo.speciesId === spId);
      if (p?.thumb) return p.thumb;
    }
    return lesson.allPhotos[0]?.thumb || "";
  }

  function getYearStr(lesson) {
    const match = String(lesson.date || "").match(/^(\d{4})/);
    return match ? match[1] : "其他";
  }

  function getShortLocName(lesson) {
    const loc = store.locationMap[lesson.locationId];
    return loc ? loc.name.split("（")[0] : "";
  }

  function navigateTo(lessonId, { push = true } = {}) {
    state.lessonId = lessonId && store.lessonMap[lessonId] ? lessonId : null;
    state.photoCategory = "all";
    state.subTab = "photos";
    state.expandAllPhotos = false;

    const url = new URL(window.location.href);
    if (state.lessonId) {
      url.searchParams.set("id", state.lessonId);
    } else {
      url.searchParams.delete("id");
    }

    if (push) {
      window.history.pushState({ lessonId: state.lessonId }, "", url.toString());
    } else {
      window.history.replaceState({ lessonId: state.lessonId }, "", url.toString());
    }

    renderCurrentView();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function renderArchiveView() {
    document.title = `課程紀錄與相簿｜${store.site.title}`;

    // Year filter pills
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

    const pillsEl = document.getElementById("archive-year-pills");
    const allPill = `
      <button type="button" class="year-pill ${state.selectedYear === "all" ? "active" : ""}" data-select-year="all">
        全部年份 (${store.lessons.length})
      </button>`;
    const yearPills = years
      .map(
        (y) => `
          <button type="button" class="year-pill ${state.selectedYear === y ? "active" : ""}" data-select-year="${esc(y)}">
            ${esc(y)} 年 (${yearCounts[y]})
          </button>`
      )
      .join("");
    pillsEl.innerHTML = allPill + yearPills;

    const visibleLessons =
      state.selectedYear === "all"
        ? store.lessons
        : store.lessons.filter((l) => getYearStr(l) === state.selectedYear);

    const totalPhotos = visibleLessons.reduce((sum, l) => sum + l.photoCount, 0);
    document.getElementById("archive-count-note").textContent =
      `${visibleLessons.length} EXPEDITIONS · ${totalPhotos} FRAMES`;

    // Render 3-column editorial album cards (clean, zero emojis)
    document.getElementById("lesson-archive-grid").innerHTML = visibleLessons
      .map((l) => {
        const shortLoc = getShortLocName(l);
        const cover = getLessonCoverThumb(l);
        return `
          <a
            href="lessons.html?id=${encodeURIComponent(l.id)}"
            class="journal-card lesson-archive-card"
            data-open-lesson="${esc(l.id)}"
          >
            <div class="lac-cover">
              ${cover ? `<img src="${esc(cover)}" alt="${esc(shortLoc)} 生態課封面" loading="lazy" />` : `<div class="lac-placeholder">ARCHIVE</div>`}
              <span class="lac-num-badge">NO.${String(l.number).padStart(2, "0")}</span>
            </div>
            <div class="lac-body">
              <div class="lac-meta-top">
                <span>${esc(l.date)}</span>
                <span class="lac-dot">·</span>
                <span>${esc(shortLoc)}</span>
              </div>
              <h2 class="lac-title">${esc(l.title)}</h2>
              <p class="lac-excerpt">${esc(l.summary)}</p>
              <div class="lac-footer">
                <span class="lac-stats">${l.photoCount} 張影像 · ${l.speciesCount} 種物種</span>
                <span class="lac-cta">開啟相簿 →</span>
              </div>
            </div>
          </a>`;
      })
      .join("");
  }

  function updatePagerButtons() {
    const idx = store.lessons.findIndex((l) => l.id === state.lessonId);
    const olderLesson = idx >= 0 && idx < store.lessons.length - 1 ? store.lessons[idx + 1] : null;
    const newerLesson = idx > 0 ? store.lessons[idx - 1] : null;

    const prevBtn = document.getElementById("btn-prev-lesson");
    const nextBtn = document.getElementById("btn-next-lesson");
    const backBtn = document.getElementById("btn-back-archive");

    if (backBtn) {
      backBtn.textContent = `← 回到所有課程（共 ${store.lessons.length} 堂）`;
    }

    if (prevBtn) {
      prevBtn.disabled = !olderLesson;
      prevBtn.textContent = olderLesson
        ? `← 上一堂：${getShortLocName(olderLesson)}`
        : "← 已是最早場次";
    }
    if (nextBtn) {
      nextBtn.disabled = !newerLesson;
      nextBtn.textContent = newerLesson
        ? `下一堂：${getShortLocName(newerLesson)} →`
        : "已是最新場次 →";
    }
  }

  function renderDetailView() {
    const lesson = store.lessonMap[state.lessonId];
    if (!lesson) return;
    const loc = store.locationMap[lesson.locationId];
    const shortLoc = getShortLocName(lesson);
    document.title = `第 ${String(lesson.number).padStart(2, "0")} 堂 ${shortLoc}｜${store.site.title}`;

    // Lesson Dossier Header Card (Dark Obsidian Top + Crisp Stone Body)
    document.getElementById("lesson-detail-card").innerHTML = `
      <div class="dossier-top">
        <div class="lesson-top">
          <div class="lesson-stamp-group">
            <span class="lesson-num-stamp">EXPEDITION ${String(lesson.number).padStart(2, "0")}</span>
            <span class="lesson-date-stamp">${esc(lesson.date)}</span>
            <span class="lesson-meta-chip">${esc(lesson.season)}</span>
            ${
              loc
                ? `<a href="map.html?loc=${encodeURIComponent(loc.id)}" class="lesson-meta-chip lesson-loc-link">${esc(loc.name)} · ${esc(loc.region)}</a>`
                : ""
            }
          </div>
          <div class="lesson-top-actions">
            ${
              lesson.pcloudAlbumUrl
                ? `<a href="${esc(lesson.pcloudAlbumUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-signal" style="padding:8px 16px; font-size:0.82rem;">
                    pCloud 原圖相簿 ↗
                  </a>`
                : ""
            }
          </div>
        </div>

        <h1 class="lesson-title">${esc(lesson.title)}</h1>

        <div class="dossier-specs">
          <div class="dspec-item">
            <span class="dspec-label">ARCHIVE DIRECTORY · 獨立相簿目錄</span>
            <span class="dspec-val">${esc(lesson.folderName)}</span>
          </div>
          <div class="dspec-item">
            <span class="dspec-label">CAPTURED FRAMES · 收錄影像</span>
            <span class="dspec-val">${lesson.photoCount} 張無臉部自然照</span>
          </div>
          <div class="dspec-item">
            <span class="dspec-label">RECORDED SPECIES · 發現物種</span>
            <span class="dspec-val">${lesson.speciesCount} 種生態紀錄</span>
          </div>
        </div>
      </div>

      <div class="dossier-body">
        <p class="lesson-summary">${esc(lesson.summary)}</p>
        ${
          lesson.highlights?.length
            ? `<div class="lesson-highlights">
                <h4>FIELD HIGHLIGHTS · 本堂觀察亮點</h4>
                <ul>${lesson.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>
              </div>`
            : ""
        }
      </div>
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

    // Category Filter Pills & Expand/Collapse Toggle for Photo Wall
    const expandBtn = document.getElementById("toggle-expand-photos");
    if (expandBtn) {
      expandBtn.classList.toggle("active", state.expandAllPhotos);
      expandBtn.setAttribute("aria-pressed", String(state.expandAllPhotos));
      expandBtn.textContent = state.expandAllPhotos
        ? `依生物收合 (${lesson.speciesCount})`
        : `展開全部原照 (${lesson.photoCount})`;
    }

    const hintEl = document.getElementById("photo-filter-hint");
    if (hintEl) {
      hintEl.textContent = state.expandAllPhotos
        ? "目前已展開本堂全部原照；點擊影像可全螢幕放大並左右切換，點擊「規格檔案 →」檢視完整介紹。"
        : "同一物種的多張影像已自動整併為一張封面（標示張數），點擊影像即可展開瀏覽該物種全部照片；點擊「規格檔案 →」閱讀深度介紹。";
    }

    const photoFilterEl = document.getElementById("lesson-photo-filters");
    const wallEl = document.getElementById("lesson-photo-wall");

    if (!state.expandAllPhotos) {
      const allPill = `
        <button type="button" class="filter-pill ${state.photoCategory === "all" ? "active" : ""}" data-photo-cat="all">
          全部 (${lesson.observations.length})
        </button>`;
      const catPills = store.categories
        .map((cat) => {
          const cnt = lesson.observations.filter((o) => o.category === cat.id).length;
          if (cnt === 0) return "";
          return `
            <button type="button" class="filter-pill ${state.photoCategory === cat.id ? "active" : ""}" data-photo-cat="${esc(cat.id)}">
              ${esc(cat.label)} (${cnt})
            </button>`;
        })
        .join("");
      photoFilterEl.innerHTML = allPill + catPills;

      const filteredObs =
        state.photoCategory === "all"
          ? lesson.observations
          : lesson.observations.filter((o) => o.category === state.photoCategory);

      wallEl.innerHTML = filteredObs
        .map((obs, idx) => {
          const hero = obs.photos[0];
          const count = obs.photos.length;
          const isStacked = count > 1;
          return `
            <figure class="album-photo-card ${isStacked ? "is-stacked" : ""}">
              <div class="album-photo-frame" data-obs-lightbox="${idx}" tabindex="0" role="button" aria-label="展開檢視 ${esc(obs.name)}（共 ${count} 張照片）">
                <img src="${esc(hero.thumb)}" alt="${esc(obs.name)} - ${esc(hero.caption)}" loading="lazy" />
                ${
                  isStacked
                    ? `<span class="album-photo-no album-stack-badge">${count} FRAMES</span>`
                    : hero.photoNo
                      ? `<span class="album-photo-no">#${esc(hero.photoNo)}</span>`
                      : ""
                }
                <span class="album-zoom-icon" aria-hidden="true">${isStacked ? "展開影像" : "放大"}</span>
              </div>
              <figcaption class="album-photo-meta">
                <div class="album-photo-head">
                  <strong class="album-photo-species">${esc(obs.name.split("（")[0])}</strong>
                  <button type="button" class="album-info-btn" data-open-species="${esc(obs.id)}" data-lesson-id="${esc(lesson.id)}">
                    規格檔案 →
                  </button>
                </div>
                <p class="album-photo-cap">${esc(hero.caption || obs.shortHook || "")}</p>
              </figcaption>
            </figure>`;
        })
        .join("");

      wallEl.querySelectorAll("[data-obs-lightbox]").forEach((el) => {
        el.addEventListener("click", () => {
          const obs = filteredObs[Number(el.dataset.obsLightbox)];
          if (!obs) return;
          const items = obs.photos.map((p) => ({
            title: `${p.photoNo ? `#${p.photoNo} ` : ""}${obs.name}`,
            full: p.full,
            caption: p.caption
          }));
          openLightbox(items, 0);
        });
      });
    } else {
      const allPill = `
        <button type="button" class="filter-pill ${state.photoCategory === "all" ? "active" : ""}" data-photo-cat="all">
          全部影像 (${lesson.photoCount})
        </button>`;
      const catPills = store.categories
        .map((cat) => {
          const cnt = lesson.allPhotos.filter((p) => p.category === cat.id).length;
          if (cnt === 0) return "";
          return `
            <button type="button" class="filter-pill ${state.photoCategory === cat.id ? "active" : ""}" data-photo-cat="${esc(cat.id)}">
              ${esc(cat.label)} (${cnt})
            </button>`;
        })
        .join("");
      photoFilterEl.innerHTML = allPill + catPills;

      const filteredPhotos =
        state.photoCategory === "all"
          ? lesson.allPhotos
          : lesson.allPhotos.filter((p) => p.category === state.photoCategory);

      wallEl.innerHTML = filteredPhotos
        .map((p, idx) => {
          return `
            <figure class="album-photo-card">
              <div class="album-photo-frame" data-wall-lightbox="${idx}" tabindex="0" role="button" aria-label="全螢幕檢視 #${esc(p.photoNo)} ${esc(p.speciesName)}">
                <img src="${esc(p.thumb)}" alt="${esc(p.speciesName)} - ${esc(p.caption)}" loading="lazy" />
                ${p.photoNo ? `<span class="album-photo-no">#${esc(p.photoNo)}</span>` : ""}
                <span class="album-zoom-icon" aria-hidden="true">放大</span>
              </div>
              <figcaption class="album-photo-meta">
                <div class="album-photo-head">
                  <strong class="album-photo-species">${esc(p.speciesName.split("（")[0])}</strong>
                  <button type="button" class="album-info-btn" data-open-species="${esc(p.speciesId)}" data-lesson-id="${esc(lesson.id)}">
                    規格檔案 →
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
    }

    // Render Species Grid for THIS lesson
    const lessonSpeciesList = lesson.speciesIds
      .map((id) => store.speciesMap[id])
      .filter(Boolean);
    document.getElementById("lesson-species-grid").innerHTML = lessonSpeciesList
      .map((sp) => renderSpeciesCardHtml(store, sp, lesson.id))
      .join("");
  }

  function renderCurrentView() {
    const isDetail = Boolean(state.lessonId && store.lessonMap[state.lessonId]);
    archiveBannerEl.classList.toggle("hidden", isDetail);
    archiveViewEl.classList.toggle("hidden", isDetail);
    detailViewEl.classList.toggle("hidden", !isDetail);

    if (isDetail) {
      renderDetailView();
    } else {
      renderArchiveView();
    }
  }

  // Events
  document.addEventListener("click", (e) => {
    const openLink = e.target.closest("[data-open-lesson]");
    if (openLink && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      e.preventDefault();
      navigateTo(openLink.dataset.openLesson, { push: true });
      return;
    }

    const backBtn = e.target.closest("#btn-back-archive");
    if (backBtn && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      e.preventDefault();
      navigateTo(null, { push: true });
      return;
    }

    const yearBtn = e.target.closest("[data-select-year]");
    if (yearBtn) {
      state.selectedYear = yearBtn.dataset.selectYear;
      renderArchiveView();
      return;
    }

    const stepBtn = e.target.closest("[data-step-lesson]");
    if (stepBtn && !stepBtn.disabled) {
      const idx = store.lessons.findIndex((l) => l.id === state.lessonId);
      const dir = stepBtn.dataset.stepLesson;
      const nextIdx = dir === "older" ? idx + 1 : idx - 1;
      if (store.lessons[nextIdx]) {
        navigateTo(store.lessons[nextIdx].id, { push: true });
      }
      return;
    }

    const subTabBtn = e.target.closest("[data-lesson-subtab]");
    if (subTabBtn) {
      state.subTab = subTabBtn.dataset.lessonSubtab;
      renderDetailView();
      return;
    }

    const expandBtn = e.target.closest("#toggle-expand-photos");
    if (expandBtn) {
      state.expandAllPhotos = !state.expandAllPhotos;
      renderDetailView();
      return;
    }

    const catBtn = e.target.closest("[data-photo-cat]");
    if (catBtn) {
      state.photoCategory = catBtn.dataset.photoCat;
      renderDetailView();
    }
  });

  window.addEventListener("popstate", () => {
    state.lessonId = readLessonIdFromUrl();
    state.photoCategory = "all";
    state.subTab = "photos";
    renderCurrentView();
  });

  // Initial render
  state.lessonId = readLessonIdFromUrl();
  renderCurrentView();
});
