/**
 * 自然小挑戰（quiz.html）遊戲邏輯
 * 全自動從全站課程與觀察卡題庫出題，未來新增生態課會自動擴充題目！
 * 三種模式：
 * 1. photo  — 🔍 看圖猜猜我是誰
 * 2. clue   — 🕵️ 生態線索大偵探
 * 3. origin — ⭐ 特有種 vs. 外來客大考驗
 */
window.EcologyApp.boot("quiz", (store) => {
  const { esc, openSpeciesModal } = window.EcologyApp;
  document.title = `自然小挑戰｜${store.site.title}`;

  const STORAGE_KEY = "ecology_journal_quiz_records_v1";

  const MODES = [
    {
      id: "photo",
      icon: "🔍",
      badge: "最受歡迎",
      title: "看圖猜猜我是誰",
      desc: "看我們上課拍到的真實自然照片，從 4 個名字裡猜出這位自然鄰居是誰！",
      tag: "考驗觀察力"
    },
    {
      id: "clue",
      icon: "🕵️",
      badge: "動腦推理",
      title: "生態線索大偵探",
      desc: "先看一段有趣的特徵與「你知道嗎」線索推理，答完再翻開真實照片揭曉答案！",
      tag: "考驗自然知識"
    },
    {
      id: "origin",
      icon: "⭐",
      badge: "保育達人",
      title: "特有種 vs. 外來客",
      desc: "看看照片，分辨牠是「台灣特有種」、「原生種」、「外來入侵種」還是「栽培馴養」！",
      tag: "考驗生態身世"
    }
  ];

  const TOPICS = [
    { id: "all", label: "全部生物", icon: "🌈", cats: null },
    { id: "insect", label: "昆蟲大挑戰", icon: "🦋", cats: ["insect"] },
    { id: "spider", label: "蜘蛛大挑戰", icon: "🕷️", cats: ["spider"] },
    { id: "plant", label: "植物大挑戰", icon: "🌿", cats: ["plant", "fungi"] },
    { id: "animal", label: "鳥魚蛙與其他", icon: "🐦", cats: ["bird", "fish", "herp", "mammal", "invertebrate"] }
  ];

  const PRAISE_LINES = [
    "🎉 太厲害了！一猜就中！",
    "🌟 超級自然好眼力！",
    "👏 賓果！你是森林小專家！",
    "✨ 哇～連這個都難不倒你！",
    "🥳 答對囉！觀察力滿分！"
  ];

  const ENCOURAGE_LINES = [
    "🌱 差一點點！下次一定認得出來～",
    "🧭 沒關係，現在又多認識一位新朋友啦！",
    "💡 原來是牠呀！看看下面的小故事記起來吧！",
    "🔎 好題目！多看一次照片印象超深刻！"
  ];

  const state = {
    mode: "photo",
    lessonScope: "all",
    topic: "all",
    targetCount: 10,
    soundEnabled: true,

    // Active session
    questions: [],
    currentIndex: 0,
    score: 0,
    correctCount: 0,
    streak: 0,
    bestStreak: 0,
    answered: false,
    hintShown: false,
    history: [] // { question, pickedId, isCorrect }
  };

  // ---------- Gentle Web Audio Sound Effects (zero external files) ----------
  let audioCtx = null;
  function playTone(notes) {
    if (!state.soundEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      notes.forEach(({ freq, start, dur, type = "sine", gain = 0.12 }) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + start);
        g.gain.setValueAtTime(0.0001, now + start);
        g.gain.exponentialRampToValueAtTime(gain, now + start + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
        osc.connect(g);
        g.connect(audioCtx.destination);
        osc.start(now + start);
        osc.stop(now + start + dur + 0.02);
      });
    } catch (_) {
      // Ignore audio errors if blocked by browser policy
    }
  }

  function playCorrectSound() {
    playTone([
      { freq: 523.25, start: 0, dur: 0.14, type: "triangle", gain: 0.13 },
      { freq: 659.25, start: 0.09, dur: 0.16, type: "triangle", gain: 0.14 },
      { freq: 783.99, start: 0.18, dur: 0.24, type: "triangle", gain: 0.15 }
    ]);
  }

  function playWrongSound() {
    playTone([
      { freq: 330, start: 0, dur: 0.16, type: "sine", gain: 0.1 },
      { freq: 277.18, start: 0.12, dur: 0.22, type: "sine", gain: 0.1 }
    ]);
  }

  function playFanfareSound() {
    playTone([
      { freq: 523.25, start: 0, dur: 0.14, type: "triangle", gain: 0.13 },
      { freq: 659.25, start: 0.11, dur: 0.14, type: "triangle", gain: 0.13 },
      { freq: 783.99, start: 0.22, dur: 0.16, type: "triangle", gain: 0.14 },
      { freq: 1046.5, start: 0.34, dur: 0.36, type: "triangle", gain: 0.16 }
    ]);
  }

  // ---------- Helpers ----------
  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function shortName(name) {
    return String(name || "").split("（")[0].trim();
  }

  function maskSpeciesName(text, sp) {
    if (!text) return "";
    let out = String(text);
    const tokens = new Set();
    const full = String(sp.name || "");
    const base = shortName(full);
    if (base.length >= 2) {
      tokens.add(base);
      const stripped = base.replace(/^(台灣|臺灣|中國|亞洲|日本|中華|埃及|非洲|印度|東方|新幾內亞|斯文豪氏|拉都希氏)/, "");
      if (stripped.length >= 2) tokens.add(stripped);
    }
    const paren = full.match(/（([^）]+)）/);
    if (paren) {
      paren[1].split(/[／・、]/).forEach((part) => {
        const clean = part.trim();
        if (clean.length >= 2 && !["幼蟲", "雄蟲", "雌蟲", "蝌蚪", "成蟲", "若蟲", "青果", "熟果", "幹生果"].includes(clean)) {
          tokens.add(clean);
        }
      });
    }
    if (sp.scientificName) tokens.add(sp.scientificName);

    const sortedTokens = Array.from(tokens).sort((a, b) => b.length - a.length);
    sortedTokens.forEach((tok) => {
      const escaped = tok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      out = out.replace(new RegExp(escaped, "gi"), "〇〇");
    });
    return out;
  }

  function getFilteredPool() {
    let list = [...store.species];

    if (state.lessonScope !== "all") {
      const lesson = store.lessonMap[state.lessonScope];
      if (lesson) {
        const idSet = new Set(lesson.speciesIds);
        list = list.filter((sp) => idSet.has(sp.id));
      }
    }

    const topicObj = TOPICS.find((t) => t.id === state.topic);
    if (topicObj && topicObj.cats) {
      const catSet = new Set(topicObj.cats);
      list = list.filter((sp) => catSet.has(sp.category));
    }

    return list.filter((sp) => sp.photos && sp.photos.length > 0);
  }

  function pickPhotoForSpecies(sp) {
    const photos = sp.photos || [];
    if (!photos.length) return null;
    if (state.lessonScope !== "all") {
      const inLesson = photos.filter((p) => p.lessonId === state.lessonScope);
      if (inLesson.length) return inLesson[Math.floor(Math.random() * inLesson.length)];
    }
    return photos[Math.floor(Math.random() * photos.length)];
  }

  function buildQuestions() {
    const pool = getFilteredPool();
    const count = Math.min(state.targetCount, pool.length);
    if (count === 0) return [];

    let pickedSpecies = [];
    if (state.mode === "origin") {
      // Balanced stratified sampling across endemic, invasive, cultivated, native
      const buckets = {
        endemic: shuffle(pool.filter((s) => s.origin === "endemic")),
        invasive: shuffle(pool.filter((s) => s.origin === "invasive")),
        cultivated: shuffle(pool.filter((s) => s.origin === "cultivated")),
        native: shuffle(pool.filter((s) => s.origin === "native"))
      };
      const order = ["endemic", "invasive", "cultivated", "native"];
      let guard = 0;
      while (pickedSpecies.length < count && guard < 100) {
        guard++;
        let added = false;
        for (const key of order) {
          if (pickedSpecies.length >= count) break;
          if (buckets[key].length) {
            pickedSpecies.push(buckets[key].pop());
            added = true;
          }
        }
        if (!added) break;
      }
      pickedSpecies = shuffle(pickedSpecies);
    } else {
      pickedSpecies = shuffle(pool).slice(0, count);
    }

    const allSpecies = store.species;

    return pickedSpecies.map((sp) => {
      const photo = pickPhotoForSpecies(sp);

      if (state.mode === "origin") {
        const originOptions = [
          { id: "endemic", icon: "⭐", label: "台灣特有種", sub: "全世界只有台灣才有" },
          { id: "native", icon: "🌱", label: "台灣原生種", sub: "台灣自然演化土生土長" },
          { id: "invasive", icon: "⚠️", label: "外來入侵種", sub: "人為引入、可能影響本土生態" },
          { id: "cultivated", icon: "🪴", label: "栽培／馴養", sub: "人類栽種植物或校園馴養水禽" }
        ];
        return {
          mode: "origin",
          species: sp,
          photo,
          prompt: `猜猜看「${shortName(sp.name)}」在台灣是什麼身世呢？`,
          hint: `線索：牠常出沒在「${maskSpeciesName(sp.habitat, sp)}」`,
          correctId: sp.origin,
          options: originOptions
        };
      }

      // Photo or Clue mode: pick 3 smart distractors (same category first!)
      const sameCat = shuffle(allSpecies.filter((other) => other.id !== sp.id && other.category === sp.category));
      const diffCat = shuffle(allSpecies.filter((other) => other.id !== sp.id && other.category !== sp.category));
      const distractors = [...sameCat, ...diffCat].slice(0, 3);

      const options = shuffle([sp, ...distractors]).map((item) => {
        const c = store.categoryMap[item.category];
        return {
          id: item.id,
          icon: c ? c.icon : "🌿",
          label: shortName(item.name),
          sub: c ? c.label : ""
        };
      });

      const cat = store.categoryMap[sp.category];
      const maskedHook = maskSpeciesName(sp.shortHook, sp);
      const maskedFun = maskSpeciesName(sp.funFact, sp);
      const maskedAppear = maskSpeciesName(sp.appearance, sp);

      if (state.mode === "clue") {
        return {
          mode: "clue",
          species: sp,
          photo,
          prompt: "根據下面的自然線索，猜猜這位神秘鄰居是誰？",
          cluePrimary: maskedHook || maskedAppear,
          clueSecondary: maskedFun,
          hint: `分類提示：牠屬於「${cat ? `${cat.icon} ${cat.label}` : "自然生物"}」，喜歡住在「${maskSpeciesName(sp.habitat, sp)}」`,
          correctId: sp.id,
          options
        };
      }

      // Default: photo mode
      return {
        mode: "photo",
        species: sp,
        photo,
        prompt: "仔細看看這張上課拍的照片，猜猜牠是誰？",
        hint: `小線索：${cat ? `${cat.icon} ${cat.label}` : ""} · ${maskedHook}`,
        correctId: sp.id,
        options
      };
    });
  }

  // ---------- LocalStorage Personal Best ----------
  function loadRecords() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch (_) {
      return {};
    }
  }

  function saveRecord(accuracy, bestStreak) {
    const rec = loadRecords();
    rec.gamesPlayed = (rec.gamesPlayed || 0) + 1;
    rec.bestAccuracy = Math.max(rec.bestAccuracy || 0, accuracy);
    rec.bestStreak = Math.max(rec.bestStreak || 0, bestStreak);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rec));
    } catch (_) {}
  }

  function getExplorerRank(accuracy) {
    if (accuracy >= 90) return { icon: "🏆", title: "傳說級自然觀察大師", color: "#C98A2B", msg: "太神啦！你幾乎把所有台灣自然鄰居都記在腦海裡了！" };
    if (accuracy >= 70) return { icon: "🦊", title: "森林小小探險王", color: "#2D5A3D", msg: "超棒的表現！你已經有一雙非常敏銳的生態觀察眼喔！" };
    if (accuracy >= 50) return { icon: "🦋", title: "敏銳生態小偵探", color: "#2E86AB", msg: "做得很好！再多翻幾張觀察卡，很快就能晉級探險王啦！" };
    return { icon: "🌱", title: "快樂自然新手村", color: "#D97236", msg: "很棒的暖身！每次答錯都是認識新生物的開始，再挑戰一次吧！" };
  }

  // ---------- Render Lobby ----------
  function syncSoundButtons() {
    const mainBtn = document.getElementById("quiz-sound-toggle");
    const miniBtn = document.getElementById("quiz-sound-toggle-stage");
    if (mainBtn) {
      mainBtn.textContent = state.soundEnabled ? "🔊 音效開" : "🔇 靜音";
      mainBtn.setAttribute("aria-pressed", String(state.soundEnabled));
    }
    if (miniBtn) {
      miniBtn.textContent = state.soundEnabled ? "🔊" : "🔇";
      miniBtn.setAttribute("aria-pressed", String(state.soundEnabled));
    }
  }

  function renderLobby() {
    // 1. Mode Cards
    document.getElementById("quiz-mode-grid").innerHTML = MODES.map((m) => {
      const active = state.mode === m.id;
      return `
        <button
          type="button"
          class="journal-card quiz-mode-card ${active ? "active" : ""}"
          data-quiz-mode="${esc(m.id)}"
          role="radio"
          aria-checked="${active}"
        >
          <div class="qm-top">
            <span class="qm-icon">${m.icon}</span>
            <span class="qm-badge">${esc(m.badge)}</span>
          </div>
          <h2 class="qm-title">${esc(m.title)}</h2>
          <p class="qm-desc">${esc(m.desc)}</p>
          <span class="qm-tag">${esc(m.tag)}</span>
        </button>`;
    }).join("");

    // 2. Lesson scope select
    const scopeEl = document.getElementById("quiz-lesson-scope");
    scopeEl.innerHTML =
      `<option value="all" ${state.lessonScope === "all" ? "selected" : ""}>🌟 全部生態課堂（共 ${store.species.length} 種生物）</option>` +
      store.lessons
        .map((l) => {
          const loc = store.locationMap[l.locationId];
          const shortLoc = loc ? loc.name.split("（")[0] : l.title;
          return `<option value="${esc(l.id)}" ${state.lessonScope === l.id ? "selected" : ""}>
            第 ${String(l.number).padStart(2, "0")} 堂｜${esc(shortLoc)}（${l.speciesCount} 種）
          </option>`;
        })
        .join("");

    // 3. Topic pills
    document.getElementById("quiz-topic-pills").innerHTML = TOPICS.map((t) => {
      const active = state.topic === t.id;
      return `
        <button type="button" class="quiz-opt-pill ${active ? "active" : ""}" data-quiz-topic="${esc(t.id)}">
          ${t.icon} ${esc(t.label)}
        </button>`;
    }).join("");

    // 4. Question count pills
    document.querySelectorAll("[data-q-count]").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.qCount) === state.targetCount);
    });

    // 5. Pool status & Start button
    const pool = getFilteredPool();
    const infoEl = document.getElementById("quiz-pool-info");
    const startBtn = document.getElementById("btn-start-quiz");
    if (pool.length === 0) {
      infoEl.innerHTML = `<span class="pool-warn">⚠️ 這個組合目前沒有生物題目，請換一個課堂或主題喔！</span>`;
      startBtn.disabled = true;
    } else {
      const actualCount = Math.min(state.targetCount, pool.length);
      infoEl.innerHTML = `✨ 目前題庫共有 <strong>${pool.length}</strong> 種生物，本局將隨機抽出 <strong>${actualCount}</strong> 題！`;
      startBtn.disabled = false;
    }

    // 6. Personal best strip
    const rec = loadRecords();
    const recEl = document.getElementById("quiz-record-strip");
    if (rec.gamesPlayed) {
      recEl.classList.remove("hidden");
      recEl.innerHTML = `
        <span class="qr-label">🏅 我的探險戰績</span>
        <div class="qr-stats">
          <span>🎮 已挑戰 <strong>${rec.gamesPlayed}</strong> 局</span>
          <span>🎯 最高正確率 <strong>${rec.bestAccuracy}%</strong></span>
          <span>🔥 最高連對 <strong>${rec.bestStreak}</strong> 題</span>
        </div>`;
    } else {
      recEl.classList.add("hidden");
    }

    syncSoundButtons();
  }

  // ---------- Stage Switching ----------
  function showStage(stageName) {
    document.getElementById("quiz-banner").classList.toggle("hidden", stageName !== "lobby");
    document.getElementById("quiz-lobby").classList.toggle("hidden", stageName !== "lobby");
    document.getElementById("quiz-stage").classList.toggle("hidden", stageName !== "stage");
    document.getElementById("quiz-result").classList.toggle("hidden", stageName !== "result");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startQuiz() {
    const qs = buildQuestions();
    if (!qs.length) return;
    state.questions = qs;
    state.currentIndex = 0;
    state.score = 0;
    state.correctCount = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.answered = false;
    state.hintShown = false;
    state.history = [];

    showStage("stage");
    renderQuestion();
  }

  // ---------- Render Active Question ----------
  function renderQuestion() {
    const q = state.questions[state.currentIndex];
    if (!q) return;

    const total = state.questions.length;
    const num = state.currentIndex + 1;
    const pct = Math.round(((state.currentIndex + (state.answered ? 1 : 0)) / total) * 100);

    document.getElementById("hud-progress").textContent = `第 ${num} / ${total} 題`;
    document.getElementById("hud-score").textContent = `⭐ ${state.score} 分`;
    const streakEl = document.getElementById("hud-streak");
    if (state.streak >= 2) {
      streakEl.classList.remove("hidden");
      streakEl.textContent = `🔥 連對 ${state.streak} 題！`;
    } else {
      streakEl.classList.add("hidden");
    }
    document.getElementById("quiz-progress-fill").style.width = `${pct}%`;

    const modeMeta = MODES.find((m) => m.id === q.mode);
    const letters = ["A", "B", "C", "D"];

    let visualHtml = "";
    if (q.mode === "clue") {
      visualHtml = `
        <div class="quiz-clue-stage ${state.answered ? "revealed" : ""}">
          <div class="quiz-clue-box">
            <span class="quiz-clue-kicker">🕵️ 自然線索卡</span>
            <p class="quiz-clue-main">「${esc(q.cluePrimary)}」</p>
            ${q.clueSecondary ? `<p class="quiz-clue-sub">💡 ${esc(q.clueSecondary)}</p>` : ""}
          </div>
          ${
            state.answered && q.photo
              ? `<div class="quiz-reveal-photo">
                  <img src="${esc(q.photo.thumb)}" alt="${esc(q.species.name)}" />
                  <span class="quiz-reveal-tag">✨ 真面目揭曉！</span>
                </div>`
              : `<div class="quiz-mystery-box" aria-hidden="true">
                  <span class="quiz-mystery-q">?</span>
                  <span class="quiz-mystery-text">答題後揭曉真實照片</span>
                </div>`
          }
        </div>`;
    } else {
      visualHtml = `
        <div class="quiz-photo-wrap">
          <div class="quiz-polaroid">
            <img src="${esc(q.photo.thumb)}" alt="猜猜這是什麼生物" />
            ${
              q.mode === "origin"
                ? `<div class="quiz-polaroid-name">${esc(shortName(q.species.name))}</div>`
                : `<div class="quiz-polaroid-name quiz-polaroid-mystery">${state.answered ? `✨ ${esc(shortName(q.species.name))}` : "❓ 我是誰呢？"}</div>`
            }
          </div>
        </div>`;
    }

    const lastAnswer = state.answered ? state.history[state.history.length - 1] : null;
    const sp = q.species;
    const cat = store.categoryMap[sp.category];
    const origin = store.originStatuses[sp.origin];

    document.getElementById("quiz-question-card").innerHTML = `
      <div class="quiz-q-header">
        <span class="quiz-q-mode-pill">${modeMeta ? `${modeMeta.icon} ${esc(modeMeta.title)}` : ""}</span>
        ${
          !state.answered && !state.hintShown
            ? `<button type="button" class="quiz-hint-btn" id="btn-show-hint">💡 偷看小提示</button>`
            : ""
        }
      </div>

      <h2 class="quiz-prompt">${esc(q.prompt)}</h2>

      ${visualHtml}

      ${
        state.hintShown && !state.answered
          ? `<div class="quiz-hint-box">💡 ${esc(q.hint)}</div>`
          : ""
      }

      <div class="quiz-choices-grid" role="group" aria-label="作答選項">
        ${q.options
          .map((opt, idx) => {
            let cls = "quiz-choice-btn";
            let statusIcon = "";
            if (state.answered) {
              if (opt.id === q.correctId) {
                cls += " is-correct";
                statusIcon = "✓";
              } else if (lastAnswer && opt.id === lastAnswer.pickedId) {
                cls += " is-wrong";
                statusIcon = "✕";
              } else {
                cls += " is-dimmed";
              }
            }
            return `
              <button
                type="button"
                class="${cls}"
                data-pick-option="${esc(opt.id)}"
                ${state.answered ? "disabled" : ""}
              >
                <span class="qc-letter">${letters[idx]}</span>
                <span class="qc-text">
                  <strong class="qc-label">${opt.icon} ${esc(opt.label)}</strong>
                  ${opt.sub ? `<span class="qc-sub">${esc(opt.sub)}</span>` : ""}
                </span>
                ${statusIcon ? `<span class="qc-status">${statusIcon}</span>` : ""}
              </button>`;
          })
          .join("")}
      </div>

      ${
        state.answered && lastAnswer
          ? `<div class="quiz-feedback-panel ${lastAnswer.isCorrect ? "fb-correct" : "fb-wrong"}">
              <div class="qfb-head">
                <strong class="qfb-headline">
                  ${
                    lastAnswer.isCorrect
                      ? esc(lastAnswer.message)
                      : `${esc(lastAnswer.message)} 正解是「${esc(
                          q.mode === "origin" ? origin.label : shortName(sp.name)
                        )}」！`
                  }
                </strong>
                <div class="qfb-badges">
                  ${cat ? `<span class="cat-badge" style="background:${cat.softBg}; color:${cat.color};">${cat.icon} ${esc(cat.label)}</span>` : ""}
                  ${origin ? `<span class="origin-badge ${origin.className}">${esc(origin.label)}</span>` : ""}
                </div>
              </div>
              <p class="qfb-fact"><strong>💡 你知道嗎？</strong> ${esc(sp.funFact || sp.shortHook)}</p>
              <div class="qfb-actions">
                <button type="button" class="btn btn-secondary" data-open-species="${esc(sp.id)}">
                  📖 翻開完整觀察卡
                </button>
                <button type="button" class="btn btn-primary" id="btn-next-question">
                  ${num < total ? "下一題 →" : "🏆 看探險成績單 →"}
                </button>
              </div>
            </div>`
          : ""
      }
    `;
  }

  function handlePickOption(optionId) {
    if (state.answered) return;
    const q = state.questions[state.currentIndex];
    if (!q) return;

    const isCorrect = optionId === q.correctId;
    state.answered = true;

    if (isCorrect) {
      state.correctCount += 1;
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      const streakBonus = state.streak >= 3 ? 2 : 0;
      state.score += 10 + streakBonus;
      playCorrectSound();
    } else {
      state.streak = 0;
      playWrongSound();
    }

    const msgList = isCorrect ? PRAISE_LINES : ENCOURAGE_LINES;
    const message = msgList[Math.floor(Math.random() * msgList.length)];
    state.history.push({ question: q, pickedId: optionId, isCorrect, message });

    renderQuestion();
  }

  function nextQuestion() {
    if (state.currentIndex + 1 < state.questions.length) {
      state.currentIndex += 1;
      state.answered = false;
      state.hintShown = false;
      renderQuestion();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      renderResult();
    }
  }

  // ---------- Render Result Certificate ----------
  function renderResult() {
    const total = state.questions.length;
    const accuracy = Math.round((state.correctCount / total) * 100);
    const rank = getExplorerRank(accuracy);
    saveRecord(accuracy, state.bestStreak);
    playFanfareSound();

    showStage("result");

    document.getElementById("quiz-result").innerHTML = `
      <div class="journal-card quiz-cert-card">
        <div class="cert-ribbon">NATURE EXPLORER CERTIFICATE</div>
        <div class="cert-rank-icon">${rank.icon}</div>
        <h2 class="cert-rank-title" style="color:${rank.color};">${esc(rank.title)}</h2>
        <p class="cert-rank-msg">${esc(rank.msg)}</p>

        <div class="cert-stats-grid">
          <div class="cert-stat-box">
            <span class="cert-stat-num">${state.correctCount} / ${total}</span>
            <span class="cert-stat-label">答對題數</span>
          </div>
          <div class="cert-stat-box">
            <span class="cert-stat-num">${accuracy}%</span>
            <span class="cert-stat-label">正確率</span>
          </div>
          <div class="cert-stat-box">
            <span class="cert-stat-num">⭐ ${state.score}</span>
            <span class="cert-stat-label">總得分</span>
          </div>
          <div class="cert-stat-box">
            <span class="cert-stat-num">🔥 ${state.bestStreak}</span>
            <span class="cert-stat-label">最高連對</span>
          </div>
        </div>

        <div class="cert-actions">
          <button type="button" class="btn btn-orange" id="btn-play-again">
            🔄 再玩一局（換新題目）
          </button>
          <button type="button" class="btn btn-secondary" id="btn-back-lobby">
            🎯 換一種玩法或主題
          </button>
        </div>
      </div>

      <div class="journal-card quiz-review-panel">
        <div class="panel-header">
          <h3 class="panel-title">📋 本局遇見的自然鄰居回顧</h3>
          <span class="panel-hint">點擊任一卡片可翻開深度觀察卡複習！</span>
        </div>
        <div class="quiz-review-grid">
          ${state.history
            .map((h, i) => {
              const sp = h.question.species;
              const thumb = h.question.photo?.thumb || sp.photos?.[0]?.thumb || "";
              const origin = store.originStatuses[sp.origin];
              return `
                <button type="button" class="quiz-review-item ${h.isCorrect ? "rev-ok" : "rev-miss"}" data-open-species="${esc(sp.id)}">
                  <span class="rev-thumb">
                    ${thumb ? `<img src="${esc(thumb)}" alt="${esc(sp.name)}" loading="lazy" />` : "🌿"}
                    <span class="rev-mark">${h.isCorrect ? "✓" : "✕"}</span>
                  </span>
                  <span class="rev-info">
                    <span class="rev-qno">第 ${i + 1} 題 · ${origin ? esc(origin.short) : ""}</span>
                    <strong class="rev-name">${esc(shortName(sp.name))}</strong>
                    <span class="rev-link">翻開觀察卡 →</span>
                  </span>
                </button>`;
            })
            .join("")}
        </div>
      </div>
    `;
  }

  // ---------- Event Listeners ----------
  document.getElementById("quiz-lesson-scope").addEventListener("change", (e) => {
    state.lessonScope = e.target.value;
    renderLobby();
  });

  document.addEventListener("click", (e) => {
    const modeBtn = e.target.closest("[data-quiz-mode]");
    if (modeBtn) {
      state.mode = modeBtn.dataset.quizMode;
      renderLobby();
      return;
    }

    const topicBtn = e.target.closest("[data-quiz-topic]");
    if (topicBtn) {
      state.topic = topicBtn.dataset.quizTopic;
      renderLobby();
      return;
    }

    const countBtn = e.target.closest("[data-q-count]");
    if (countBtn) {
      state.targetCount = Number(countBtn.dataset.qCount);
      renderLobby();
      return;
    }

    if (e.target.closest("#quiz-sound-toggle") || e.target.closest("#quiz-sound-toggle-stage")) {
      state.soundEnabled = !state.soundEnabled;
      syncSoundButtons();
      if (state.soundEnabled) playCorrectSound();
      return;
    }

    if (e.target.closest("#btn-start-quiz") || e.target.closest("#btn-play-again")) {
      startQuiz();
      return;
    }

    if (e.target.closest("#btn-quiz-exit") || e.target.closest("#btn-back-lobby")) {
      renderLobby();
      showStage("lobby");
      return;
    }

    if (e.target.closest("#btn-show-hint")) {
      state.hintShown = true;
      renderQuestion();
      return;
    }

    const pickBtn = e.target.closest("[data-pick-option]");
    if (pickBtn) {
      handlePickOption(pickBtn.dataset.pickOption);
      return;
    }

    if (e.target.closest("#btn-next-question")) {
      nextQuestion();
    }
  });

  // Keyboard shortcuts: 1-4 to pick A-D, Enter for next
  document.addEventListener("keydown", (e) => {
    if (document.getElementById("quiz-stage").classList.contains("hidden")) return;
    if (!document.getElementById("species-modal")?.classList.contains("hidden")) return;
    if (!document.getElementById("photo-lightbox")?.classList.contains("hidden")) return;

    if (!state.answered && ["1", "2", "3", "4"].includes(e.key)) {
      const idx = Number(e.key) - 1;
      const q = state.questions[state.currentIndex];
      if (q && q.options[idx]) {
        handlePickOption(q.options[idx].id);
      }
    } else if (state.answered && e.key === "Enter") {
      e.preventDefault();
      nextQuestion();
    }
  });

  renderLobby();
});
