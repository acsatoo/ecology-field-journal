/**
 * 首頁（index.html）邏輯 — 戶外探險車展廳風格 (Rivian / Land Rover × NatGeo)
 * - 滿版 3 組微距大圖輪播 Hero ＋ 底部細線規格數據條
 * - 四大單元建築格線索引
 * - 深墨展廳最新田野紀錄與 6 張發光微距影像牆
 * - 珍稀與代表物種精選
 */
window.EcologyApp.boot("home", (store) => {
  const { esc, openLightbox } = window.EcologyApp;
  document.title = `${store.site.title}｜台灣生態田野檔案`;

  const latest = store.lessons[0];

  // 1. Right-Anchored Editorial Cinema Hero with Per-Slide Harmonized Ambient Tone
  const heroCandidates = [
    {
      id: "euphaea-formosa",
      tag: "台灣特有種 · 坪林北勢溪",
      toneRgb: "16, 23, 18",
      glowRgb: "64, 48, 24",
      pos: "55% 44%"
    },
    {
      id: "nuphar-shimadae",
      tag: "國家極危 · 台灣特有種",
      toneRgb: "15, 24, 17",
      glowRgb: "54, 62, 24",
      pos: "50% 34%"
    },
    {
      id: "histia-flabellicornis",
      tag: "日間警戒色斑蛾 · 合興車站",
      toneRgb: "13, 20, 22",
      glowRgb: "24, 46, 50",
      pos: "52% 45%"
    },
    {
      id: "trithemis-aurora",
      tag: "冬日埤塘 · 寶山小西湖",
      toneRgb: "19, 17, 20",
      glowRgb: "62, 34, 42",
      pos: "52% 45%"
    }
  ];

  const slides = heroCandidates
    .map((c) => {
      const sp = store.speciesMap[c.id];
      if (!sp?.photos?.[0]) return null;
      return {
        id: sp.id,
        name: sp.name.split("（")[0],
        tag: c.tag,
        toneRgb: c.toneRgb,
        glowRgb: c.glowRgb,
        pos: c.pos || "center center",
        image: sp.photos[0].full || sp.photos[0].thumb
      };
    })
    .filter(Boolean)
    .slice(0, 3);

  const heroEl = document.getElementById("cinema-hero");
  const backdropEl = document.getElementById("cinema-backdrop");
  const switcherEl = document.getElementById("cinema-switcher");
  let activeSlide = 0;
  let slideTimer = null;

  function applySlideTone(slide) {
    if (!heroEl || !slide) return;
    heroEl.style.setProperty("--hero-tone-rgb", slide.toneRgb);
    heroEl.style.setProperty("--hero-glow-rgb", slide.glowRgb);
  }

  function setHeroSlide(idx) {
    activeSlide = idx % slides.length;
    applySlideTone(slides[activeSlide]);
    backdropEl.querySelectorAll(".cinema-slide").forEach((el, i) => {
      el.classList.toggle("active", i === activeSlide);
    });
    switcherEl.querySelectorAll(".cinema-slide-btn").forEach((btn, i) => {
      btn.classList.toggle("active", i === activeSlide);
      btn.setAttribute("aria-pressed", String(i === activeSlide));
    });
  }

  if (slides.length) {
    applySlideTone(slides[0]);

    backdropEl.innerHTML = slides
      .map(
        (s, i) =>
          `<div class="cinema-slide ${i === 0 ? "active" : ""}" style="background-image: url('${esc(s.image)}'); background-position: ${esc(s.pos)};" role="img" aria-label="${esc(s.name)}"></div>`
      )
      .join("");

    switcherEl.innerHTML = slides
      .map(
        (s, i) => `
          <button type="button" class="cinema-slide-btn ${i === 0 ? "active" : ""}" data-hero-slide="${i}" aria-pressed="${i === 0}">
            <span class="cs-num">0${i + 1}</span>
            <span class="cs-meta">
              <span class="cs-name">${esc(s.name)}</span>
              <span class="cs-tag">${esc(s.tag)}</span>
            </span>
          </button>`
      )
      .join("");

    switcherEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-hero-slide]");
      if (!btn) return;
      setHeroSlide(Number(btn.dataset.heroSlide));
      if (slideTimer) clearInterval(slideTimer);
      slideTimer = setInterval(() => setHeroSlide(activeSlide + 1), 6500);
    });

    slideTimer = setInterval(() => setHeroSlide(activeSlide + 1), 6500);
  }

  document.getElementById("hero-title").textContent = store.site.title;
  document.getElementById("hero-subtitle").textContent = store.site.subtitle;

  // 2. Telemetry Spec Bar (Automotive-style stats)
  const telemetry = [
    { value: String(store.species.length).padStart(2, "0"), zh: "已收錄物種", en: "SPECIES RECORDED" },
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

  // 3. Architectural 4-Column Portal Index
  const endemicCount = store.species.filter((s) => s.origin === "endemic").length;
  const invasiveCount = store.species.filter((s) => s.origin === "invasive").length;
  const portals = [
    {
      num: "01",
      href: "lessons.html",
      kicker: "EXPEDITIONS",
      title: "探險紀錄與相簿",
      desc: "按年份與場次瀏覽每一次戶外生態課的獨立影像目錄，同生物自動整併成冊，點選即可全螢幕展開。",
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
      desc: "在互動地圖上標記每一處走訪過的溪谷、埤塘與山城步道，即時對應出隊次數與當地物種名錄。",
      stat: `${store.locations.length} 處自然據點`,
      cta: "展開 →"
    },
    {
      num: "04",
      href: "quiz.html",
      kicker: "CHALLENGE",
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

  // 4. Dark Showroom Latest Expedition Dispatch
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
            <h4>FIELD HIGHLIGHTS · 本場觀察亮點</h4>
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
                ? `<a href="${esc(latest.pcloudAlbumUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost-light">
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
                <button type="button" class="dispatch-shot" data-home-preview="${i}" aria-label="全螢幕放大 ${esc(p.title)}">
                  <img src="${esc(p.thumb)}" alt="${esc(p.title)}" loading="lazy" />
                  <span class="dispatch-shot-label">${esc(p.shortName)}</span>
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

  // 5. Curated Endemic & Rare Specimen Plates (4 cards)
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
              <span class="sp-plate-origin">${origin ? esc(origin.label) : "SPECIMEN"}</span>
            </div>
            <div class="sp-plate-body">
              <strong class="sp-plate-name">${esc(sp.name.split("（")[0])}</strong>
              <span class="sp-plate-sci">${esc(sp.scientificName)}</span>
              <p class="sp-plate-hook">${esc(sp.shortHook)}</p>
            </div>
          </button>`;
      })
      .join("");
  }
});
