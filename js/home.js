/**
 * 首頁（index.html）邏輯
 */
window.EcologyApp.boot("home", (store) => {
  const { esc, openLightbox } = window.EcologyApp;
  document.title = `${store.site.title}｜每月生態課觀察誌`;

  document.getElementById("hero-badge").textContent = store.site.badge;
  document.getElementById("hero-title").textContent = store.site.title;
  document.getElementById("hero-subtitle").textContent = store.site.subtitle;
  document.getElementById("hero-desc").textContent = store.site.description;

  // KPI Stamps
  const kpis = [
    { value: store.species.length, label: "已收集生物" },
    { value: store.locations.length, label: "走訪地點" },
    { value: store.lessons.length, label: "生態課堂數" },
    { value: store.totalPhotos, label: "自然紀錄照" }
  ];
  document.getElementById("kpi-stamps").innerHTML = kpis
    .map(
      (k) => `
      <div class="kpi-stamp">
        <span class="kpi-value">${k.value}</span>
        <span class="kpi-label">${esc(k.label)}</span>
      </div>`
    )
    .join("");

  // Featured 4 Polaroids from latest lesson
  const latest = store.lessons[0];
  const featuredIds = latest?.featuredSpeciesIds || [];
  let featured = featuredIds.map((id) => store.speciesMap[id]).filter(Boolean);
  if (featured.length < 4) featured = store.species.slice(0, 4);

  document.getElementById("hero-collage").innerHTML = featured
    .slice(0, 4)
    .map((sp) => {
      const cat = store.categoryMap[sp.category];
      return `
        <article class="polaroid-card" data-open-species="${esc(sp.id)}" tabindex="0" role="button" aria-label="查看 ${esc(sp.name)} 觀察卡">
          <div class="polaroid-img-wrap">
            <img src="${esc(sp.photos[0].thumb)}" alt="${esc(sp.name)}" loading="eager" />
          </div>
          <div class="polaroid-caption">
            <span class="polaroid-name">${esc(sp.name.split("（")[0])}</span>
            <span class="polaroid-tag">${cat ? `${cat.icon} ${esc(cat.label)}` : ""}</span>
          </div>
        </article>`;
    })
    .join("");

  // 3 Portal Cards
  const endemicCount = store.species.filter((s) => s.origin === "endemic").length;
  const invasiveCount = store.species.filter((s) => s.origin === "invasive").length;
  const portals = [
    {
      href: "lessons.html",
      icon: "📅",
      kicker: "CLASS ALBUMS",
      title: "每次課程紀錄與相簿",
      desc: "依月份自由切換每一次生態課的獨立照片目錄，瀏覽完整照片牆、課堂亮點與 pCloud 原圖相簿。",
      stat: `目前收錄 ${store.lessons.length} 堂課・${store.totalPhotos} 張照片`,
      cta: "選擇課程看照片 →"
    },
    {
      href: "collection.html",
      icon: "📊",
      kicker: "COLLECTION & STATS",
      title: "生物收集統整與圖鑑",
      desc: "跨課程自動彙整我們已經收集到哪些自然鄰居！支援分類長條圖、圖鑑卡片與可排序統計總表。",
      stat: `已收集 ${store.species.length} 種生物（含 ${endemicCount} 特有種、${invasiveCount} 外來種）`,
      cta: "前往收集統計表 →"
    },
    {
      href: "map.html",
      icon: "🗺️",
      kicker: "EXPLORATION MAP",
      title: "探險足跡與去過的地點",
      desc: "在互動地圖上插旗記錄每一處走訪過的埤塘、森林與步道，點擊旗幟查看造訪次數與當地物種。",
      stat: `已解鎖 ${store.locations.length} 個自然探險據點`,
      cta: "展開探險地圖 →"
    },
    {
      href: "quiz.html",
      icon: "🎯",
      kicker: "NATURE QUIZ GAME",
      title: "自然小挑戰：猜猜這是誰？",
      desc: "專為小朋友設計的互動猜蟲遊戲！看上課拍的真實照片猜名字、看線索推理，還有特有種大考驗。",
      stat: `自動同步 ${store.species.length} 種生物題庫・3 種玩法`,
      cta: "開始趣味挑戰 →"
    }
  ];

  document.getElementById("portal-cards").innerHTML = portals
    .map(
      (p) => `
      <a href="${p.href}" class="journal-card portal-card">
        <div class="portal-top">
          <span class="portal-icon">${p.icon}</span>
          <span class="portal-kicker">${p.kicker}</span>
        </div>
        <h3 class="portal-title">${esc(p.title)}</h3>
        <p class="portal-desc">${esc(p.desc)}</p>
        <div class="portal-stat">${esc(p.stat)}</div>
        <span class="portal-cta">${esc(p.cta)}</span>
      </a>`
    )
    .join("");

  // Latest Lesson Spotlight
  if (latest) {
    const loc = store.locationMap[latest.locationId];
    const previewPhotos = latest.observations.slice(0, 6).map((obs) => ({
      speciesId: obs.id,
      title: obs.name,
      thumb: obs.photos[0].thumb,
      full: obs.photos[0].full,
      caption: obs.photos[0].caption
    }));

    document.getElementById("latest-lesson-spotlight").innerHTML = `
      <article class="journal-card lesson-card">
        <div class="lesson-top">
          <div class="lesson-stamp-group">
            <span class="lesson-num-stamp">最新一堂｜第 ${String(latest.number).padStart(2, "0")} 堂課</span>
            <span class="lesson-date-stamp">${esc(latest.date)}</span>
            <span class="lesson-meta-chip">📍 ${esc(loc ? `${loc.name}（${loc.region}）` : latest.locationId)}</span>
            <span class="lesson-meta-chip">📁 ${esc(latest.folderName)}</span>
          </div>
          <a href="lessons.html?id=${encodeURIComponent(latest.id)}" class="btn btn-primary" style="padding:9px 18px; font-size:0.88rem;">
            📷 瀏覽本堂完整 ${latest.photoCount} 張照片 →
          </a>
        </div>

        <h3 class="lesson-title">${esc(latest.title)}</h3>
        <p class="lesson-summary">${esc(latest.summary)}</p>

        <div class="lesson-photo-strip home-preview-strip">
          ${previewPhotos
            .map(
              (item, idx) => `
              <div class="lesson-thumb-card" data-home-lightbox="${idx}" tabindex="0" role="button" aria-label="放大檢視 ${esc(item.title)}">
                <img src="${esc(item.thumb)}" alt="${esc(item.title)}" loading="lazy" />
                <div class="lesson-thumb-label">${esc(item.title.split("（")[0])}</div>
              </div>`
            )
            .join("")}
        </div>
      </article>`;

    document.querySelectorAll("[data-home-lightbox]").forEach((el) => {
      el.addEventListener("click", () => {
        openLightbox(previewPhotos, Number(el.dataset.homeLightbox));
      });
    });
  }
});
