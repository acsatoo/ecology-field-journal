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
      num: "01",
      badge: "POPULAR",
      title: "看圖猜猜我是誰",
      desc: "觀察上課拍到的真實微距影像，從 4 個選項中辨識出這位自然鄰居。",
      tag: "VISUAL IDENTIFICATION"
    },
    {
      id: "clue",
      num: "02",
      badge: "REASONING",
      title: "生態線索大偵探",
      desc: "先從自然特徵與趣味線索推理答案，作答後立刻揭曉真實照片。",
      tag: "FIELD DEDUCTION"
    },
    {
      id: "origin",
      num: "03",
      badge: "CONSERVATION",
      title: "特有種 vs. 外來客",
      desc: "辨認每一種生物屬於「台灣特有種」、「原生種」、「外來入侵種」或「栽培馴養」。",
      tag: "ECOLOGY STATUS"
    }
  ];

  const TOPICS = [
    { id: "all", label: "全部生物", cats: null },
    { id: "insect", label: "昆蟲專場", cats: ["insect"] },
    { id: "spider", label: "蜘蛛專場", cats: ["spider"] },
    { id: "plant", label: "植物與真菌", cats: ["plant", "fungi"] },
    { id: "animal", label: "鳥魚蛙與其他", cats: ["bird", "fish", "herp", "mammal", "invertebrate"] }
  ];

  const PRAISE_LINES = [
    "太厲害了！一猜就中。",
    "超級敏銳的自然觀察眼！",
    "完全正確，你是森林小專家！",
    "答對了！連這個都難不倒你！",
    "漂亮！觀察力滿分！"
  ];

  const ENCOURAGE_LINES = [
    "差一點點，下次一定認得出來！",
    "沒關係，現在又多認識一位自然鄰居了。",
    "原來是牠！看看下面的自然小知識記起來吧。",
    "很好的題目，多看一次照片印象會超深刻！"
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
          { id: "endemic", label: "台灣特有種", sub: "全世界只有台灣才有" },
          { id: "native", label: "台灣原生種", sub: "台灣自然演化土生土長" },
          { id: "invasive", label: "外來入侵種", sub: "人為引入、可能影響本土生態" },
          { id: "cultivated", label: "栽培／馴養", sub: "人類栽種植物或校園馴養水禽" }
        ];
        return {
          mode: "origin",
          species: sp,
          photo,
          prompt: `猜猜看「${shortName(sp.name)}」在台灣是什麼身世？`,
          hint: `棲地線索：常出沒在「${maskSpeciesName(sp.habitat, sp)}」`,
          correctId: sp.origin,
          options: originOptions
        };
      }

      const sameCat = shuffle(allSpecies.filter((other) => other.id !== sp.id && other.category === sp.category));
      const diffCat = shuffle(allSpecies.filter((other) => other.id !== sp.id && other.category !== sp.category));
      const distractors = [...sameCat, ...diffCat].slice(0, 3);

      const options = shuffle([sp, ...distractors]).map((item) => {
        const c = store.categoryMap[item.category];
        return {
          id: item.id,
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
          prompt: "根據以下自然線索，推理這位神秘鄰居是誰？",
          cluePrimary: maskedHook || maskedAppear,
          clueSecondary: maskedFun,
          hint: `分類提示：屬於「${cat ? cat.label : "自然生物"}」，常棲息於「${maskSpeciesName(sp.habitat, sp)}」`,
          correctId: sp.id,
          options
        };
      }

      return {
        mode: "photo",
        species: sp,
        photo,
        prompt: "仔細觀察這張田野影像，猜猜牠是誰？",
        hint: `提示：${cat ? cat.label : ""} · ${maskedHook}`,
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
    if (accuracy >= 90) return { code: "RANK S · MASTER", title: "傳說級自然觀察大師", msg: "太神了！你幾乎把所有台灣自然鄰居都記在腦海裡了！" };
    if (accuracy >= 70) return { code: "RANK A · RANGER", title: "森林小小探險王", msg: "超棒的表現！你已經擁有一雙非常敏銳的生態觀察眼。" };
    if (accuracy >= 50) return { code: "RANK B · SCOUT", title: "敏銳生態小偵探", msg: "做得很好！再多翻幾張規格檔案，很快就能晉級探險王。" };
    return { code: "RANK C · ROOKIE", title: "自然探險新手村", msg: "很好的暖身！每次答錯都是認識新生物的開始，再挑戰一次吧！" };
  }

  // ---------- Render Lobby ----------
  function syncSoundButtons() {
    const mainBtn = document.getElementById("quiz-sound-toggle");
    const miniBtn = document.getElementById("quiz-sound-toggle-stage");
    if (mainBtn) {
      mainBtn.textContent = state.soundEnabled ? "音效：開" : "音效：關";
      mainBtn.setAttribute("aria-pressed", String(state.soundEnabled));
    }
    if (miniBtn) {
      miniBtn.textContent = state.soundEnabled ? "音效開" : "靜音";
      miniBtn.setAttribute("aria-pressed", String(state.soundEnabled));
    }
  }

  function renderLobby() {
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
            <span class="qm-num">${m.num}</span>
            <span class="qm-badge">${esc(m.badge)}</span>
          </div>
          <h2 class="qm-title">${esc(m.title)}</h2>
          <p class="qm-desc">${esc(m.desc)}</p>
          <span class="qm-tag">${esc(m.tag)}</span>
        </button>`;
    }).join("");

    const scopeEl = document.getElementById("quiz-lesson-scope");
    scopeEl.innerHTML =
      `<option value="all" ${state.lessonScope === "all" ? "selected" : ""}>全部生態課堂（共 ${store.species.length} 種生物）</option>` +
      store.lessons
        .map((l) => {
          const loc = store.locationMap[l.locationId];
          const shortLoc = loc ? loc.name.split("（")[0] : l.title;
          return `<option value="${esc(l.id)}" ${state.lessonScope === l.id ? "selected" : ""}>
            NO.${String(l.number).padStart(2, "0")} · ${esc(shortLoc)}（${l.speciesCount} 種）
          </option>`;
        })
        .join("");

    document.getElementById("quiz-topic-pills").innerHTML = TOPICS.map((t) => {
      const active = state.topic === t.id;
      return `
        <button type="button" class="quiz-opt-pill ${active ? "active" : ""}" data-quiz-topic="${esc(t.id)}">
          ${esc(t.label)}
        </button>`;
    }).join("");

    document.querySelectorAll("[data-q-count]").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.qCount) === state.targetCount);
    });

    const pool = getFilteredPool();
    const infoEl = document.getElementById("quiz-pool-info");
    const startBtn = document.getElementById("btn-start-quiz");
    if (pool.length === 0) {
      infoEl.innerHTML = `<span class="pool-warn">此篩選組合目前沒有題目，請切換課堂或生物主題。</span>`;
      startBtn.disabled = true;
    } else {
      const actualCount = Math.min(state.targetCount, pool.length);
      infoEl.innerHTML = `目前題庫共有 <strong>${pool.length}</strong> 種生物，本局將隨機抽出 <strong>${actualCount}</strong> 題。`;
      startBtn.disabled = false;
    }

    const rec = loadRecords();
    const recEl = document.getElementById("quiz-record-strip");
    if (rec.gamesPlayed) {
      recEl.classList.remove("hidden");
      recEl.innerHTML = `
        <span class="qr-label">PERSONAL BEST · 探險戰績</span>
        <div class="qr-stats">
          <span>已挑戰 <strong>${rec.gamesPlayed}</strong> 局</span>
          <span>最高正確率 <strong>${rec.bestAccuracy}%</strong></span>
          <span>最高連對 <strong>${rec.bestStreak}</strong> 題</span>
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

    document.getElementById("hud-progress").textContent = `${String(num).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
    document.getElementById("hud-score").textContent = `${state.score} PTS`;
    const streakEl = document.getElementById("hud-streak");
    if (state.streak >= 2) {
      streakEl.classList.remove("hidden");
      streakEl.textContent = `STREAK ×${state.streak}`;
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
            <span class="quiz-clue-kicker">FIELD CLUE · 自然線索</span>
            <p class="quiz-clue-main">「${esc(q.cluePrimary)}」</p>
            ${q.clueSecondary ? `<p class="quiz-clue-sub">${esc(q.clueSecondary)}</p>` : ""}
          </div>
          ${
            state.answered && q.photo
              ? `<div class="quiz-reveal-photo">
                  <img src="${esc(q.photo.thumb)}" alt="${esc(q.species.name)}" />
                  <span class="quiz-reveal-tag">答案揭曉</span>
                </div>`
              : `<div class="quiz-mystery-box" aria-hidden="true">
                  <span class="quiz-mystery-q">?</span>
                  <span class="quiz-mystery-text">作答後揭曉真實影像</span>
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
                : `<div class="quiz-polaroid-name quiz-polaroid-mystery">${state.answered ? esc(shortName(q.species.name)) : "IDENTIFY SPECIMEN"}</div>`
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
        <span class="quiz-q-mode-pill">${modeMeta ? `${modeMeta.num} / ${esc(modeMeta.title)}` : ""}</span>
        ${
          !state.answered && !state.hintShown
            ? `<button type="button" class="quiz-hint-btn" id="btn-show-hint">偷看小提示</button>`
            : ""
        }
      </div>

      <h2 class="quiz-prompt">${esc(q.prompt)}</h2>

      ${visualHtml}

      ${
        state.hintShown && !state.answered
          ? `<div class="quiz-hint-box">${esc(q.hint)}</div>`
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
                  <strong class="qc-label">${esc(opt.label)}</strong>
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
                        )}」`
                  }
                </strong>
                <div class="qfb-badges">
                  ${cat ? `<span class="cat-badge" style="background:${cat.softBg}; color:${cat.color};">${esc(cat.label)}</span>` : ""}
                  ${origin ? `<span class="origin-badge ${origin.className}">${esc(origin.label)}</span>` : ""}
                </div>
              </div>
              <p class="qfb-fact"><strong>你知道嗎？</strong> ${esc(sp.funFact || sp.shortHook)}</p>
              <div class="qfb-actions">
                <button type="button" class="btn btn-secondary" data-open-species="${esc(sp.id)}">
                  檢視完整規格檔案
                </button>
                <button type="button" class="btn btn-signal" id="btn-next-question">
                  ${num < total ? "下一題 →" : "檢視探險成績單 →"}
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
        <div class="cert-ribbon">FIELD EXPLORER CREDENTIAL</div>
        <div class="cert-rank-code">${esc(rank.code)}</div>
        <h2 class="cert-rank-title">${esc(rank.title)}</h2>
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
            <span class="cert-stat-num">${state.score}</span>
            <span class="cert-stat-label">總得分</span>
          </div>
          <div class="cert-stat-box">
            <span class="cert-stat-num">${state.bestStreak}</span>
            <span class="cert-stat-label">最高連對</span>
          </div>
        </div>

        <div class="cert-actions">
          <button type="button" class="btn btn-signal" id="btn-play-again">
            再玩一局（換新題目）
          </button>
          <button type="button" class="btn btn-ghost-light" id="btn-back-lobby">
            更換玩法或主題
          </button>
        </div>
      </div>

      <div class="journal-card quiz-review-panel">
        <div class="panel-header">
          <h3 class="panel-title">本局遇見的自然鄰居回顧</h3>
          <span class="panel-hint">點擊任一物種即可檢視完整規格檔案</span>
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
                    ${thumb ? `<img src="${esc(thumb)}" alt="${esc(sp.name)}" loading="lazy" />` : ""}
                    <span class="rev-mark">${h.isCorrect ? "✓" : "✕"}</span>
                  </span>
                  <span class="rev-info">
                    <span class="rev-qno">Q${String(i + 1).padStart(2, "0")} · ${origin ? esc(origin.short) : ""}</span>
                    <strong class="rev-name">${esc(shortName(sp.name))}</strong>
                    <span class="rev-link">檢視檔案 →</span>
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
