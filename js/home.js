/**
 * 首頁（index.html）邏輯 — 方向 4：Apple 產品發表會 Bento 模組風
 * - Apple Keynote 置中主舞台 ＋ 浮動膠囊切換列
 * - 標誌性 6 格不對稱深鈦黑 Bento Grid（最新出隊、85 種物種、測驗、場次、地點、極危特有種）
 * - 淺灰陶瓷底最新出隊精選影像牆
 * - 深黑台灣特有種精選展示卡
 */
window.EcologyApp.boot("home", (store) => {
  const { esc, openLightbox, openSpeciesModal } = window.EcologyApp;
  document.title = `${store.site.title}｜台灣生態田野檔案`;

  const latest = store.lessons[0];

  document.getElementById("hero-title").textContent = store.site.title;
  document.getElementById("hero-subtitle").textContent = store.site.subtitle;

  // 1. Apple Keynote Widescreen Stage + Floating Dynamic Pill Switcher
  const heroCandidates = [
    { id: "euphaea-formosa", tag: "台灣特有種 · 坪林北勢溪" },
    { id: "nuphar-shimadae", tag: "國家極危 · 台灣特有種" },
    { id: "histia-flabellicornis", tag: "日間警戒色斑蛾 · 合興車站" },
    { id: "trithemis-aurora", tag: "冬日埤塘 · 寶山小西湖" }
  ];

  const slides = heroCandidates
    .map((c) => {
      const sp = store.speciesMap[c.id];
      if (!sp?.photos?.[0]) return null;
      return {
        id: sp.id,
        name: sp.name.split("（")[0],
        scientificName: sp.scientificName || "",
        tag: c.tag,
        image: sp.photos[0].full || sp.photos[0].thumb
      };
    })
    .filter(Boolean)
    .slice(0, 3);

  const stageEl = document.getElementById("keynote-stage");
  const pillBarEl = document.getElementById("dynamic-pill-bar");
  const tagEl = document.getElementById("stage-species-tag");
  const nameEl = document.getElementById("stage-species-name");
  const sciEl = document.getElementById("stage-species-sci");
  const infoBtn = document.getElementById("stage-species-info");

  let activeSlide = 0;
  let slideTimer = null;

  function renderSlideInfo(idx) {
    const s = slides[idx];
    if (!s) return;
    if (tagEl) tagEl.textContent = s.tag;
    if (nameEl) nameEl.textContent = s.name;
    if (sciEl) sciEl.textContent = `${s.scientificName} · 點擊檢視物種卡 ›`;
  }

  function setHeroSlide(idx) {
    if (!slides.length) return;
    activeSlide = (idx + slides.length) % slides.length;
    stageEl.querySelectorAll(".keynote-slide-img").forEach((img, i) => {
      img.classList.toggle("active", i === activeSlide);
    });
    pillBarEl.querySelectorAll(".dynamic-pill-btn").forEach((btn, i) => {
      btn.classList.toggle("active", i === activeSlide);
      btn.setAttribute("aria-pressed", String(i === activeSlide));
    });
    renderSlideInfo(activeSlide);
  }

  function resetSlideTimer() {
    if (slideTimer) clearInterval(slideTimer);
    slideTimer = setInterval(() => setHeroSlide(activeSlide + 1), 6500);
  }

  if (slides.length && stageEl && pillBarEl) {
    const imgsHtml = slides
      .map(
        (s, i) =>
          `<img src="${esc(s.image)}" alt="${esc(s.name)}" class="keynote-slide-img ${i === 0 ? "active" : ""}" />`
      )
      .join("");
    stageEl.insertAdjacentHTML("afterbegin", imgsHtml);

    pillBarEl.innerHTML = slides
      .map(
        (s, i) =>
          `<button type="button" class="dynamic-pill-btn ${i === 0 ? "active" : ""}" data-keynote-slide="${i}" aria-pressed="${i === 0}">${esc(s.name)}</button>`
      )
      .join("");

    renderSlideInfo(0);

    pillBarEl.addEventListener("click", (e) => {
      e.stopPropagation();
      const btn = e.target.closest("[data-keynote-slide]");
      if (!btn) return;
      setHeroSlide(Number(btn.dataset.keynoteSlide));
      resetSlideTimer();
    });

    if (infoBtn) {
      infoBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const cur = slides[activeSlide];
        if (cur) openSpeciesModal(store, cur.id);
      });
    }

    stageEl.addEventListener("click", () => {
      const list = slides.map((s) => ({
        full: s.image,
        title: s.name,
        caption: `${s.scientificName} · ${s.tag}`
      }));
      openLightbox(list, activeSlide);
    });

    resetSlideTimer();
  }

  // 2. Signature 6-Tile Asymmetric Apple Bento Grid
  const endemicCount = store.species.filter((s) => s.origin === "endemic").length;
  const nativeCount = store.species.filter((s) => s.origin === "native").length;
  const invasiveCount = store.species.filter((s) => s.origin === "invasive").length;
  const latestLoc = latest ? store.locationMap[latest.locationId] : null;
  const latestCoverSp =
    (latest?.coverSpeciesId && store.speciesMap[latest.coverSpeciesId]) ||
    latest?.observations?.[0] ||
    null;
  const latestCoverImg =
    latestCoverSp?.photos?.[0]?.full ||
    latestCoverSp?.photos?.[0]?.thumb ||
    latest?.allPhotos?.[0]?.full ||
    "";

  const rareSp = store.speciesMap["nuphar-shimadae"] || store.species[0];
  const rareImg = rareSp?.photos?.[0]?.full || rareSp?.photos?.[0]?.thumb || "";

  const locNames = store.locations.slice(0, 6).map((l) => l.name.split("（")[0]);

  const bentoEl = document.getElementById("bento-grid");
  if (bentoEl) {
    bentoEl.innerHTML = `
      <!-- Tile 1 (Span 7 x 2): Giant Featured Latest Expedition Photo Tile -->
      <a href="lessons.html?id=${encodeURIComponent(latest?.id || "")}" class="bento-tile bento-span-7-tall">
        ${latestCoverImg ? `<img src="${esc(latestCoverImg)}" alt="${esc(latest?.title || "")}" class="bento-photo-bg" />` : ""}
        <div class="bento-photo-scrim" aria-hidden="true"></div>
        <div class="bento-photo-content">
          <span class="bento-pill">最新出隊 · NO.${String(latest?.number || 1).padStart(2, "0")} · ${esc(latest?.date || "")}</span>
          <div>
            <div class="bento-eyebrow" style="color: rgba(255,255,255,0.78);">${esc(latestLoc ? `${latestLoc.name} · ${latestLoc.region}` : "")}</div>
            <h3 class="bento-title bento-title-lg">${esc(latest?.title || "最新戶外生態紀錄")}</h3>
            <p class="bento-desc" style="color: rgba(245,245,247,0.82); max-width: 48ch;">本堂共收錄 ${latest?.photoCount || 0} 張微距實拍、${latest?.speciesCount || 0} 種自然物種，同生物自動整併成冊。</p>
            <span class="bento-link-cue">瀏覽本堂完整相簿 ›</span>
          </div>
        </div>
      </a>

      <!-- Tile 2 (Span 5): Species Collection Big Metric -->
      <a href="collection.html" class="bento-tile bento-span-5">
        <div>
          <div class="bento-eyebrow">SPECIES CATALOG · 跨場次統整</div>
          <div class="bento-big-num">${store.species.length}</div>
          <h3 class="bento-title">種已收錄台灣自然物種</h3>
        </div>
        <div>
          <div class="bento-mini-chips">
            <span class="bento-mini-chip">台灣特有種 ${endemicCount}</span>
            <span class="bento-mini-chip">原生種 ${nativeCount}</span>
            <span class="bento-mini-chip">外來種 ${invasiveCount}</span>
          </div>
          <span class="bento-link-cue">開啟物種圖鑑與圖表 ›</span>
        </div>
      </a>

      <!-- Tile 3 (Span 5): Interactive Kids Quiz Promo -->
      <a href="quiz.html" class="bento-tile bento-span-5">
        <div>
          <span class="bento-pill bento-pill-orange">國小生最愛 · 3 種挑戰模式</span>
          <h3 class="bento-title" style="margin-top: 14px;">自然小挑戰：猜猜這是誰？</h3>
          <p class="bento-desc">看圖猜蟲、生態線索推理、台灣特有種考驗，題庫自動同步全站 ${store.species.length} 種生物。</p>
        </div>
        <span class="bento-link-cue">立刻開始挑戰 ›</span>
      </a>

      <!-- Tile 4 (Span 4): Independent Class Albums Metric -->
      <a href="lessons.html" class="bento-tile bento-span-4">
        <div>
          <div class="bento-eyebrow">FIELD EXPEDITIONS</div>
          <div class="bento-big-num num-green">${String(store.lessons.length).padStart(2, "0")}</div>
          <h3 class="bento-title">堂獨立課程相簿</h3>
          <p class="bento-desc">累計 ${store.totalPhotos} 張實拍照片，依年份與場次完整歸檔。</p>
        </div>
        <span class="bento-link-cue">查看所有場次 ›</span>
      </a>

      <!-- Tile 5 (Span 4): Taiwan Map Coordinates -->
      <a href="map.html" class="bento-tile bento-span-4">
        <div>
          <div class="bento-eyebrow">EXPLORED LOCATIONS</div>
          <div class="bento-big-num num-orange">${String(store.locations.length).padStart(2, "0")}</div>
          <h3 class="bento-title">處走訪自然據點</h3>
          <div class="bento-mini-chips">
            ${locNames.map((n) => `<span class="bento-mini-chip">${esc(n)}</span>`).join("")}
          </div>
        </div>
        <span class="bento-link-cue">展開互動地圖 ›</span>
      </a>

      <!-- Tile 6 (Span 4): Rare Endemic Spotlight Photo Tile -->
      <button type="button" class="bento-tile bento-span-4" data-open-species="${esc(rareSp?.id || "")}" style="padding: 0;">
        ${rareImg ? `<img src="${esc(rareImg)}" alt="${esc(rareSp?.name || "")}" class="bento-photo-bg" />` : ""}
        <div class="bento-photo-scrim" aria-hidden="true"></div>
        <div class="bento-photo-content">
          <span class="bento-pill bento-pill-orange">國家極危 · 台灣特有種</span>
          <div>
            <h3 class="bento-title">${esc(rareSp?.name?.split("（")[0] || "")}</h3>
            <p class="bento-desc" style="color: rgba(245,245,247,0.82);">${esc(rareSp?.shortHook || "")}</p>
            <span class="bento-link-cue">檢視物種卡 ›</span>
          </div>
        </div>
      </button>
    `;
  }

  // 3. Light Ceramic Latest Expedition Photo Reel (6 Shots)
  if (latest) {
    const loc = store.locationMap[latest.locationId];
    const previewObs = latest.observations.slice(0, 6);
    const previewPhotos = previewObs.map((obs) => ({
      speciesId: obs.id,
      title: obs.name,
      shortName: obs.name.split("（")[0],
      thumb: obs.photos[0].thumb,
      full: obs.photos[0].full,
      caption: obs.photos[0].caption
    }));

    document.getElementById("latest-lesson-spotlight").innerHTML = `
      <div class="apple-dispatch-bar">
        <div class="adb-left">
          <div class="adb-meta">
            <span>NO.${String(latest.number).padStart(2, "0")}</span>
            <span>·</span>
            <span>${esc(latest.date)}</span>
            <span>·</span>
            <span>${esc(loc ? `${loc.name}（${loc.region}）` : "")}</span>
          </div>
          <h3 class="adb-title">${esc(latest.title)}</h3>
          <p class="adb-summary">${esc(latest.summary)}</p>
        </div>
        <div class="adb-actions">
          <a href="lessons.html?id=${encodeURIComponent(latest.id)}" class="btn btn-signal">
            全部 ${latest.photoCount} 張照片
          </a>
          ${
            latest.pcloudAlbumUrl
              ? `<a href="${esc(latest.pcloudAlbumUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">
                  pCloud 原圖
                </a>`
              : ""
          }
        </div>
      </div>

      <div class="apple-reel-grid">
        ${previewPhotos
          .map(
            (p, i) => `
              <button type="button" class="apple-reel-card" data-home-preview="${i}" aria-label="放大檢視 ${esc(p.title)}">
                <div class="apple-reel-img">
                  <img src="${esc(p.thumb)}" alt="${esc(p.title)}" loading="lazy" />
                </div>
                <div class="apple-reel-body">
                  <span class="apple-reel-name">${esc(p.shortName)}</span>
                  <span class="apple-reel-cue">放大檢視 ›</span>
                </div>
              </button>`
          )
          .join("")}
      </div>
    `;

    document.querySelectorAll("[data-home-preview]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openLightbox(previewPhotos, Number(btn.dataset.homePreview));
      });
    });
  }

  // 4. Space Black Curated Taiwan Endemic Showcase (4 Titanium Cards)
  const endemicIds = [
    "nuphar-shimadae",
    "euphaea-formosa",
    "diploderma-swinhonis",
    "herennia-tsoi"
  ];
  const showcaseSpecies = endemicIds
    .map((id) => store.speciesMap[id])
    .filter(Boolean);

  const showcaseEl = document.getElementById("specimen-showcase");
  if (showcaseEl && showcaseSpecies.length) {
    showcaseEl.innerHTML = showcaseSpecies
      .map((sp) => {
        const origin = store.originStatuses[sp.origin];
        return `
          <button type="button" class="specimen-plate" data-open-species="${esc(sp.id)}">
            <div class="sp-plate-img">
              <img src="${esc(sp.photos[0].thumb)}" alt="${esc(sp.name)}" loading="lazy" />
            </div>
            <div class="sp-plate-body">
              <span class="sp-plate-origin">${origin ? esc(origin.label) : "台灣特有種"}</span>
              <strong class="sp-plate-name">${esc(sp.name.split("（")[0])}</strong>
              <span class="sp-plate-sci">${esc(sp.scientificName)}</span>
              <p class="sp-plate-hook">${esc(sp.shortHook)}</p>
            </div>
          </button>`;
      })
      .join("");
  }
});
