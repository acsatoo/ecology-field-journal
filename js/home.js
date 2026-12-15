/**
 * 首頁（index.html）邏輯 — 方向 2：保時捷／Polestar 極簡白底藝廊策展風
 * - 純白左右策展舞台：無遮罩大尺寸自然微距裱框印樣 ＋ 底部美術館解說牌
 * - 細線四欄規格數據矩陣
 * - 四大單元瑞士建築格線索引
 * - 清水灰最新出隊不對稱印樣牆（文字置於圖下，不遮擋畫面）
 * - 美術館裱框台灣特有種精選牆
 */
window.EcologyApp.boot("home", (store) => {
  const { esc, openLightbox, openSpeciesModal } = window.EcologyApp;
  document.title = `${store.site.title}｜台灣生態田野策展檔案`;

  const latest = store.lessons[0];

  // 1. Split-Gallery Exhibition Print Switcher (Unobstructed Luminous Prints)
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
        image: sp.photos[0].full || sp.photos[0].thumb,
        caption: sp.photos[0].caption || sp.shortHook || ""
      };
    })
    .filter(Boolean)
    .slice(0, 3);

  const viewportEl = document.getElementById("hero-print-viewport");
  const controlsEl = document.getElementById("hero-placard-controls");
  const editionEl = document.getElementById("hero-edition-label");
  const plateCodeEl = document.getElementById("placard-plate-code");
  const placardNameEl = document.getElementById("placard-name");
  const placardSciEl = document.getElementById("placard-sci");
  const placardTagEl = document.getElementById("placard-tag");
  const placardBtn = document.getElementById("hero-placard-caption");

  let activeSlide = 0;
  let slideTimer = null;

  function renderSlideMeta(idx) {
    const s = slides[idx];
    if (!s) return;
    const plateNum = String(idx + 1).padStart(2, "0");
    const totalNum = String(slides.length).padStart(2, "0");
    if (editionEl) editionEl.textContent = `EDITION 2024 — 2026 · PLATE ${plateNum} / ${totalNum}`;
    if (plateCodeEl) plateCodeEl.textContent = `PLATE ${plateNum} · CLICK FOR SPEC SHEET`;
    if (placardNameEl) placardNameEl.textContent = s.name;
    if (placardSciEl) placardSciEl.textContent = s.scientificName;
    if (placardTagEl) placardTagEl.textContent = s.tag;
  }

  function setHeroSlide(idx) {
    if (!slides.length) return;
    activeSlide = (idx + slides.length) % slides.length;
    viewportEl.querySelectorAll(".hero-slide-img").forEach((img, i) => {
      img.classList.toggle("active", i === activeSlide);
    });
    controlsEl.querySelectorAll("[data-hero-idx]").forEach((btn, i) => {
      btn.classList.toggle("active", i === activeSlide);
      btn.setAttribute("aria-pressed", String(i === activeSlide));
    });
    renderSlideMeta(activeSlide);
  }

  function resetSlideTimer() {
    if (slideTimer) clearInterval(slideTimer);
    slideTimer = setInterval(() => setHeroSlide(activeSlide + 1), 6500);
  }

  if (slides.length && viewportEl && controlsEl) {
    const imgsHtml = slides
      .map(
        (s, i) =>
          `<img src="${esc(s.image)}" alt="${esc(s.name)}" class="hero-slide-img ${i === 0 ? "active" : ""}" />`
      )
      .join("");
    viewportEl.insertAdjacentHTML("afterbegin", imgsHtml);

    controlsEl.innerHTML = `
      <button type="button" class="plate-nav-btn" data-hero-step="-1" aria-label="上一幅作品">←</button>
      ${slides
        .map(
          (s, i) =>
            `<button type="button" class="plate-nav-btn ${i === 0 ? "active" : ""}" data-hero-idx="${i}" aria-pressed="${i === 0}" aria-label="切換至 ${esc(s.name)}">0${i + 1}</button>`
        )
        .join("")}
      <button type="button" class="plate-nav-btn" data-hero-step="1" aria-label="下一幅作品">→</button>
    `;

    renderSlideMeta(0);

    controlsEl.addEventListener("click", (e) => {
      const idxBtn = e.target.closest("[data-hero-idx]");
      if (idxBtn) {
        setHeroSlide(Number(idxBtn.dataset.heroIdx));
        resetSlideTimer();
        return;
      }
      const stepBtn = e.target.closest("[data-hero-step]");
      if (stepBtn) {
        setHeroSlide(activeSlide + Number(stepBtn.dataset.heroStep));
        resetSlideTimer();
      }
    });

    viewportEl.addEventListener("click", () => {
      const lightboxList = slides.map((s) => ({
        full: s.image,
        title: s.name,
        caption: `${s.scientificName} · ${s.tag}`
      }));
      openLightbox(lightboxList, activeSlide);
    });

    if (placardBtn) {
      placardBtn.addEventListener("click", () => {
        const current = slides[activeSlide];
        if (current) openSpeciesModal(store, current.id);
      });
    }

    resetSlideTimer();
  }

  document.getElementById("hero-title").textContent = store.site.title;
  document.getElementById("hero-subtitle").textContent = store.site.subtitle;

  // 2. Swiss Hairline Telemetry Matrix
  const telemetry = [
    { value: String(store.species.length).padStart(2, "0"), zh: "已收錄物種", en: "SPECIES CATALOGUED" },
    { value: String(store.locations.length).padStart(2, "0"), zh: "走訪據點", en: "FIELD LOCATIONS" },
    { value: String(store.lessons.length).padStart(2, "0"), zh: "生態出隊場次", en: "EXPEDITIONS" },
    { value: String(store.totalPhotos), zh: "高解析自然照", en: "CAPTURED FRAMES" }
  ];

  document.getElementById("kpi-stamps").innerHTML = telemetry
    .map(
      (t) => `
        <div class="telemetry-cell">
          <span class="telemetry-val">${esc(t.value)}</span>
          <span class="telemetry-labels">
            <span class="telemetry-zh">${esc(t.zh)}</span>
            <span class="telemetry-en">${esc(t.en)}</span>
          </span>
        </div>`
    )
    .join("");

  // 3. Four-Column Swiss Index Matrix
  const endemicCount = store.species.filter((s) => s.origin === "endemic").length;
  const invasiveCount = store.species.filter((s) => s.origin === "invasive").length;
  const portals = [
    {
      num: "01",
      href: "lessons.html",
      kicker: "EXPEDITIONS",
      title: "探險紀錄與相簿",
      desc: "依年份與場次瀏覽每一次戶外生態課的獨立影像目錄，同生物自動整併成冊，點選即可全螢幕展開。",
      stat: `${store.lessons.length} 堂 · ${store.totalPhotos} 張影像`,
      cta: "開啟 →"
    },
    {
      num: "02",
      href: "collection.html",
      kicker: "COLLECTION",
      title: "物種圖鑑與統計",
      desc: "跨場次自動統整所有觀察物種，支援 9 大分類長條圖、原生與外來種篩選，以及可排序規格總表。",
      stat: `${store.species.length} 種 · ${endemicCount} 特有 · ${invasiveCount} 外來`,
      cta: "檢視 →"
    },
    {
      num: "03",
      href: "map.html",
      kicker: "COORDINATES",
      title: "探險足跡地圖",
      desc: "在極簡互動地圖上標記每一處走訪過的溪谷、埤塘與山城步道，即時對應出隊次數與當地物種名錄。",
      stat: `${store.locations.length} 處自然據點`,
      cta: "展開 →"
    },
    {
      num: "04",
      href: "quiz.html",
      kicker: "ASSESSMENT",
      title: "自然小挑戰",
      desc: "專為小朋友設計的互動猜蟲測驗：看圖辨識、自然線索推理與台灣特有種考驗，自動同步全站題庫。",
      stat: `${store.species.length} 題庫 · 3 種模式`,
      cta: "開始 →"
    }
  ];

  document.getElementById("portal-cards").innerHTML = portals
    .map(
      (p) => `
        <a href="${p.href}" class="arch-portal-card">
          <div class="ap-head">
            <span class="ap-index">${p.num}</span>
            <span class="ap-kicker">${p.kicker}</span>
          </div>
          <h3 class="ap-title">${esc(p.title)}</h3>
          <p class="ap-desc">${esc(p.desc)}</p>
          <div class="ap-footer">
            <span class="ap-stat">${esc(p.stat)}</span>
            <span class="ap-arrow">${esc(p.cta)}</span>
          </div>
        </a>`
    )
    .join("");

  // 4. Latest Expedition Exhibition Spread + Asymmetric Contact Sheet (1 Lead + 4 Contact Prints)
  if (latest) {
    const loc = store.locationMap[latest.locationId];
    const previewObs = latest.observations.slice(0, 5);
    const previewPhotos = previewObs.map((obs) => ({
      speciesId: obs.id,
      title: obs.name,
      shortName: obs.name.split("（")[0],
      thumb: obs.photos[0].thumb,
      full: obs.photos[0].full,
      caption: obs.photos[0].caption
    }));

    document.getElementById("latest-lesson-spotlight").innerHTML = `
      <div class="dispatch-layout">
        <div class="dispatch-info">
          <div class="dispatch-meta-row">
            <span class="dispatch-badge">NO.${String(latest.number).padStart(2, "0")}</span>
            <span>${esc(latest.date)}</span>
            <span>${esc(loc ? `${loc.name} · ${loc.region}` : "")}</span>
          </div>
          <h3 class="dispatch-title">${esc(latest.title)}</h3>
          <p class="dispatch-summary">${esc(latest.summary)}</p>

          <div class="dispatch-highlights">
            <h4>FIELD NOTES · 本場觀察亮點</h4>
            <ul>
              ${latest.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}
            </ul>
          </div>

          <div class="dispatch-actions">
            <a href="lessons.html?id=${encodeURIComponent(latest.id)}" class="btn btn-signal">
              瀏覽全部 ${latest.photoCount} 張影像 →
            </a>
            ${
              latest.pcloudAlbumUrl
                ? `<a href="${esc(latest.pcloudAlbumUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">
                    pCloud 原圖相簿
                  </a>`
                : ""
            }
          </div>
        </div>

        <div class="dispatch-mosaic">
          ${previewPhotos
            .map(
              (p, i) => `
                <button type="button" class="dispatch-shot ${i === 0 ? "lead-shot" : ""}" data-home-preview="${i}" aria-label="全螢幕放大 ${esc(p.title)}">
                  <div class="dispatch-shot-frame">
                    <img src="${esc(i === 0 ? p.full : p.thumb)}" alt="${esc(p.title)}" loading="lazy" />
                  </div>
                  <div class="dispatch-shot-label">
                    <span>${esc(p.shortName)}</span>
                    <span class="shot-frame-num">F.0${i + 1}</span>
                  </div>
                </button>`
            )
            .join("")}
        </div>
      </div>`;

    document.querySelectorAll("[data-home-preview]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openLightbox(previewPhotos, Number(btn.dataset.homePreview));
      });
    });
  }

  // 5. Museum Specimen Wall (4 Matted Endemic Prints)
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
      .map((sp, idx) => {
        const origin = store.originStatuses[sp.origin];
        return `
          <button type="button" class="specimen-plate" data-open-species="${esc(sp.id)}">
            <div class="sp-plate-img">
              <div class="sp-plate-img-inner">
                <img src="${esc(sp.photos[0].thumb)}" alt="${esc(sp.name)}" loading="lazy" />
              </div>
            </div>
            <div class="sp-plate-body">
              <div class="sp-plate-meta-row">
                <span class="sp-plate-code">FIG. 0${idx + 1}</span>
                <span class="sp-plate-origin">${origin ? esc(origin.label) : "SPECIMEN"}</span>
              </div>
              <strong class="sp-plate-name">${esc(sp.name.split("（")[0])}</strong>
              <span class="sp-plate-sci">${esc(sp.scientificName)}</span>
              <p class="sp-plate-hook">${esc(sp.shortHook)}</p>
            </div>
          </button>`;
      })
      .join("");
  }
});
