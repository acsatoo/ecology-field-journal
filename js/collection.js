/**
 * 生物收集統整頁（collection.html）邏輯
 * 獨立的跨課程彙整儀表板、多重篩選、圖鑑卡片與可排序統計總表
 */
window.EcologyApp.boot("collection", (store) => {
  const { esc, getSpeciesMeta, renderSpeciesCardHtml } = window.EcologyApp;
  document.title = `生物收集統整｜${store.site.title}`;

  const params = new URLSearchParams(window.location.search);
  const state = {
    category: params.get("cat") || "all",
    origin: params.get("origin") || "all",
    location: params.get("loc") || "all",
    lesson: params.get("lesson") || "all",
    search: "",
    view: params.get("view") === "table" ? "table" : "cards",
    sortKey: "name",
    sortDir: "asc"
  };

  function renderTopSummary() {
    const endemic = store.species.filter((s) => s.origin === "endemic").length;
    const native = store.species.filter((s) => s.origin === "native").length;
    const invasive = store.species.filter((s) => s.origin === "invasive").length;
    const items = [
      { value: store.species.length, label: "累計收集物種" },
      { value: endemic, label: "台灣特有種" },
      { value: native, label: "台灣原生種" },
      { value: invasive, label: "外來入侵種" }
    ];
    document.getElementById("collection-kpis").innerHTML = items
      .map(
        (k) => `
        <div class="kpi-stamp">
          <span class="kpi-value">${k.value}</span>
          <span class="kpi-label">${esc(k.label)}</span>
        </div>`
      )
      .join("");
  }

  function renderDashboard() {
    const total = Math.max(store.species.length, 1);
    document.getElementById("category-bars").innerHTML = store.categories
      .map((cat) => {
        const count = store.species.filter((s) => s.category === cat.id).length;
        const pct = Math.round((count / total) * 100);
        const isActive = state.category === cat.id;
        return `
          <button type="button" class="cat-bar-row ${isActive ? "active" : ""}" data-filter-cat="${esc(cat.id)}">
            <span class="cat-bar-label">
              <span>${cat.icon}</span>
              <span>${esc(cat.label)}</span>
            </span>
            <span class="cat-bar-track">
              <span class="cat-bar-fill" style="width:${Math.max(pct, count > 0 ? 8 : 0)}%; background:${cat.color};"></span>
            </span>
            <span class="cat-bar-count">${count} 種</span>
          </button>`;
      })
      .join("");

    document.getElementById("origin-summary").innerHTML = Object.entries(store.originStatuses)
      .map(([key, info]) => {
        const count = store.species.filter((s) => s.origin === key).length;
        const isActive = state.origin === key;
        return `
          <button type="button" class="origin-stat-btn ${isActive ? "active" : ""}" data-filter-origin="${esc(key)}" title="${esc(info.desc)}">
            <span class="origin-badge ${info.className}">${esc(info.short)}</span>
            <span class="origin-stat-num">${count}</span>
          </button>`;
      })
      .join("");
  }

  function renderFilterControls() {
    const pillsEl = document.getElementById("category-filter-pills");
    const allBtn = `
      <button type="button" class="filter-pill ${state.category === "all" ? "active" : ""}" data-cat="all">
        🌿 全部 (${store.species.length})
      </button>`;
    const catBtns = store.categories
      .map((cat) => {
        const count = store.species.filter((s) => s.category === cat.id).length;
        return `
          <button type="button" class="filter-pill ${state.category === cat.id ? "active" : ""}" data-cat="${esc(cat.id)}">
            ${cat.icon} ${esc(cat.label)} (${count})
          </button>`;
      })
      .join("");
    pillsEl.innerHTML = allBtn + catBtns;

    const locSelect = document.getElementById("location-filter");
    if (locSelect.options.length <= 1) {
      store.locations.forEach((loc) => {
        const opt = document.createElement("option");
        opt.value = loc.id;
        opt.textContent = `📍 ${loc.name}（${loc.region}）`;
        locSelect.appendChild(opt);
      });
    }
    locSelect.value = state.location;

    const lessonSelect = document.getElementById("lesson-filter");
    if (lessonSelect.options.length <= 1) {
      store.lessons.forEach((l) => {
        const opt = document.createElement("option");
        opt.value = l.id;
        opt.textContent = `📅 第 ${String(l.number).padStart(2, "0")} 堂（${l.date}）`;
        lessonSelect.appendChild(opt);
      });
    }
    lessonSelect.value = state.lesson;
    document.getElementById("origin-filter").value = state.origin;

    document.querySelectorAll(".view-btn").forEach((b) => {
      const active = b.dataset.view === state.view;
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", String(active));
    });
  }

  function getFilteredSpecies() {
    const q = state.search.trim().toLowerCase();
    const list = store.species.filter((sp) => {
      if (state.category !== "all" && sp.category !== state.category) return false;
      if (state.origin !== "all" && sp.origin !== state.origin) return false;
      if (state.location !== "all") {
        if (!(sp.sightings || []).some((s) => s.locationId === state.location)) return false;
      }
      if (state.lesson !== "all") {
        if (!(sp.sightings || []).some((s) => s.lessonId === state.lesson)) return false;
      }
      if (q) {
        const haystack = [
          sp.name,
          sp.scientificName,
          sp.englishName,
          sp.family,
          sp.shortHook,
          sp.description,
          sp.appearance,
          sp.diet,
          store.originStatuses[sp.origin]?.label || "",
          store.categoryMap[sp.category]?.label || ""
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const dir = state.sortDir === "asc" ? 1 : -1;
    list.sort((a, b) => {
      const ma = getSpeciesMeta(store, a);
      const mb = getSpeciesMeta(store, b);
      switch (state.sortKey) {
        case "category":
          return a.category.localeCompare(b.category) * dir;
        case "origin":
          return a.origin.localeCompare(b.origin) * dir;
        case "firstDate":
          return ma.firstDate.localeCompare(mb.firstDate) * dir;
        case "sightingCount":
          return (ma.sightingCount - mb.sightingCount) * dir;
        case "photoCount":
          return (ma.photoCount - mb.photoCount) * dir;
        case "name":
        default:
          return a.name.localeCompare(b.name, "zh-Hant") * dir;
      }
    });
    return list;
  }

  function renderSpeciesViews() {
    const filtered = getFilteredSpecies();
    const isFiltered =
      state.category !== "all" ||
      state.origin !== "all" ||
      state.location !== "all" ||
      state.lesson !== "all" ||
      state.search.trim() !== "";

    document.getElementById("filter-count-text").textContent = isFiltered
      ? `篩選結果：共找到 ${filtered.length} 種生物（全站累計 ${store.species.length} 種）`
      : `已完整統整 ${store.species.length} 種生態觀察紀錄（來自 ${store.lessons.length} 堂課）`;
    document.getElementById("reset-filters-btn").classList.toggle("hidden", !isFiltered);

    const cardsEl = document.getElementById("species-cards-view");
    const tableWrapEl = document.getElementById("species-table-view");
    const emptyEl = document.getElementById("species-empty-state");

    if (filtered.length === 0) {
      cardsEl.classList.add("hidden");
      tableWrapEl.classList.add("hidden");
      emptyEl.classList.remove("hidden");
      return;
    }

    emptyEl.classList.add("hidden");
    cardsEl.classList.toggle("hidden", state.view !== "cards");
    tableWrapEl.classList.toggle("hidden", state.view !== "table");

    cardsEl.innerHTML = filtered
      .map((sp) => renderSpeciesCardHtml(store, sp))
      .join("");

    document.getElementById("species-table-body").innerHTML = filtered
      .map((sp) => {
        const cat = store.categoryMap[sp.category];
        const origin = store.originStatuses[sp.origin];
        const meta = getSpeciesMeta(store, sp);
        return `
          <tr data-open-species="${esc(sp.id)}" tabindex="0" role="button" aria-label="開啟 ${esc(sp.name)} 的深度觀察卡">
            <td><img class="table-thumb" src="${esc(sp.photos[0].thumb)}" alt="${esc(sp.name)}" loading="lazy" /></td>
            <td>
              <span class="table-species-name">${esc(sp.name)}</span>
              <span class="table-species-sci">${esc(sp.scientificName)}</span>
            </td>
            <td>
              ${
                cat
                  ? `<span class="cat-badge" style="background:${cat.softBg}; color:${cat.color};">${cat.icon} ${esc(cat.label)}</span>`
                  : ""
              }
            </td>
            <td>
              ${
                origin
                  ? `<span class="origin-badge ${origin.className}">${esc(origin.label)}</span>`
                  : ""
              }
            </td>
            <td>${esc(sp.conservation)}</td>
            <td>${esc(meta.firstDate)}</td>
            <td>${esc(meta.locationNames.join("、"))}</td>
            <td class="num-col">${meta.sightingCount}</td>
            <td class="num-col">${meta.photoCount}</td>
          </tr>`;
      })
      .join("");
  }

  function refresh() {
    renderDashboard();
    renderFilterControls();
    renderSpeciesViews();
  }

  // Event bindings
  document.addEventListener("click", (e) => {
    const catBar = e.target.closest("[data-filter-cat]");
    if (catBar) {
      const val = catBar.dataset.filterCat;
      state.category = state.category === val ? "all" : val;
      refresh();
      return;
    }

    const originCard = e.target.closest("[data-filter-origin]");
    if (originCard) {
      const val = originCard.dataset.filterOrigin;
      state.origin = state.origin === val ? "all" : val;
      refresh();
      return;
    }

    const catPill = e.target.closest("[data-cat]");
    if (catPill) {
      state.category = catPill.dataset.cat;
      refresh();
    }
  });

  document.getElementById("species-search").addEventListener("input", (e) => {
    state.search = e.target.value;
    renderSpeciesViews();
  });

  document.getElementById("origin-filter").addEventListener("change", (e) => {
    state.origin = e.target.value;
    refresh();
  });

  document.getElementById("location-filter").addEventListener("change", (e) => {
    state.location = e.target.value;
    refresh();
  });

  document.getElementById("lesson-filter").addEventListener("change", (e) => {
    state.lesson = e.target.value;
    refresh();
  });

  document.getElementById("reset-filters-btn").addEventListener("click", () => {
    state.category = "all";
    state.origin = "all";
    state.location = "all";
    state.lesson = "all";
    state.search = "";
    document.getElementById("species-search").value = "";
    refresh();
  });

  document.querySelectorAll(".view-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.view = btn.dataset.view;
      refresh();
    });
  });

  document.querySelectorAll(".stats-table th.sortable").forEach((th) => {
    th.addEventListener("click", () => {
      const key = th.dataset.sort;
      if (state.sortKey === key) {
        state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
      } else {
        state.sortKey = key;
        state.sortDir = key === "sightingCount" || key === "photoCount" ? "desc" : "asc";
      }
      renderSpeciesViews();
    });
  });

  renderTopSummary();
  refresh();
});
