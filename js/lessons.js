/**
 * 課程紀錄與相簿頁（lessons.html）邏輯
 * 電腦版：左側依年份分組的手帳課程目錄 ＋ 右側課程介紹與照片牆
 * 手機版：自動收合為頂部清爽下拉選單與上下堂快速鍵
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
    photoCategory: "all",
    sidebarQuery: ""
  };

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

  function getMonthShort(lesson) {
    const match = String(lesson.date || "").match(/^\d{4}-(\d{2})/);
    return match ? `${Number(match[1])} 月` : lesson.monthLabel || lesson.date;
  }

  function getYearStr(lesson) {
    const match = String(lesson.date || "").match(/^(\d{4})/);
    return match ? match[1] : "其他";
  }

  // Render Left Sidebar Index (grouped by year) + Mobile Select Dropdown
  function renderLessonSelector() {
    // 1. Mobile dropdown (always full list)
    const selectEl = document.getElementById("lesson-select");
    selectEl.innerHTML = store.lessons
      .map((l) => {
        const loc = store.locationMap[l.locationId];
        const shortLoc = loc ? loc.name.split("（")[0] : "";
        return `<option value="${esc(l.id)}" ${l.id === state.lessonId ? "selected" : ""}>
          第 ${String(l.number).padStart(2, "0")} 堂｜${esc(l.date)} ${esc(shortLoc)}（${l.photoCount} 張・${l.speciesCount} 種）
        </option>`;
      })
      .join("");

    // 2. Sidebar count badge
    const countBadge = document.getElementById("sidebar-lesson-count");
    if (countBadge) {
      countBadge.textContent = `共 ${store.lessons.length} 堂`;
    }

    // 3. Filter lessons for desktop sidebar search
    const q = state.sidebarQuery.trim().toLowerCase();
    const visibleLessons = q
      ? store.lessons.filter((l) => {
          const loc = store.locationMap[l.locationId];
          const hay = [
            `第${l.number}堂`,
            `第 ${String(l.number).padStart(2, "0")} 堂`,
            l.date,
            l.monthLabel,
            l.title,
            l.folderName,
            loc?.name,
            loc?.region
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return hay.includes(q);
        })
      : store.lessons;

    const listEl = document.getElementById("lesson-sidebar-list");
    if (!visibleLessons.length) {
      listEl.innerHTML = `<div class="sidebar-empty">找不到符合「${esc(state.sidebarQuery)}」的課堂</div>`;
      return;
    }

    // Group by year (preserving store.lessons newest-first order)
    const groups = [];
    const groupMap = {};
    visibleLessons.forEach((l) => {
      const y = getYearStr(l);
      if (!groupMap[y]) {
        groupMap[y] = { year: y, items: [] };
        groups.push(groupMap[y]);
      }
      groupMap[y].items.push(l);
    });

    listEl.innerHTML = groups
      .map((g, gi) => {
        const hasActive = g.items.some((l) => l.id === state.lessonId);
        const shouldOpen = hasActive || gi === 0 || Boolean(q);
        return `
          <details class="lesson-year-group" ${shouldOpen ? "open" : ""}>
            <summary class="lesson-year-summary">
              <span class="lesson-year-label">${esc(g.year)} 年</span>
              <span class="lesson-year-meta">${g.items.length} 堂</span>
            </summary>
            <div class="lesson-year-items">
              ${g.items
                .map((l) => {
                  const loc = store.locationMap[l.locationId];
                  const shortLoc = loc ? loc.name.split("（")[0] : l.title;
                  const active = l.id === state.lessonId;
                  const cover = getLessonCoverThumb(l);
                  return `
                    <button
                      type="button"
                      class="lesson-index-item ${active ? "active" : ""}"
                      data-select-lesson="${esc(l.id)}"
                      aria-current="${active ? "page" : "false"}"
                    >
                      <span class="li-thumb">
                        ${cover ? `<img src="${esc(cover)}" alt="" loading="lazy" />` : "🌿"}
                      </span>
                      <span class="li-body">
                        <span class="li-top">
                          <span class="li-num">第 ${String(l.number).padStart(2, "0")} 堂</span>
                          <span class="li-month">${esc(getMonthShort(l))}</span>
                        </span>
                        <strong class="li-loc">${esc(shortLoc)}</strong>
                        <span class="li-meta">📷 ${l.photoCount} 張 · 🦋 ${l.speciesCount} 種</span>
                      </span>
                    </button>`;
                })
                .join("")}
            </div>
          </details>`;
      })
      .join("");
  }

  function updatePagerButtons() {
    // store.lessons is sorted newest-first: index 0 = newest, index length-1 = oldest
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

  function selectLesson(newId, shouldScrollTop = false) {
    if (!newId || !store.lessonMap[newId] || newId === state.lessonId) return;
    state.lessonId = newId;
    state.photoCategory = "all";
    syncUrl();
    renderLessonSelector();
    renderActiveLesson();
    if (shouldScrollTop) {
      const target = document.querySelector(".lessons-workspace");
      if (target) {
        const y = target.getBoundingClientRect().top + window.scrollY - 84;
        if (window.scrollY > y) {
          window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
        }
      }
    }
  }

  // Events
  document.getElementById("lesson-select").addEventListener("change", (e) => {
    selectLesson(e.target.value, true);
  });

  const sidebarSearchEl = document.getElementById("sidebar-lesson-search");
  if (sidebarSearchEl) {
    sidebarSearchEl.addEventListener("input", (e) => {
      state.sidebarQuery = e.target.value;
      renderLessonSelector();
    });
  }

  document.addEventListener("click", (e) => {
    const lessonBtn = e.target.closest("[data-select-lesson]");
    if (lessonBtn) {
      selectLesson(lessonBtn.dataset.selectLesson, true);
      return;
    }

    const stepBtn = e.target.closest("[data-step-lesson]");
    if (stepBtn && !stepBtn.disabled) {
      const idx = store.lessons.findIndex((l) => l.id === state.lessonId);
      const dir = stepBtn.dataset.stepLesson;
      const nextIdx = dir === "older" ? idx + 1 : idx - 1;
      if (store.lessons[nextIdx]) {
        selectLesson(store.lessons[nextIdx].id, true);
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

  renderLessonSelector();
  renderActiveLesson();
});
