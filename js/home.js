/**
 * 首頁（index.html）邏輯 — 方向 3：日本戶外自然雜誌編排風（BRUTUS / POPEYE / BE-PAL）
 * - 雜誌封面主視覺 ＋ 直排日系絲帶標籤 ＋ 底部 3 張縮圖切換卡
 * - 內嵌雜誌目錄（Contents）即時統計
 * - 牛皮紙底四大章節索引卡片
 * - 奶油紙底最新出隊特集報導 ＋ 印樣拼貼牆
 * - 小學館圖鑑風格珍稀物種精選
 */
window.EcologyApp.boot("home", (store) => {
  const { esc, openLightbox, openSpeciesModal } = window.EcologyApp;
  document.title = `${store.site.title}｜台灣戶外自然採集特輯`;

  const latest = store.lessons[0];
  const latestNo = latest ? String(latest.number).padStart(2, "0") : "01";

  const issueMetaEl = document.getElementById("zine-issue-meta");
  if (issueMetaEl) {
    issueMetaEl.textContent = `ISSUE NO.${latestNo} · ${store.species.length} SPECIES · ${store.totalPhotos} PHOTOS`;
  }
  const volBadgeEl = document.getElementById("zine-vol-badge");
  if (volBadgeEl) {
    volBadgeEl.textContent = `Issue No. ${latestNo} · Taiwan Outdoor Ecology`;
  }

  // 1. Magazine Cover Feature Photos (3 Curated Macro Plates)
  const heroCandidates = [
    { id: "euphaea-formosa", ribbon: "台灣特有種特寫", tag: "坪林北勢溪 · 台灣特有種" },
    { id: "nuphar-shimadae", ribbon: "國家極危水生花", tag: "元智戲綠溏 · 台灣特有種" },
    { id: "histia-flabellicornis", ribbon: "山城警戒色斑蛾", tag: "合興車站 · 日行性斑蛾" },
    { id: "trithemis-aurora", ribbon: "冬日埤塘紫紅蜻蜓", tag: "寶山小西湖 · 冬季紀錄" }
  ];

  const slides = heroCandidates
    .map((c) => {
      const sp = store.speciesMap[c.id];
      if (!sp?.photos?.[0]) return null;
      return {
        id: sp.id,
        name: sp.name.split("（")[0],
        scientificName: sp.scientificName || "",
        ribbon: c.ribbon,
        tag: c.tag,
        thumb: sp.photos[0].thumb,
        image: sp.photos[0].full || sp.photos[0].thumb
      };
    })
    .filter(Boolean)
    .slice(0, 3);

  const viewportEl = document.getElementById("zine-viewport");
  const tabsEl = document.getElementById("zine-slide-tabs");
  const stickerEl = document.getElementById("zine-cover-sticker");
  const ribbonEl = document.getElementById("zine-vertical-ribbon");
  const capTagEl = document.getElementById("zine-cap-tag");
  const capNameEl = document.getElementById("zine-cap-name");
  const capSubEl = document.getElementById("zine-cap-sub");
  const capBtn = document.getElementById("zine-cap-btn");

  let activeSlide = 0;
  let slideTimer = null;

  function renderSlideMeta(idx) {
    const s = slides[idx];
    if (!s) return;
    const num = String(idx + 1).padStart(2, "0");
    if (stickerEl) stickerEl.textContent = `COVER ${num} / 0${slides.length}`;
    if (ribbonEl) ribbonEl.textContent = s.ribbon;
    if (capTagEl) capTagEl.textContent = `圖鑑檔案 #${num}`;
    if (capNameEl) capNameEl.textContent = s.name;
    if (capSubEl) capSubEl.textContent = `${s.tag}（點我看介紹 →）`;
  }

  function setHeroSlide(idx) {
    if (!slides.length) return;
    activeSlide = (idx + slides.length) % slides.length;
    viewportEl.querySelectorAll(".zine-slide-img").forEach((img, i) => {
      img.classList.toggle("active", i === activeSlide);
    });
    tabsEl.querySelectorAll(".zine-slide-tab").forEach((btn, i) => {
      btn.classList.toggle("active", i === activeSlide);
      btn.setAttribute("aria-pressed", String(i === activeSlide));
    });
    renderSlideMeta(activeSlide);
  }

  function resetSlideTimer() {
    if (slideTimer) clearInterval(slideTimer);
    slideTimer = setInterval(() => setHeroSlide(activeSlide + 1), 6500);
  }

  if (slides.length && viewportEl && tabsEl) {
    viewportEl.innerHTML = slides
      .map(
        (s, i) =>
          `<img src="${esc(s.image)}" alt="${esc(s.name)}" class="zine-slide-img ${i === 0 ? "active" : ""}" />`
      )
      .join("");

    tabsEl.innerHTML = slides
      .map(
        (s, i) => `
          <button type="button" class="zine-slide-tab ${i === 0 ? "active" : ""}" data-zine-slide="${i}" aria-pressed="${i === 0}">
            <img src="${esc(s.thumb)}" alt="${esc(s.name)}" class="zst-thumb" />
            <span class="zst-meta">
              <span class="zst-num">COVER 0${i + 1}</span>
              <span class="zst-name">${esc(s.name)}</span>
            </span>
          </button>`
      )
      .join("");

    renderSlideMeta(0);

    tabsEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-zine-slide]");
      if (!btn) return;
      setHeroSlide(Number(btn.dataset.zineSlide));
      resetSlideTimer();
    });

    viewportEl.addEventListener("click", () => {
      const list = slides.map((s) => ({
        full: s.image,
        title: s.name,
        caption: `${s.scientificName} · ${s.tag}`
      }));
      openLightbox(list, activeSlide);
    });

    if (capBtn) {
      capBtn.addEventListener("click", () => {
        const cur = slides[activeSlide];
        if (cur) openSpeciesModal(store, cur.id);
      });
    }

    resetSlideTimer();
  }

  document.getElementById("hero-title").textContent = store.site.title;
  document.getElementById("hero-subtitle").textContent = store.site.subtitle;

  // 2. Built-in Magazine Table of Contents (Live Clickable Archive Index)
  const tocRows = [
    {
      num: "01",
      label: "每次生態課獨立相簿",
      val: `${String(store.lessons.length).padStart(2, "0")} 堂 · ${store.totalPhotos} 張`,
      href: "lessons.html"
    },
    {
      num: "02",
      label: "跨課程生物圖鑑與統計",
      val: `${String(store.species.length).padStart(2, "0")} 種生物`,
      href: "collection.html"
    },
    {
      num: "03",
      label: "戶外走訪探險足跡地圖",
      val: `${String(store.locations.length).padStart(2, "0")} 處據點`,
      href: "map.html"
    },
    {
      num: "04",
      label: "小朋友自然觀察小挑戰",
      val: "3 種遊戲模式",
      href: "quiz.html"
    }
  ];

  const tocEl = document.getElementById("zine-toc-list");
  if (tocEl) {
    tocEl.innerHTML = tocRows
      .map(
        (r) => `
          <a href="${r.href}" class="zine-toc-row">
            <span class="toc-left">
              <span class="toc-num">${r.num}</span>
              <span class="toc-label">${esc(r.label)}</span>
            </span>
            <span class="toc-val">${esc(r.val)}</span>
          </a>`
      )
      .join("");
  }

  // 3. Four Magazine Chapters Directory
  const endemicCount = store.species.filter((s) => s.origin === "endemic").length;
  const invasiveCount = store.species.filter((s) => s.origin === "invasive").length;
  const portals = [
    {
      num: "Ch.01",
      href: "lessons.html",
      kicker: "EXPEDITIONS",
      title: "探險紀錄與相簿",
      desc: "像翻閱雜誌過刊一樣，依年份與場次瀏覽每一次戶外生態課相簿，同生物自動整併成冊，點選即可全螢幕展開。",
      stat: `${store.lessons.length} 堂 · ${store.totalPhotos} 張影像`,
      cta: "翻閱 →"
    },
    {
      num: "Ch.02",
      href: "collection.html",
      kicker: "FIELD GUIDE",
      title: "物種圖鑑與統計",
      desc: "跨場次自動彙整全部觀察物種，支援 9 大分類長條圖、台灣特有種與外來客篩選，以及可排序統計總表。",
      stat: `${store.species.length} 種 · ${endemicCount} 特有 · ${invasiveCount} 外來`,
      cta: "查圖鑑 →"
    },
    {
      num: "Ch.03",
      href: "map.html",
      kicker: "FIELD ATLAS",
      title: "探險足跡地圖",
      desc: "在彩繪互動地圖上標記每一處走訪過的山城、溪谷與埤塘，點擊座標立即展開出隊次數與當地生物清單。",
      stat: `${store.locations.length} 處自然據點`,
      cta: "看地圖 →"
    },
    {
      num: "Ch.04",
      href: "quiz.html",
      kicker: "QUIZ ZINE",
      title: "自然小挑戰",
      desc: "專為國小生設計的趣味生態測驗：看圖猜蟲、自然線索推理與特有種考驗，答完還能領取專屬探險家認定證。",
      stat: `${store.species.length} 題庫 · 3 種模式`,
      cta: "開始玩 →"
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

  // 4. Feature Story Spread (Latest Lesson + Magazine Contact Collage)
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
            <span class="dispatch-badge">ISSUE NO.${String(latest.number).padStart(2, "0")}</span>
            <span>${esc(latest.date)}</span>
            <span>${esc(loc ? `${loc.name} · ${loc.region}` : "")}</span>
          </div>
          <h3 class="dispatch-title">${esc(latest.title)}</h3>
          <p class="dispatch-summary">${esc(latest.summary)}</p>

          <div class="dispatch-highlights">
            <h4>FIELD MEMO · 本回觀察筆記</h4>
            <ul>
              ${latest.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}
            </ul>
          </div>

          <div class="dispatch-actions">
            <a href="lessons.html?id=${encodeURIComponent(latest.id)}" class="btn btn-signal">
              翻閱全部 ${latest.photoCount} 張實拍 →
            </a>
            ${
              latest.pcloudAlbumUrl
                ? `<a href="${esc(latest.pcloudAlbumUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">
                    pCloud 高畫質相簿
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
                    <span class="shot-frame-num">#0${i + 1}</span>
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

  // 5. Illustrated Field Guide Plates (4 Curated Endemic Specimens)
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
                <span class="sp-plate-code">No.0${idx + 1}</span>
                <span class="sp-plate-origin">${origin ? esc(origin.label) : "自然圖鑑"}</span>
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
