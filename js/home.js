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

  // 1. Right-Anchored Editorial Cinema Hero — 10 Curated Text-Free Macro Photographs
  // Explicitly bound to visually verified clean horizontal frames (zero text overlays / zero hands)
  const heroCandidates = [
    {
      lessonId: "2026-07-pinglin",
      id: "euphaea-formosa",
      photoIndex: 0,
      tag: "台灣特有種 · 坪林北勢溪",
      note: "停棲於北勢溪石上的台灣特有種雄蟲",
      toneRgb: "17, 23, 22",
      glowRgb: "74, 58, 34",
      pos: "54% 46%"
    },
    {
      lessonId: "2026-09-yzu",
      id: "nuphar-shimadae",
      photoIndex: 2,
      tag: "國家極危 · 台灣特有種 · 元智大學",
      note: "浮葉池畔綻放的金黃水蓮花",
      toneRgb: "14, 24, 17",
      glowRgb: "64, 70, 24",
      pos: "50% 50%"
    },
    {
      lessonId: "2026-07-pinglin",
      id: "tirumala-septentrionis",
      photoIndex: 0,
      tag: "溪畔訪花 · 坪林北勢溪",
      note: "點綴青藍斑紋的蝴蝶輕落野花枝頭",
      toneRgb: "22, 28, 17",
      glowRgb: "76, 86, 40",
      pos: "58% 48%"
    },
    {
      lessonId: "2026-12-baoshan",
      id: "trithemis-aurora",
      photoIndex: 0,
      tag: "冬日埤塘 · 寶山小西湖",
      note: "在靜謐水岸蘆葦上歇腳的紫紅蜻蜓",
      toneRgb: "24, 25, 20",
      glowRgb: "82, 42, 54",
      pos: "50% 45%"
    },
    {
      lessonId: "2026-10-hexing",
      id: "histia-flabellicornis",
      photoIndex: 0,
      tag: "日間警戒色斑蛾 · 合興車站",
      note: "披著紅黑絲絨翅紋、白天活動的美麗斑蛾",
      toneRgb: "18, 24, 15",
      glowRgb: "76, 46, 28",
      pos: "46% 42%"
    },
    {
      lessonId: "2026-11-taoyuan",
      id: "daimio-tethys",
      photoIndex: 0,
      tag: "翠葉停棲 · 桃園孔廟",
      note: "墨褐翅面鑲嵌一道純白腰帶的玉帶弄蝶",
      toneRgb: "13, 27, 16",
      glowRgb: "40, 82, 36",
      pos: "44% 46%"
    },
    {
      lessonId: "2026-11-taoyuan",
      id: "argiope-aetheroides",
      photoIndex: 0,
      tag: "銀絲幾何美學 · 桃園孔廟",
      note: "在圓網中央以 X 字姿態守候的中形金蛛",
      toneRgb: "28, 20, 18",
      glowRgb: "84, 54, 44",
      pos: "46% 48%"
    },
    {
      lessonId: "2026-12-baoshan",
      id: "sphenomorphus-indicus",
      photoIndex: 0,
      tag: "林下日光浴 · 寶山小西湖",
      note: "鱗片閃耀古銅光澤的台灣常見林地蜓蜥",
      toneRgb: "22, 21, 20",
      glowRgb: "76, 62, 44",
      pos: "56% 42%"
    },
    {
      lessonId: "2026-12-baoshan",
      id: "camellia-japonica",
      photoIndex: 0,
      tag: "冬日綻放 · 寶山小西湖",
      note: "深綠濃葉間層疊盛開的粉紅山茶花",
      toneRgb: "14, 24, 17",
      glowRgb: "86, 44, 58",
      pos: "54% 48%"
    },
    {
      lessonId: "2024-12-daxi",
      id: "leucauge-magnifica",
      photoIndex: 0,
      tag: "林間銀絲 · 大溪生態課",
      note: "懸掛於翠綠林影中的金屬光澤大銀腹蛛",
      toneRgb: "19, 27, 17",
      glowRgb: "64, 82, 42",
      pos: "46% 48%"
    }
  ];

  function resolveHeroPhoto(c) {
    const lesson = store.lessons.find((l) => l.id === c.lessonId);
    const obs = lesson?.observations?.find((o) => o.id === c.id);
    const photo = obs?.photos?.[c.photoIndex ?? 0];
    if (photo) {
      return {
        name: (obs.name || "").split("（")[0],
        image: photo.full || photo.thumb
      };
    }
    const sp = store.speciesMap[c.id];
    const fallback = sp?.photos?.[0];
    if (!fallback) return null;
    return {
      name: sp.name.split("（")[0],
      image: fallback.full || fallback.thumb
    };
  }

  const slides = heroCandidates
    .map((c) => {
      const resolved = resolveHeroPhoto(c);
      if (!resolved?.image) return null;
      return {
        id: c.id,
        name: resolved.name,
        tag: c.tag,
        note: c.note,
        toneRgb: c.toneRgb,
        glowRgb: c.glowRgb,
        pos: c.pos || "center center",
        image: resolved.image
      };
    })
    .filter(Boolean);

  const heroEl = document.getElementById("cinema-hero");
  const backdropEl = document.getElementById("cinema-backdrop");
  const captionEl = document.getElementById("cinema-caption");
  const loadedSlides = new Set();
  let activeSlide = 0;

  function applySlideTone(slide) {
    if (!heroEl || !slide) return;
    heroEl.style.setProperty("--hero-tone-rgb", slide.toneRgb);
    heroEl.style.setProperty("--hero-glow-rgb", slide.glowRgb);
  }

  function ensureSlideLoaded(idx) {
    const norm = ((idx % slides.length) + slides.length) % slides.length;
    if (loadedSlides.has(norm)) return;
    const el = backdropEl.querySelector(`.cinema-slide[data-idx="${norm}"]`);
    if (el) {
      el.style.backgroundImage = `url('${slides[norm].image}')`;
      loadedSlides.add(norm);
    }
  }

  function renderCaption(idx) {
    if (!captionEl) return;
    const s = slides[idx];
    const num = String(idx + 1).padStart(2, "0");
    const total = String(slides.length).padStart(2, "0");
    captionEl.classList.add("is-swapping");
    window.setTimeout(() => {
      captionEl.innerHTML = `
        <div class="cc-kicker">${num} / ${total} · ${esc(s.tag)}</div>
        <div class="cc-name">${esc(s.name)}</div>
        <div class="cc-note">${esc(s.note)}</div>
      `;
      captionEl.classList.remove("is-swapping");
    }, 180);
  }

  function setHeroSlide(idx) {
    activeSlide = idx % slides.length;
    ensureSlideLoaded(activeSlide);
    ensureSlideLoaded(activeSlide + 1);
    applySlideTone(slides[activeSlide]);
    backdropEl.querySelectorAll(".cinema-slide").forEach((el, i) => {
      el.classList.toggle("active", i === activeSlide);
    });
    renderCaption(activeSlide);
  }

  if (slides.length) {
    applySlideTone(slides[0]);

    backdropEl.innerHTML = slides
      .map(
        (s, i) =>
          `<div class="cinema-slide ${i === 0 ? "active" : ""}" data-idx="${i}" style="background-position: ${esc(s.pos)};" role="img" aria-label="${esc(s.name)}"></div>`
      )
      .join("");

    // Load first two frames immediately; remaining frames preload one step ahead
    ensureSlideLoaded(0);
    ensureSlideLoaded(1);

    if (captionEl) {
      const s = slides[0];
      const total = String(slides.length).padStart(2, "0");
      captionEl.innerHTML = `
        <div class="cc-kicker">01 / ${total} · ${esc(s.tag)}</div>
        <div class="cc-name">${esc(s.name)}</div>
        <div class="cc-note">${esc(s.note)}</div>
      `;
    }

    setInterval(() => setHeroSlide(activeSlide + 1), 5400);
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
