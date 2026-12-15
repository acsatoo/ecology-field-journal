/**
 * 小小自然探險手帳 — 共用核心模組
 * - 動態載入所有獨立課程檔（data/lessons/*.js）
 * - 自動跨課程統整物種、遇見次數、地點統計與照片清單
 * - 提供全站共用的導覽列、頁尾、深度自然觀察卡 Modal 與全螢幕照片燈箱
 */
(function () {
  const CONFIG = window.ECOLOGY_CONFIG;
  if (!CONFIG) return;

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function resolvePhoto(photo, lesson) {
    if (typeof photo === "string") {
      const url = lesson?.photoBaseDir && !photo.startsWith("http")
        ? `${lesson.photoBaseDir}${photo}`
        : photo;
      return { thumb: url, full: url, caption: "", photoNo: "" };
    }
    const base = lesson?.photoBaseDir || "";
    const fileUrl = photo.file ? `${base}${photo.file}` : "";
    const thumb = photo.thumb || photo.url || fileUrl || photo.full;
    const full = photo.full || photo.url || fileUrl || photo.thumb;
    return {
      photoNo: photo.photoNo || "",
      thumb,
      full,
      caption: photo.caption || ""
    };
  }

  // Dynamically load each independent lesson script in order
  function loadLessonScripts(files) {
    const ver = CONFIG.assetVersion ? `?v=${encodeURIComponent(CONFIG.assetVersion)}` : "";
    return files.reduce((chain, src) => {
      return chain.then(
        () =>
          new Promise((resolve) => {
            const script = document.createElement("script");
            script.src = src.includes("?") ? src : `${src}${ver}`;
            script.onload = () => resolve();
            script.onerror = () => {
              console.warn("無法載入課程檔案：", src);
              resolve();
            };
            document.head.appendChild(script);
          })
      );
    }, Promise.resolve());
  }

  // Build unified cross-lesson store
  function buildStore() {
    const categoryMap = Object.fromEntries(CONFIG.categories.map((c) => [c.id, c]));
    const locationMap = Object.fromEntries(CONFIG.locations.map((l) => [l.id, l]));

    const rawLessons = [...(window.ECOLOGY_LESSONS || [])].sort((a, b) =>
      b.date.localeCompare(a.date)
    );

    const speciesRegistry = new Map();
    const lessons = [];

    // Process oldest-to-newest when merging species so first sighting info is preserved naturally
    const chronological = [...rawLessons].sort((a, b) => a.date.localeCompare(b.date));

    chronological.forEach((lesson) => {
      const lessonPhotos = [];
      const obsList = (lesson.observations || []).map((obs) => {
        const normalizedPhotos = (obs.photos || []).map((p) => {
          const rp = resolvePhoto(p, lesson);
          lessonPhotos.push({
            ...rp,
            speciesId: obs.id,
            speciesName: obs.name,
            category: obs.category,
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            date: lesson.date
          });
          return {
            ...rp,
            lessonId: lesson.id,
            date: lesson.date,
            locationId: lesson.locationId
          };
        });

        // Merge into cross-lesson species registry
        if (!speciesRegistry.has(obs.id)) {
          speciesRegistry.set(obs.id, {
            id: obs.id,
            name: obs.name,
            scientificName: obs.scientificName || "",
            englishName: obs.englishName || "",
            family: obs.family || "",
            category: obs.category,
            origin: obs.origin,
            conservation: obs.conservation || "",
            shortHook: obs.shortHook || "",
            appearance: obs.appearance || "",
            diet: obs.diet || "",
            habitat: obs.habitat || "",
            season: obs.season || "",
            description: obs.description || "",
            funFact: obs.funFact || "",
            safetyTip: obs.safetyTip || "",
            discussionQuestions: obs.discussionQuestions || [],
            sightings: [],
            photos: []
          });
        }

        const merged = speciesRegistry.get(obs.id);
        merged.sightings.push({
          lessonId: lesson.id,
          lessonNumber: lesson.number,
          lessonTitle: lesson.title,
          date: lesson.date,
          locationId: lesson.locationId,
          note: obs.sightingNote || ""
        });
        merged.photos.push(...normalizedPhotos);

        return {
          ...obs,
          photos: normalizedPhotos
        };
      });

      // Sort lessonPhotos by photoNo numerically when available
      lessonPhotos.sort((a, b) => {
        const na = parseInt(a.photoNo, 10);
        const nb = parseInt(b.photoNo, 10);
        if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
        return 0;
      });

      lessons.push({
        ...lesson,
        observations: obsList,
        speciesIds: obsList.map((o) => o.id),
        speciesCount: obsList.length,
        allPhotos: lessonPhotos,
        photoCount: lessonPhotos.length
      });
    });

    // Display lessons newest first
    lessons.sort((a, b) => b.date.localeCompare(a.date));

    const species = Array.from(speciesRegistry.values());
    const speciesMap = Object.fromEntries(species.map((s) => [s.id, s]));
    const totalPhotos = lessons.reduce((sum, l) => sum + l.photoCount, 0);

    return {
      site: CONFIG.site,
      categories: CONFIG.categories,
      categoryMap,
      originStatuses: CONFIG.originStatuses,
      locations: CONFIG.locations,
      locationMap,
      lessons,
      lessonMap: Object.fromEntries(lessons.map((l) => [l.id, l])),
      species,
      speciesMap,
      totalPhotos
    };
  }

  function getSpeciesMeta(store, sp) {
    const sightings = sp.sightings || [];
    const dates = sightings.map((s) => s.date).sort();
    const locIds = [...new Set(sightings.map((s) => s.locationId))];
    const lessonIds = [...new Set(sightings.map((s) => s.lessonId))];
    return {
      firstDate: dates[0] || "—",
      sightingCount: sightings.length,
      photoCount: (sp.photos || []).length,
      locationIds: locIds,
      locationNames: locIds.map((id) => store.locationMap[id]?.name || id),
      lessonIds
    };
  }

  function getLocationStats(store, locId) {
    const visits = store.lessons.filter((l) => l.locationId === locId);
    const foundSpecies = store.species.filter((sp) =>
      (sp.sightings || []).some((s) => s.locationId === locId)
    );
    return {
      visitCount: visits.length,
      visits,
      speciesCount: foundSpecies.length,
      speciesList: foundSpecies
    };
  }

  // ---------- Shared Chrome: Header, Footer, Modal, Lightbox ----------
  function renderSharedChrome(store, activePage) {
    const navItems = [
      { key: "home", href: "index.html", label: "總覽" },
      { key: "lessons", href: "lessons.html", label: "探險紀錄" },
      { key: "collection", href: "collection.html", label: "物種圖鑑" },
      { key: "map", href: "map.html", label: "足跡地圖" },
      { key: "quiz", href: "quiz.html", label: "自然挑戰" }
    ];

    const headerMount = document.getElementById("site-header-mount");
    if (headerMount) {
      headerMount.innerHTML = `
        <header class="site-header">
          <div class="container header-inner">
            <a href="index.html" class="brand">
              <span class="brand-mark" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                  <rect x="3" y="3" width="18" height="18"/>
                  <line x1="12" y1="3" x2="12" y2="21"/>
                  <line x1="3" y1="12" x2="21" y2="12"/>
                  <circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>
                </svg>
              </span>
              <div class="brand-text">
                <span class="brand-title">${esc(store.site.title)}</span>
                <span class="brand-sub">GALLERY ARCHIVE · TAIWAN</span>
              </div>
            </a>
            <nav class="main-nav" aria-label="主導覽">
              ${navItems
                .map(
                  (item) =>
                    `<a href="${item.href}" class="nav-link ${activePage === item.key ? "active" : ""}" ${
                      activePage === item.key ? 'aria-current="page"' : ""
                    }>${item.label}</a>`
                )
                .join("")}
            </nav>
          </div>
        </header>`;
    }

    const footerMount = document.getElementById("site-footer-mount");
    if (footerMount) {
      footerMount.innerHTML = `
        <footer class="site-footer">
          <div class="container footer-inner">
            <div>
              <div class="footer-brand">${esc(store.site.title)}</div>
              <p class="footer-note">親近自然、尊重生命：觀察生物時不傷害、不帶走野生動物，把美麗留給下一位探險家。</p>
            </div>
            <div class="footer-meta">
              <span>INDEPENDENT CLASS ALBUMS · PCLOUD ARCHIVE</span>
              <span>MAP DATA © OPENSTREETMAP CONTRIBUTORS</span>
            </div>
          </div>
        </footer>`;
    }

    // Inject Modal & Lightbox overlays once
    if (!document.getElementById("species-modal")) {
      const overlays = document.createElement("div");
      overlays.innerHTML = `
        <div id="species-modal" class="modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="modal-species-name">
          <div class="modal-dialog journal-card">
            <button type="button" class="modal-close" id="modal-close-btn" aria-label="關閉觀察卡">✕</button>
            <div class="modal-body" id="species-modal-content"></div>
          </div>
        </div>

        <div id="photo-lightbox" class="lightbox-backdrop hidden" role="dialog" aria-modal="true" aria-label="全螢幕照片檢視">
          <button type="button" class="lightbox-close" id="lightbox-close-btn" aria-label="關閉燈箱">✕</button>
          <button type="button" class="lightbox-nav lightbox-prev" id="lightbox-prev-btn" aria-label="上一張照片">‹</button>
          <div class="lightbox-stage">
            <div class="lightbox-spinner hidden" id="lightbox-spinner">載入高解析照片中…</div>
            <img id="lightbox-img" src="" alt="" />
            <div class="lightbox-caption-bar">
              <div class="lightbox-caption-text">
                <strong id="lightbox-title"></strong>
                <span id="lightbox-caption"></span>
              </div>
              <span class="lightbox-counter" id="lightbox-counter">1 / 1</span>
            </div>
          </div>
          <button type="button" class="lightbox-nav lightbox-next" id="lightbox-next-btn" aria-label="下一張照片">›</button>
        </div>`;
      document.body.appendChild(overlays);
    }
  }

  // ---------- Modal & Lightbox Controllers ----------
  let lightboxItems = [];
  let lightboxIndex = 0;

  function openLightbox(items, startIndex = 0) {
    if (!items || !items.length) return;
    lightboxItems = items;
    lightboxIndex = startIndex;
    const lightboxEl = document.getElementById("photo-lightbox");
    lightboxEl.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    updateLightboxView();
  }

  function updateLightboxView() {
    const item = lightboxItems[lightboxIndex];
    if (!item) return;

    const img = document.getElementById("lightbox-img");
    const spinner = document.getElementById("lightbox-spinner");
    spinner.classList.remove("hidden");
    img.style.opacity = "0.35";
    img.onload = () => {
      spinner.classList.add("hidden");
      img.style.opacity = "1";
    };
    img.onerror = () => {
      spinner.classList.add("hidden");
      img.style.opacity = "1";
    };
    img.src = item.full;
    img.alt = item.title || "";
    document.getElementById("lightbox-title").textContent = item.title || "";
    document.getElementById("lightbox-caption").textContent = item.caption || "";
    document.getElementById("lightbox-counter").textContent = `${lightboxIndex + 1} / ${lightboxItems.length}`;

    const multi = lightboxItems.length > 1;
    document.getElementById("lightbox-prev-btn").classList.toggle("hidden", !multi);
    document.getElementById("lightbox-next-btn").classList.toggle("hidden", !multi);
  }

  function stepLightbox(delta) {
    if (lightboxItems.length <= 1) return;
    lightboxIndex = (lightboxIndex + delta + lightboxItems.length) % lightboxItems.length;
    updateLightboxView();
  }

  function closeLightbox() {
    const lightboxEl = document.getElementById("photo-lightbox");
    const modalEl = document.getElementById("species-modal");
    lightboxEl.classList.add("hidden");
    if (modalEl.classList.contains("hidden")) {
      document.body.style.overflow = "";
    }
  }

  function openSpeciesModal(store, speciesId, initialLessonId = null) {
    const sp = store.speciesMap[speciesId];
    if (!sp) return;

    const cat = store.categoryMap[sp.category];
    const origin = store.originStatuses[sp.origin];
    const photos = sp.photos || [];
    let activePhotoIdx = 0;

    if (initialLessonId) {
      const idx = photos.findIndex((p) => p.lessonId === initialLessonId);
      if (idx >= 0) activePhotoIdx = idx;
    }

    const modalEl = document.getElementById("species-modal");
    const modalBodyEl = document.getElementById("species-modal-content");

    function renderModalContent() {
      const current = photos[activePhotoIdx];
      modalBodyEl.innerHTML = `
        <div class="modal-hero-photo" id="modal-hero-trigger" title="點擊全螢幕放大">
          <img src="${esc(current.full)}" alt="${esc(sp.name)}" />
          <span class="zoom-hint-badge">FULLSCREEN · ${activePhotoIdx + 1} / ${photos.length}</span>
        </div>
        ${
          current.caption
            ? `<p class="modal-photo-caption">${esc(current.caption)}${
                current.date ? `（攝於 ${esc(current.date)}）` : ""
              }</p>`
            : ""
        }
        ${
          photos.length > 1
            ? `<div class="modal-thumbs">
                ${photos
                  .map(
                    (p, idx) => `
                    <button type="button" class="modal-thumb-btn ${idx === activePhotoIdx ? "active" : ""}" data-modal-thumb="${idx}" aria-label="切換第 ${idx + 1} 張照片">
                      <img src="${esc(p.thumb)}" alt="${esc(sp.name)} 照片 ${idx + 1}" />
                    </button>`
                  )
                  .join("")}
              </div>`
            : ""
        }

        <div class="modal-inner-content">
          <div class="modal-header-block">
            <div class="modal-badges">
              ${
                cat
                  ? `<span class="cat-badge" style="background:${cat.softBg}; color:${cat.color};">${esc(cat.label)}</span>`
                  : ""
              }
              ${
                origin
                  ? `<span class="origin-badge ${origin.className}">${esc(origin.label)}</span>`
                  : ""
              }
              <span class="conservation-badge">${esc(sp.conservation)}</span>
            </div>
            <h2 class="modal-title" id="modal-species-name">${esc(sp.name)}</h2>
            <p class="modal-sci-line">
              <em>${esc(sp.scientificName)}</em> · ${esc(sp.englishName)} · ${esc(sp.family)}
            </p>
          </div>

          <div class="spec-grid">
            <div class="spec-item">
              <span class="spec-label">SPEC 01 · 外觀特徵</span>
              <p class="spec-value">${esc(sp.appearance)}</p>
            </div>
            <div class="spec-item">
              <span class="spec-label">SPEC 02 · 食性與角色</span>
              <p class="spec-value">${esc(sp.diet)}</p>
            </div>
            <div class="spec-item">
              <span class="spec-label">SPEC 03 · 棲地環境</span>
              <p class="spec-value">${esc(sp.habitat)}</p>
            </div>
            <div class="spec-item">
              <span class="spec-label">SPEC 04 · 出沒季節</span>
              <p class="spec-value">${esc(sp.season)}</p>
            </div>
          </div>

          <div class="modal-story">
            <h3 class="modal-section-title">認識這位自然鄰居</h3>
            <p>${esc(sp.description)}</p>
          </div>

          <div class="callout-box callout-funfact">
            <h4>你知道嗎？</h4>
            <p>${esc(sp.funFact)}</p>
          </div>

          ${
            sp.safetyTip
              ? `<div class="callout-box callout-safety">
                  <h4>戶外觀察安全提醒</h4>
                  <p>${esc(sp.safetyTip)}</p>
                </div>`
              : ""
          }

          ${
            sp.discussionQuestions?.length
              ? `<div class="callout-box callout-discuss">
                  <h4>給家長與老師的延伸提問</h4>
                  <ul>${sp.discussionQuestions.map((q) => `<li>${esc(q)}</li>`).join("")}</ul>
                </div>`
              : ""
          }

          <div class="sightings-log">
            <h3 class="modal-section-title">田野遇見紀錄（共 ${sp.sightings.length} 次）</h3>
            ${sp.sightings
              .map((s) => {
                const loc = store.locationMap[s.locationId];
                return `
                  <div class="sighting-entry">
                    <span class="sighting-date">${esc(s.date)}</span>
                    <a href="lessons.html?id=${encodeURIComponent(s.lessonId)}" class="sighting-lesson-link">NO.${String(s.lessonNumber).padStart(2, "0")}</a>
                    <span class="sighting-place">${esc(loc ? `${loc.name}（${loc.region}）` : s.locationId)}</span>
                    <span>${esc(s.note)}</span>
                  </div>`;
              })
              .join("")}
          </div>
        </div>
      `;

      modalBodyEl.querySelectorAll("[data-modal-thumb]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activePhotoIdx = Number(btn.dataset.modalThumb);
          renderModalContent();
        });
      });

      const heroTrigger = document.getElementById("modal-hero-trigger");
      if (heroTrigger) {
        heroTrigger.addEventListener("click", () => {
          const items = photos.map((p) => ({
            title: sp.name,
            full: p.full,
            caption: p.caption
          }));
          openLightbox(items, activePhotoIdx);
        });
      }
    }

    renderModalContent();
    modalEl.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeSpeciesModal() {
    const modalEl = document.getElementById("species-modal");
    const lightboxEl = document.getElementById("photo-lightbox");
    modalEl.classList.add("hidden");
    if (lightboxEl.classList.contains("hidden")) {
      document.body.style.overflow = "";
    }
  }

  function bindGlobalOverlayEvents(store) {
    const modalEl = document.getElementById("species-modal");
    const lightboxEl = document.getElementById("photo-lightbox");

    document.addEventListener("click", (e) => {
      const speciesTrigger = e.target.closest("[data-open-species]");
      if (speciesTrigger) {
        openSpeciesModal(
          store,
          speciesTrigger.dataset.openSpecies,
          speciesTrigger.dataset.lessonId || null
        );
      }
    });

    document.getElementById("modal-close-btn").addEventListener("click", closeSpeciesModal);
    modalEl.addEventListener("click", (e) => {
      if (e.target === modalEl) closeSpeciesModal();
    });

    document.getElementById("lightbox-close-btn").addEventListener("click", closeLightbox);
    document.getElementById("lightbox-prev-btn").addEventListener("click", () => stepLightbox(-1));
    document.getElementById("lightbox-next-btn").addEventListener("click", () => stepLightbox(1));
    lightboxEl.addEventListener("click", (e) => {
      if (e.target === lightboxEl) closeLightbox();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!lightboxEl.classList.contains("hidden")) {
          closeLightbox();
        } else if (!modalEl.classList.contains("hidden")) {
          closeSpeciesModal();
        }
        return;
      }
      if (!lightboxEl.classList.contains("hidden")) {
        if (e.key === "ArrowLeft") stepLightbox(-1);
        if (e.key === "ArrowRight") stepLightbox(1);
        return;
      }
      if ((e.key === "Enter" || e.key === " ") && document.activeElement?.dataset?.openSpecies) {
        e.preventDefault();
        openSpeciesModal(store, document.activeElement.dataset.openSpecies);
      }
    });

    let touchStartX = 0;
    lightboxEl.addEventListener(
      "touchstart",
      (e) => {
        touchStartX = e.changedTouches[0].screenX;
      },
      { passive: true }
    );
    lightboxEl.addEventListener(
      "touchend",
      (e) => {
        const dx = e.changedTouches[0].screenX - touchStartX;
        if (Math.abs(dx) > 45) stepLightbox(dx < 0 ? 1 : -1);
      },
      { passive: true }
    );
  }

  // Render reusable Species Card HTML
  function renderSpeciesCardHtml(store, sp, lessonId = null) {
    const cat = store.categoryMap[sp.category];
    const origin = store.originStatuses[sp.origin];
    const meta = getSpeciesMeta(store, sp);
    const photos = lessonId
      ? sp.photos.filter((p) => p.lessonId === lessonId)
      : sp.photos;
    const cover = photos[0] || sp.photos[0];
    const photoCount = photos.length;

    return `
      <article class="journal-card species-card" data-open-species="${esc(sp.id)}" ${
        lessonId ? `data-lesson-id="${esc(lessonId)}"` : ""
      } tabindex="0" role="button" aria-label="開啟 ${esc(sp.name)} 的物種規格檔案">
        <div class="species-card-media">
          <img src="${esc(cover.thumb)}" alt="${esc(sp.name)}" loading="lazy" />
          ${
            origin
              ? `<span class="origin-badge ${origin.className} card-origin-pin">${esc(origin.short)}</span>`
              : ""
          }
          <span class="card-photo-count">${photoCount} 張</span>
        </div>
        <div class="species-card-body">
          <div class="species-card-top">
            ${
              cat
                ? `<span class="cat-badge" style="background:${cat.softBg}; color:${cat.color};">${esc(cat.label)}</span>`
                : ""
            }
            <span class="sighting-count-text">${lessonId ? "本場記錄" : `記錄 ${meta.sightingCount} 次`}</span>
          </div>
          <h3 class="species-card-name">${esc(sp.name)}</h3>
          <p class="species-card-sci">${esc(sp.scientificName)}</p>
          <p class="species-card-hook">${esc(sp.shortHook)}</p>
          <div class="species-card-footer">
            <span class="card-location-text">${esc(meta.locationNames.join(" · "))}</span>
            <span class="card-open-hint">檢視檔案 →</span>
          </div>
        </div>
      </article>`;
  }

  // Bootstrap helper called by every page
  function boot(activePage, onReady) {
    loadLessonScripts(CONFIG.lessonFiles || []).then(() => {
      const store = buildStore();
      renderSharedChrome(store, activePage);
      bindGlobalOverlayEvents(store);
      if (typeof onReady === "function") {
        onReady(store);
      }
    });
  }

  window.EcologyApp = {
    boot,
    esc,
    getSpeciesMeta,
    getLocationStats,
    renderSpeciesCardHtml,
    openSpeciesModal,
    openLightbox
  };
})();
