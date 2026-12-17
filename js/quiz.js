/**
 * 自然小挑戰（quiz.html）遊戲邏輯
 * 全自動從全站課程與觀察卡題庫出題，未來新增生態課會自動擴充題目！
 *
 * 雙版本與難度設計：
 * 1. zhuyin  — 注音輕鬆版（低年級推薦）：
 *    僅在「答案選項與正解名稱」標示台灣標準右側直排注音，畫面清爽不雜亂；
 *    維持親切友善難度（完整全圖、雙線索、分類提示、免費小提示），並附答案語音朗讀。
 * 2. advanced — 正常進階版（中高年級挑戰）：
 *    不加注音，題目難度全面升級（同科近似干擾、局部微距特寫、單一田野線索、盲測身世），
 *    答案同樣提供語音朗讀按鈕可聽正確唸法。
 */
window.EcologyApp.boot("quiz", (store) => {
  const { esc, openSpeciesModal } = window.EcologyApp;
  document.title = `自然小挑戰｜${store.site.title}`;

  const STORAGE_KEY = "ecology_journal_quiz_records_v2";
  const EDITION_KEY = "ecology_journal_quiz_edition_v1";
  const LEADERBOARD_KEY = "ecology_journal_quiz_leaderboard_v2";
  const LAST_PLAYER_KEY = "ecology_journal_quiz_last_player_v1";
  const MAX_HERO_ENTRIES = 10;

  const MODE_SHORT_LABELS = {
    photo: "看圖猜謎",
    clue: "線索推理",
    origin: "特有種考驗"
  };

  const SPEAKER_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;

  const EDITIONS = [
    {
      id: "zhuyin",
      code: "ZHUYIN · 輕鬆難度",
      badge: "注音版",
      title: "注音輕鬆版（低年級推薦）",
      desc: "答案選項與正解皆附台灣標準直排注音與語音朗讀，畫面俐落不雜亂；維持完整照片、雙重線索與免費小提示。",
      features: ["答案標示台灣注音", "語音朗讀按鈕", "維持輕鬆難度"]
    },
    {
      id: "advanced",
      code: "STANDARD · 進階挑戰",
      badge: "進階版",
      title: "正常進階版（中高年級挑戰）",
      desc: "不顯示注音且難度全面升級：同類近似生物陷阱選項、局部微距特寫、隱藏名稱與分類提示（滿分 100 分，偷看提示扣 3 分）。",
      features: ["同科近似生物干擾", "微距特寫與盲測身世", "0–100 滿分制（提示 -3 分）"]
    }
  ];

  const MODES = [
    {
      id: "photo",
      num: "01",
      badge: "POPULAR",
      title: "看圖猜猜我是誰",
      descEasy: "觀察上課拍到的真實微距影像，從 4 個選項中辨識出這位自然鄰居。",
      descHard: "挑戰「局部微距特寫鏡頭」搭配同類近似生物混淆選項，且不顯示分類提示！",
      tag: "VISUAL IDENTIFICATION"
    },
    {
      id: "clue",
      num: "02",
      badge: "REASONING",
      title: "生態線索大偵探",
      descEasy: "先從自然特徵與趣味線索推理答案，作答後立刻揭曉真實照片。",
      descHard: "僅提供單一田野特徵描述（外觀或食性棲地），並以同類生物干擾推理！",
      tag: "FIELD DEDUCTION"
    },
    {
      id: "origin",
      num: "03",
      badge: "CONSERVATION",
      title: "特有種 vs. 外來客",
      descEasy: "辨認每一種生物屬於「台灣特有種」、「原生種」、「外來入侵種」或「栽培馴養」。",
      descHard: "隱藏生物名字與身世白話解釋！只憑真實影像考驗你的生態分類功力。",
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

  let savedEdition = "advanced";
  try {
    const rawEd = localStorage.getItem(EDITION_KEY);
    if (rawEd === "zhuyin" || rawEd === "advanced") savedEdition = rawEd;
  } catch (_) {}

  const state = {
    edition: savedEdition, // "zhuyin" (answers with bopomofo + easy) | "advanced" (no bopomofo + harder)
    mode: "photo",
    lessonScope: "all",
    topic: "all",
    targetCount: 10,
    soundEnabled: true,

    // Active session
    questions: [],
    currentIndex: 0,
    score: 0,
    hintPenaltyTotal: 0,
    correctCount: 0,
    streak: 0,
    bestStreak: 0,
    answered: false,
    hintShown: false,
    history: [],

    // Hall of Fame (Top 10)
    boardTab: "all", // "all" | "zhuyin" | "advanced"
    scoreSubmitted: false,
    submittedEntryId: null,
    submittedRank: null,
    submittedMadeBoard: false,
    submittedName: ""
  };

  function isZhuyin() {
    return state.edition === "zhuyin";
  }

  function isHard() {
    return state.edition === "advanced";
  }

  // Render Taiwan Zhuyin strictly for answer strings when Zhuyin mode is enabled
  function ztAnswer(text, forceZhuyin = null) {
    const useZy = forceZhuyin === null ? isZhuyin() : forceZhuyin;
    if (window.EcologyZhuyin) {
      return window.EcologyZhuyin.toHtml(text, useZy);
    }
    return esc(text);
  }

  // ---------- Taiwanese Mandarin Speech Synthesis (Web Speech API) ----------
  const supportsSpeech =
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance === "function";

  let cachedTwVoice = null;
  let activeSpeakBtn = null;

  function resolveTwVoice() {
    if (!supportsSpeech) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    const twVoices = voices.filter((v) => /zh[-_]TW/i.test(v.lang));
    if (twVoices.length) {
      return (
        twVoices.find((v) => /Meijia|美佳|Google|HsiaoChen|Yating/i.test(v.name)) ||
        twVoices[0]
      );
    }
    return voices.find((v) => /^zh/i.test(v.lang)) || null;
  }

  if (supportsSpeech) {
    cachedTwVoice = resolveTwVoice();
    if (typeof window.speechSynthesis.addEventListener === "function") {
      window.speechSynthesis.addEventListener("voiceschanged", () => {
        cachedTwVoice = resolveTwVoice();
      });
    }
  }

  function stopSpeaking() {
    if (supportsSpeech) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
    if (activeSpeakBtn) {
      activeSpeakBtn.classList.remove("is-speaking");
      activeSpeakBtn = null;
    }
  }

  function speakText(text, btnEl = null) {
    if (!supportsSpeech || !text) return;
    stopSpeaking();

    const clean = String(text).replace(/／/g, "、").trim();
    if (!clean) return;

    try {
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = "zh-TW";
      const voice = cachedTwVoice || resolveTwVoice();
      if (voice) utter.voice = voice;
      utter.rate = isZhuyin() ? 0.86 : 0.94;
      utter.pitch = 1.02;

      if (btnEl) {
        activeSpeakBtn = btnEl;
        btnEl.classList.add("is-speaking");
      }

      const cleanup = () => {
        if (btnEl) btnEl.classList.remove("is-speaking");
        if (activeSpeakBtn === btnEl) activeSpeakBtn = null;
      };
      utter.onend = cleanup;
      utter.onerror = cleanup;

      window.speechSynthesis.speak(utter);
    } catch (_) {
      if (btnEl) btnEl.classList.remove("is-speaking");
    }
  }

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
    } catch (_) {}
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

  // Advanced-mode smart distractor selector: prioritizes same family, same category, & similar Chinese name suffix
  function pickHardDistractors(sp, allSpecies) {
    const targetName = shortName(sp.name);
    const last1 = targetName.slice(-1);
    const last2 = targetName.length >= 2 ? targetName.slice(-2) : "";
    const targetFam = String(sp.family || "").split("（")[0].trim();

    const scored = allSpecies
      .filter((other) => other.id !== sp.id)
      .map((other) => {
        let score = Math.random() * 8;
        if (other.category === sp.category) score += 30;
        const otherFam = String(other.family || "").split("（")[0].trim();
        if (targetFam && otherFam && targetFam === otherFam) score += 40;
        const otherName = shortName(other.name);
        if (last2 && otherName.endsWith(last2)) {
          score += 28;
        } else if (last1 && otherName.endsWith(last1)) {
          score += 18;
        }
        if (other.origin === sp.origin) score += 4;
        return { item: other, score };
      })
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, 3).map((s) => s.item);
  }

  function buildQuestions() {
    const pool = getFilteredPool();
    const count = Math.min(state.targetCount, pool.length);
    if (count === 0) return [];

    const hard = isHard();

    let pickedSpecies = [];
    if (state.mode === "origin") {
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
      const cat = store.categoryMap[sp.category];

      if (state.mode === "origin") {
        const originOptions = [
          { id: "endemic", label: "台灣特有種", sub: hard ? "" : "全世界只有台灣才有" },
          { id: "native", label: "台灣原生種", sub: hard ? "" : "台灣自然演化土生土長" },
          { id: "invasive", label: "外來入侵種", sub: hard ? "" : "人為引入、可能影響本土生態" },
          { id: "cultivated", label: "栽培／馴養", sub: hard ? "" : "人類栽種植物或校園馴養水禽" }
        ];
        return {
          mode: "origin",
          hard,
          species: sp,
          photo,
          prompt: hard
            ? "進階盲測：只看這張真實影像，判斷牠在台灣屬於哪一種生態身世？"
            : `猜猜看「${shortName(sp.name)}」在台灣是什麼身世？`,
          hint: hard
            ? `進階提示：這是「${shortName(sp.name)}」，常出沒在「${maskSpeciesName(sp.habitat, sp)}」`
            : `棲地線索：常出沒在「${maskSpeciesName(sp.habitat, sp)}」`,
          correctId: sp.origin,
          options: originOptions
        };
      }

      let distractors;
      if (hard) {
        distractors = pickHardDistractors(sp, allSpecies);
      } else {
        const sameCat = shuffle(allSpecies.filter((other) => other.id !== sp.id && other.category === sp.category));
        const diffCat = shuffle(allSpecies.filter((other) => other.id !== sp.id && other.category !== sp.category));
        distractors = [...sameCat, ...diffCat].slice(0, 3);
      }

      const options = shuffle([sp, ...distractors]).map((item) => {
        const c = store.categoryMap[item.category];
        return {
          id: item.id,
          label: shortName(item.name),
          sub: hard ? "" : c ? c.label : ""
        };
      });

      const maskedHook = maskSpeciesName(sp.shortHook, sp);
      const maskedFun = maskSpeciesName(sp.funFact, sp);
      const maskedAppear = maskSpeciesName(sp.appearance, sp);
      const maskedDiet = maskSpeciesName(sp.diet, sp);
      const maskedHabitat = maskSpeciesName(sp.habitat, sp);

      if (state.mode === "clue") {
        if (hard) {
          const useDietClue = maskedDiet && maskedHabitat && Math.random() < 0.4;
          const hardPrimary = useDietClue
            ? `食性與棲地：${maskedDiet}；常出沒於${maskedHabitat}。`
            : maskedAppear || maskedHook;
          return {
            mode: "clue",
            hard: true,
            species: sp,
            photo,
            prompt: "進階推理：僅依以下單一田野特徵，辨識這位物種是誰？",
            cluePrimary: hardPrimary,
            clueSecondary: "",
            hint: `第二線索（-3 分）：${maskedHook || maskedFun}`,
            correctId: sp.id,
            options
          };
        }
        return {
          mode: "clue",
          hard: false,
          species: sp,
          photo,
          prompt: "根據以下自然線索，推理這位神秘鄰居是誰？",
          cluePrimary: maskedHook || maskedAppear,
          clueSecondary: maskedFun,
          hint: `分類提示：屬於「${cat ? cat.label : "自然生物"}」，常棲息於「${maskedHabitat}」`,
          correctId: sp.id,
          options
        };
      }

      if (hard) {
        const origins = ["center center", "45% 42%", "55% 45%", "50% 38%"];
        return {
          mode: "photo",
          hard: true,
          zoomOrigin: origins[Math.floor(Math.random() * origins.length)],
          species: sp,
          photo,
          prompt: "進階微距挑戰：從局部特寫與相似物種中，精準找出牠是誰！",
          hint: `已拉遠鏡頭（-3 分）：${cat ? cat.label : ""} · ${maskedHook}`,
          correctId: sp.id,
          options
        };
      }

      return {
        mode: "photo",
        hard: false,
        species: sp,
        photo,
        prompt: "仔細觀察這張田野影像，猜猜牠是誰？",
        hint: `提示：${cat ? cat.label : ""} · ${maskedHook}`,
        correctId: sp.id,
        options
      };
    });
  }

  // ---------- LocalStorage Personal Best (separated by edition) ----------
  function loadRecords() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch (_) {
      return {};
    }
  }

  function saveRecord(accuracy, bestStreak) {
    const all = loadRecords();
    const key = state.edition;
    const rec = all[key] || {};
    rec.gamesPlayed = (rec.gamesPlayed || 0) + 1;
    rec.bestAccuracy = Math.max(rec.bestAccuracy || 0, accuracy);
    rec.bestStreak = Math.max(rec.bestStreak || 0, bestStreak);
    all[key] = rec;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch (_) {}
  }

  // ---------- Top-10 Hall of Fame Leaderboard (Cloud Google Sheets + Local Fallback) ----------
  const LEADERBOARD_API_URL = (window.ECOLOGY_CONFIG && window.ECOLOGY_CONFIG.leaderboardApiUrl || "").trim();
  const isCloudLeaderboard = Boolean(LEADERBOARD_API_URL);

  const cloudState = {
    loading: false,
    submitting: false,
    synced: false,
    error: ""
  };

  function compareHeroes(a, b) {
    if (b.score !== a.score) return b.score - a.score;
    if ((b.total || 0) !== (a.total || 0)) return (b.total || 0) - (a.total || 0);
    if ((b.bestStreak || 0) !== (a.bestStreak || 0)) return (b.bestStreak || 0) - (a.bestStreak || 0);
    return (a.ts || 0) - (b.ts || 0);
  }

  function loadLeaderboard() {
    try {
      const parsed = JSON.parse(localStorage.getItem(LEADERBOARD_KEY) || "{}");
      return {
        zhuyin: Array.isArray(parsed.zhuyin) ? parsed.zhuyin : [],
        advanced: Array.isArray(parsed.advanced) ? parsed.advanced : []
      };
    } catch (_) {
      return { zhuyin: [], advanced: [] };
    }
  }

  function saveLeaderboard(board) {
    try {
      localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(board));
    } catch (_) {}
  }

  function refreshVisibleLeaderboards() {
    const lobbyBoard = document.getElementById("quiz-lobby-leaderboard");
    if (lobbyBoard && !document.getElementById("quiz-lobby").classList.contains("hidden")) {
      lobbyBoard.innerHTML = renderLeaderboardInnerHtml(state.boardTab, null);
    }
    const resBoard = document.getElementById("quiz-result-leaderboard");
    if (resBoard && !document.getElementById("quiz-result").classList.contains("hidden")) {
      resBoard.innerHTML = renderLeaderboardInnerHtml(state.boardTab, state.submittedEntryId);
    }
  }

  async function fetchCloudLeaderboard() {
    if (!isCloudLeaderboard || cloudState.loading) return;
    cloudState.loading = true;
    cloudState.error = "";
    refreshVisibleLeaderboards();
    try {
      const sep = LEADERBOARD_API_URL.includes("?") ? "&" : "?";
      const res = await fetch(`${LEADERBOARD_API_URL}${sep}_t=${Date.now()}`, {
        method: "GET",
        cache: "no-store"
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data && data.ok) {
        saveLeaderboard({
          zhuyin: Array.isArray(data.zhuyin) ? data.zhuyin : [],
          advanced: Array.isArray(data.advanced) ? data.advanced : []
        });
        cloudState.synced = true;
      } else {
        cloudState.error = "雲端讀取失敗，暫時顯示快取紀錄。";
      }
    } catch (_) {
      cloudState.error = "暫時無法連線至雲端英雄榜，已顯示最近一次紀錄。";
    } finally {
      cloudState.loading = false;
      if (!document.getElementById("quiz-result").classList.contains("hidden") && !state.scoreSubmitted) {
        renderResultContent();
      } else {
        refreshVisibleLeaderboards();
      }
    }
  }

  function loadLastPlayerName() {
    try {
      return localStorage.getItem(LAST_PLAYER_KEY) || "";
    } catch (_) {
      return "";
    }
  }

  function saveLastPlayerName(name) {
    try {
      localStorage.setItem(LAST_PLAYER_KEY, name);
    } catch (_) {}
  }

  function getBoardEntries(tab = "all") {
    const board = loadLeaderboard();
    if (tab === "zhuyin") return [...board.zhuyin].sort(compareHeroes).slice(0, MAX_HERO_ENTRIES);
    if (tab === "advanced") return [...board.advanced].sort(compareHeroes).slice(0, MAX_HERO_ENTRIES);
    return [...board.zhuyin, ...board.advanced].sort(compareHeroes).slice(0, MAX_HERO_ENTRIES);
  }

  function formatTodayShort() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${m}/${day}`;
  }

  function formatHeroDate(item) {
    if (item && Number(item.ts) > 0) {
      const d = new Date(Number(item.ts));
      if (!Number.isNaN(d.getTime())) {
        return `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`;
      }
    }
    const raw = String(item?.dateStr || "").trim();
    if (/^\d{1,2}\/\d{1,2}$/.test(raw)) return raw;
    if (raw) {
      const parsed = new Date(raw);
      if (!Number.isNaN(parsed.getTime())) {
        return `${String(parsed.getMonth() + 1).padStart(2, "0")}/${String(parsed.getDate()).padStart(2, "0")}`;
      }
    }
    return "";
  }

  function previewHeroRank(edition, score, total, bestStreak) {
    const list = getBoardEntries(edition);
    const probe = { score, total, bestStreak, ts: Date.now() + 1 };
    const merged = [...list, probe].sort(compareHeroes);
    const idx = merged.indexOf(probe);
    if (idx < MAX_HERO_ENTRIES) {
      return { qualifies: true, rank: idx + 1, minScore: list.length >= MAX_HERO_ENTRIES ? list[MAX_HERO_ENTRIES - 1].score : 0 };
    }
    return { qualifies: false, rank: null, minScore: list[MAX_HERO_ENTRIES - 1].score };
  }

  async function submitHeroScore(rawName) {
    if (state.scoreSubmitted || cloudState.submitting) return;
    const cleanName = String(rawName || "").trim().slice(0, 12) || "小小探險家";
    const total = state.questions.length;
    const accuracy = total ? Math.round((state.correctCount / total) * 100) : 0;
    const entry = {
      id: `hero_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: cleanName,
      score: state.score,
      accuracy,
      correctCount: state.correctCount,
      total,
      bestStreak: state.bestStreak,
      edition: state.edition,
      mode: state.mode,
      dateStr: formatTodayShort(),
      ts: Date.now()
    };

    saveLastPlayerName(cleanName);

    if (isCloudLeaderboard) {
      cloudState.submitting = true;
      cloudState.error = "";
      renderResultContent();
      try {
        const res = await fetch(LEADERBOARD_API_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(entry)
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!data || !data.ok) throw new Error(data?.error || "Submit failed");

        saveLeaderboard({
          zhuyin: Array.isArray(data.zhuyin) ? data.zhuyin : [],
          advanced: Array.isArray(data.advanced) ? data.advanced : []
        });
        cloudState.synced = true;

        const madeBoard = Boolean(data.madeBoard);
        state.scoreSubmitted = true;
        state.submittedName = cleanName;
        state.submittedEntryId = madeBoard ? (data.entryId || entry.id) : null;
        state.submittedMadeBoard = madeBoard;
        state.submittedRank = madeBoard ? Number(data.rank) || null : null;
        state.boardTab = state.edition;
        if (madeBoard) playCorrectSound();
      } catch (_) {
        cloudState.error = "上傳雲端失敗，請確認網路後再按一次「登錄分數到英雄榜」。";
      } finally {
        cloudState.submitting = false;
        renderResultContent();
      }
      return;
    }

    const board = loadLeaderboard();
    const bucket = [...(board[state.edition] || []), entry].sort(compareHeroes).slice(0, MAX_HERO_ENTRIES);
    board[state.edition] = bucket;
    saveLeaderboard(board);

    const editionRankIdx = bucket.findIndex((item) => item.id === entry.id);
    const madeBoard = editionRankIdx >= 0;

    state.scoreSubmitted = true;
    state.submittedName = cleanName;
    state.submittedEntryId = madeBoard ? entry.id : null;
    state.submittedMadeBoard = madeBoard;
    state.submittedRank = madeBoard ? editionRankIdx + 1 : null;
    state.boardTab = state.edition;

    if (madeBoard) playCorrectSound();
    renderResultContent();
  }

  function renderLeaderboardInnerHtml(tab, highlightId = null) {
    const entries = getBoardEntries(tab);
    const totalSaved = loadLeaderboard().zhuyin.length + loadLeaderboard().advanced.length;
    const tabs = [
      { id: "all", label: "全部 Top 10" },
      { id: "zhuyin", label: "注音輕鬆版" },
      { id: "advanced", label: "正常進階版" }
    ];

    const rowsHtml = entries.length
      ? `<div class="lb-list" role="list">
          ${entries
            .map((item, idx) => {
              const rankNum = idx + 1;
              const rankClass =
                rankNum === 1 ? "rank-gold" : rankNum === 2 ? "rank-silver" : rankNum === 3 ? "rank-bronze" : "";
              const isNew = highlightId && item.id === highlightId;
              const edTag = item.edition === "zhuyin" ? "注音版" : "進階版";
              const modeTag = MODE_SHORT_LABELS[item.mode] || "自然挑戰";
              const safeCorrect = Number(item.correctCount) || 0;
              const safeTotal = Number(item.total) || 0;
              const safeAcc = Number(item.accuracy) || 0;
              const safeScore = Number(item.score) || 0;
              return `
                <div class="lb-row ${rankClass} ${isNew ? "is-new-hero" : ""}" role="listitem">
                  <span class="lb-rank">${String(rankNum).padStart(2, "0")}</span>
                  <div class="lb-player">
                    <div class="lb-name-line">
                      <strong class="lb-name">${esc(item.name)}</strong>
                      ${isNew ? `<span class="lb-new-pill">NEW</span>` : ""}
                    </div>
                    <div class="lb-meta">
                      <span class="lb-ed-tag ${item.edition === "advanced" ? "is-hard" : ""}">${esc(edTag)}</span>
                      <span>${esc(modeTag)}</span>
                      <span>答對 ${safeCorrect}/${safeTotal}（${safeAcc}%）</span>
                    </div>
                  </div>
                  <div class="lb-score-col">
                    <strong class="lb-score">${safeScore}<span>PTS</span></strong>
                    <span class="lb-date">${esc(formatHeroDate(item))}</span>
                  </div>
                </div>`;
            })
            .join("")}
        </div>`
      : `<div class="lb-empty">
          <div class="lb-empty-num">TOP 10</div>
          <p>這個分類還沒有英雄留名！完成一局挑戰，搶下第一位冠軍寶座吧。</p>
        </div>`;

    const statusPill = isCloudLeaderboard
      ? `<span class="lb-live-badge ${cloudState.loading ? "is-loading" : ""}">${
          cloudState.loading ? "同步中…" : "CLOUD LIVE · 全班共享"
        }</span>`
      : "";

    const actionRight = isCloudLeaderboard
      ? `<button type="button" class="lb-refresh-btn" id="btn-refresh-leaderboard" ${cloudState.loading ? "disabled" : ""}>重新整理</button>`
      : totalSaved > 0
        ? `<button type="button" class="lb-clear-btn" id="btn-clear-leaderboard" title="清除這台裝置上的英雄榜紀錄">清空紀錄</button>`
        : "";

    const footnoteText = isCloudLeaderboard
      ? cloudState.error || "全班跨裝置即時雲端英雄榜（連結 Google 試算表），任何手機、平板或電腦的挑戰紀錄皆會同步排名。"
      : "目前為本機瀏覽器紀錄模式；連結 Google 試算表後即可開啟全班跨裝置共享英雄榜。";

    return `
      <div class="lb-header">
        <div>
          <div class="lb-kicker-row">
            <span class="lb-kicker">HALL OF FAME · TOP 10</span>
            ${statusPill}
          </div>
          <h3 class="lb-title">自然探險英雄榜（前 10 名）</h3>
        </div>
        <div class="lb-controls">
          <div class="lb-tabs" role="tablist" aria-label="切換英雄榜版本">
            ${tabs
              .map(
                (t) => `
                  <button type="button" class="lb-tab-btn ${tab === t.id ? "active" : ""}" data-lb-tab="${t.id}" role="tab" aria-selected="${tab === t.id}">
                    ${esc(t.label)}
                  </button>`
              )
              .join("")}
          </div>
          ${actionRight}
        </div>
      </div>
      ${rowsHtml}
      <div class="lb-footnote">${esc(footnoteText)}</div>
    `;
  }

  function getExplorerRank(accuracy) {
    if (accuracy >= 90) {
      return {
        code: isHard() ? "RANK S+ · MASTER" : "RANK S · MASTER",
        title: isHard() ? "傳說級生態鑑定大師" : "傳說級自然觀察大師",
        msg: isHard()
          ? "太驚人了！連高難度進階挑戰都完全難不倒你！"
          : "太神了！你幾乎把所有台灣自然鄰居都記在腦海裡了！"
      };
    }
    if (accuracy >= 70) {
      return {
        code: "RANK A · RANGER",
        title: "森林小小探險王",
        msg: "超棒的表現！你已經擁有一雙非常敏銳的生態觀察眼。"
      };
    }
    if (accuracy >= 50) {
      return {
        code: "RANK B · SCOUT",
        title: "敏銳生態小偵探",
        msg: "做得很好！再多翻幾張規格檔案，很快就能晉級探險王。"
      };
    }
    return {
      code: "RANK C · ROOKIE",
      title: "自然探險新手村",
      msg: "很好的暖身！每次答錯都是認識新生物的開始，再挑戰一次吧！"
    };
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

  function syncZhuyinBodyClass() {
    const mainEl = document.getElementById("quiz-main");
    if (mainEl) {
      mainEl.classList.toggle("quiz-zhuyin-mode", isZhuyin());
    }
  }

  function renderLobby() {
    syncZhuyinBodyClass();

    // Keep lobby crisp & clean (no cluttered zhuyin on instructions)
    document.getElementById("quiz-edition-grid").innerHTML = EDITIONS.map((ed) => {
      const active = state.edition === ed.id;
      return `
        <button
          type="button"
          class="journal-card quiz-edition-card ${active ? "active" : ""} ${ed.id === "zhuyin" ? "edition-zhuyin" : "edition-advanced"}"
          data-quiz-edition="${esc(ed.id)}"
          role="radio"
          aria-checked="${active}"
        >
          <div class="qe-top">
            <span class="qe-code">${esc(ed.code)}</span>
            <span class="qe-badge">${ed.id === "zhuyin" ? ztAnswer(ed.badge, true) : esc(ed.badge)}</span>
          </div>
          <h2 class="qe-title">${esc(ed.title)}</h2>
          <p class="qe-desc">${esc(ed.desc)}</p>
          <div class="qe-features">
            ${ed.features.map((f) => `<span class="qe-feat-chip">${esc(f)}</span>`).join("")}
          </div>
        </button>`;
    }).join("");

    document.getElementById("quiz-mode-grid").innerHTML = MODES.map((m) => {
      const active = state.mode === m.id;
      const desc = isHard() ? m.descHard : m.descEasy;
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
          <p class="qm-desc">${esc(desc)}</p>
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

    const allRecs = loadRecords();
    const rec = allRecs[state.edition] || {};
    const recEl = document.getElementById("quiz-record-strip");
    if (rec.gamesPlayed) {
      recEl.classList.remove("hidden");
      const edLabel = isZhuyin() ? "注音輕鬆版戰績" : "正常進階版戰績";
      recEl.innerHTML = `
        <span class="qr-label">PERSONAL BEST · ${esc(edLabel)}</span>
        <div class="qr-stats">
          <span>已挑戰 <strong>${rec.gamesPlayed}</strong> 局</span>
          <span>最高正確率 <strong>${rec.bestAccuracy}%</strong></span>
          <span>最高連對 <strong>${rec.bestStreak}</strong> 題</span>
        </div>`;
    } else {
      recEl.classList.add("hidden");
    }

    syncSoundButtons();

    const lobbyBoardEl = document.getElementById("quiz-lobby-leaderboard");
    if (lobbyBoardEl) {
      lobbyBoardEl.innerHTML = renderLeaderboardInnerHtml(state.boardTab, null);
    }
  }

  // ---------- Stage Switching ----------
  function showStage(stageName) {
    stopSpeaking();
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
    state.hintPenaltyTotal = 0;
    state.correctCount = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.answered = false;
    state.hintShown = false;
    state.history = [];
    state.scoreSubmitted = false;
    state.submittedEntryId = null;
    state.submittedRank = null;
    state.submittedMadeBoard = false;
    state.submittedName = "";

    syncZhuyinBodyClass();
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

    const hudEd = document.getElementById("hud-edition");
    if (hudEd) {
      hudEd.textContent = isZhuyin() ? "注音輕鬆版" : "進階挑戰版";
      hudEd.classList.toggle("is-hard", isHard());
    }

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
    const sp = q.species;
    const spShort = shortName(sp.name);
    const cat = store.categoryMap[sp.category];
    const origin = store.originStatuses[sp.origin];

    let visualHtml = "";
    if (q.mode === "clue") {
      visualHtml = `
        <div class="quiz-clue-stage ${state.answered ? "revealed" : ""}">
          <div class="quiz-clue-box">
            <span class="quiz-clue-kicker">${q.hard ? "ADVANCED CLUE · 進階田野特徵" : "FIELD CLUE · 自然線索"}</span>
            <p class="quiz-clue-main">「${esc(q.cluePrimary)}」</p>
            ${q.clueSecondary ? `<p class="quiz-clue-sub">${esc(q.clueSecondary)}</p>` : ""}
          </div>
          ${
            state.answered && q.photo
              ? `<div class="quiz-reveal-photo">
                  <img src="${esc(q.photo.thumb)}" alt="${esc(sp.name)}" />
                  <span class="quiz-reveal-tag">答案揭曉</span>
                </div>`
              : `<div class="quiz-mystery-box" aria-hidden="true">
                  <span class="quiz-mystery-q">?</span>
                  <span class="quiz-mystery-text">作答後揭曉真實影像</span>
                </div>`
          }
        </div>`;
    } else {
      const isZoomed = q.mode === "photo" && q.hard && !state.answered && !state.hintShown;
      const zoomStyle = isZoomed ? `style="transform-origin: ${esc(q.zoomOrigin || "center center")};"` : "";

      let captionHtml = "";
      if (q.mode === "origin") {
        if (q.hard && !state.answered && !state.hintShown) {
          captionHtml = `<div class="quiz-polaroid-name quiz-polaroid-mystery">BLIND ORIGIN TEST · 名稱已隱藏</div>`;
        } else {
          captionHtml = `
            <div class="quiz-polaroid-name quiz-polaroid-name-row">
              <span>${ztAnswer(spShort)}</span>
              ${
                supportsSpeech
                  ? `<button type="button" class="inline-speak-btn" data-speak-text="${esc(spShort)}" aria-label="朗讀 ${esc(spShort)}" title="唸出名稱">${SPEAKER_SVG}</button>`
                  : ""
              }
            </div>`;
        }
      } else {
        if (state.answered) {
          captionHtml = `
            <div class="quiz-polaroid-name quiz-polaroid-name-row">
              <span>${ztAnswer(spShort)}</span>
              ${
                supportsSpeech
                  ? `<button type="button" class="inline-speak-btn" data-speak-text="${esc(spShort)}" aria-label="朗讀 ${esc(spShort)}" title="唸出名稱">${SPEAKER_SVG}</button>`
                  : ""
              }
            </div>`;
        } else {
          captionHtml = `<div class="quiz-polaroid-name quiz-polaroid-mystery">${
            isZoomed ? "MACRO ZOOM · 局部特寫鏡頭" : "IDENTIFY SPECIMEN"
          }</div>`;
        }
      }

      visualHtml = `
        <div class="quiz-photo-wrap">
          <div class="quiz-polaroid ${isZoomed ? "quiz-polaroid-zoom" : ""}">
            <div class="quiz-polaroid-frame">
              <img src="${esc(q.photo.thumb)}" alt="猜猜這是什麼生物" ${zoomStyle} />
              ${isZoomed ? `<span class="quiz-zoom-tag">MACRO ZOOM 1.5×</span>` : ""}
            </div>
            ${captionHtml}
          </div>
        </div>`;
    }

    const lastAnswer = state.answered ? state.history[state.history.length - 1] : null;
    const correctAnswerText = q.mode === "origin" ? origin.label : spShort;

    const hintBtnText = q.hard
      ? q.mode === "photo"
        ? "拉遠鏡頭＋提示（-3 分）"
        : q.mode === "origin"
          ? "偷看名稱與棲地（-3 分）"
          : "解鎖第二線索（-3 分）"
      : "偷看小提示";

    document.getElementById("quiz-question-card").innerHTML = `
      <div class="quiz-q-header">
        <span class="quiz-q-mode-pill">${modeMeta ? `${modeMeta.num} / ${esc(modeMeta.title)}` : ""}</span>
        ${
          !state.answered && !state.hintShown
            ? `<button type="button" class="quiz-hint-btn ${q.hard ? "hint-btn-hard" : ""}" id="btn-show-hint">${esc(hintBtnText)}</button>`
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
            let itemCls = "quiz-choice-item";
            let btnCls = "quiz-choice-btn";
            let statusIcon = "";
            if (state.answered) {
              if (opt.id === q.correctId) {
                itemCls += " is-correct";
                btnCls += " is-correct";
                statusIcon = "✓";
              } else if (lastAnswer && opt.id === lastAnswer.pickedId) {
                itemCls += " is-wrong";
                btnCls += " is-wrong";
                statusIcon = "✕";
              } else {
                itemCls += " is-dimmed";
                btnCls += " is-dimmed";
              }
            }
            return `
              <div class="${itemCls}">
                <button
                  type="button"
                  class="${btnCls}"
                  data-pick-option="${esc(opt.id)}"
                  ${state.answered ? "disabled" : ""}
                >
                  <span class="qc-letter">${letters[idx]}</span>
                  <span class="qc-text">
                    <strong class="qc-label">${ztAnswer(opt.label)}</strong>
                    ${opt.sub ? `<span class="qc-sub">${esc(opt.sub)}</span>` : ""}
                  </span>
                  ${statusIcon ? `<span class="qc-status">${statusIcon}</span>` : ""}
                </button>
                ${
                  supportsSpeech
                    ? `<button
                        type="button"
                        class="qc-speak-btn"
                        data-speak-text="${esc(opt.label)}"
                        aria-label="播放答案唸法：${esc(opt.label)}"
                        title="播放聲音：${esc(opt.label)}"
                      >${SPEAKER_SVG}</button>`
                    : ""
                }
              </div>`;
          })
          .join("")}
      </div>

      ${
        state.answered && lastAnswer
          ? `<div class="quiz-feedback-panel ${lastAnswer.isCorrect ? "fb-correct" : "fb-wrong"}">
              <div class="qfb-head">
                <div class="qfb-headline-wrap">
                  <strong class="qfb-headline">
                    ${
                      lastAnswer.isCorrect
                        ? `${esc(lastAnswer.message)} 正解：「${ztAnswer(correctAnswerText)}」`
                        : `${esc(lastAnswer.message)} 正解是「${ztAnswer(correctAnswerText)}」`
                    }
                  </strong>
                  ${
                    supportsSpeech
                      ? `<button type="button" class="qfb-speak-btn" data-speak-text="${esc(correctAnswerText)}" aria-label="朗讀正確答案 ${esc(correctAnswerText)}" title="唸出正確答案">
                          ${SPEAKER_SVG}
                          <span>唸出答案</span>
                        </button>`
                      : ""
                  }
                </div>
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

    stopSpeaking();
    const isCorrect = optionId === q.correctId;
    state.answered = true;

    if (isCorrect) {
      state.correctCount += 1;
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      const total = state.questions.length || 1;
      if (q.hard && state.hintShown) {
        const maxPerQPenalty = Math.max(0, Math.floor(100 / total) - 1);
        state.hintPenaltyTotal += Math.min(3, maxPerQPenalty);
      }
      const rawScore = Math.round((state.correctCount / total) * 100);
      state.score = Math.max(0, Math.min(100, rawScore - state.hintPenaltyTotal));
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
    stopSpeaking();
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

  // ---------- Render Result Certificate & Hall of Fame ----------
  function renderResult() {
    const total = state.questions.length;
    const accuracy = Math.round((state.correctCount / total) * 100);
    saveRecord(accuracy, state.bestStreak);
    playFanfareSound();
    state.boardTab = state.edition;

    showStage("result");
    renderResultContent();
    if (isCloudLeaderboard) fetchCloudLeaderboard();

    const nameInput = document.getElementById("hero-name-input");
    if (nameInput && !nameInput.value) {
      nameInput.focus();
    }
  }

  function renderResultContent() {
    const total = state.questions.length;
    const accuracy = total ? Math.round((state.correctCount / total) * 100) : 0;
    const rank = getExplorerRank(accuracy);

    const edRibbon = isZhuyin()
      ? "FIELD EXPLORER CREDENTIAL · 注音輕鬆版"
      : "FIELD EXPLORER CREDENTIAL · 進階挑戰版";
    const edShort = isZhuyin() ? "注音輕鬆版" : "正常進階版";
    const preview = previewHeroRank(state.edition, state.score, total, state.bestStreak);
    const savedName = loadLastPlayerName();

    let submitSectionHtml = "";
    if (!state.scoreSubmitted) {
      const promptText = preview.qualifies
        ? `太棒了！你的 <strong>${state.score} 分</strong> 可以登上「${edShort}」英雄榜 <strong>第 ${preview.rank} 名</strong>，快留下名字記錄戰績！`
        : `目前「${edShort}」前 10 名門檻為 <strong>${preview.minScore} 分</strong>，再挑戰一次就能擠進榜單喔！`;

      submitSectionHtml = `
        <div class="journal-card quiz-submit-box">
          <div class="qsb-header">
            <span class="qsb-kicker">RECORD YOUR SCORE · 英雄榜留名</span>
            <p class="qsb-prompt">${promptText}</p>
          </div>
          ${
            preview.qualifies
              ? `<form class="qsb-form" id="hero-submit-form">
                  <input
                    type="text"
                    id="hero-name-input"
                    class="qsb-input"
                    maxlength="12"
                    placeholder="輸入探險家名字或暱稱（最多 12 字）"
                    value="${esc(savedName)}"
                    autocomplete="nickname"
                    required
                  />
                  <button type="submit" class="btn btn-signal qsb-submit-btn" ${cloudState.submitting ? "disabled" : ""}>
                    ${cloudState.submitting ? "上傳成績中…" : "登錄分數到英雄榜 →"}
                  </button>
                </form>
                ${cloudState.error ? `<div class="qsb-err-note">${esc(cloudState.error)}</div>` : ""}`
              : `<div class="qsb-miss-note">本局得分 ${state.score} 分未超過目前第 10 名（${preview.minScore} 分），按下上方「再玩一局」繼續衝刺！</div>`
          }
        </div>`;
    } else {
      const doneMsg = state.submittedMadeBoard
        ? `已為「<strong>${esc(state.submittedName)}</strong>」登錄 <strong>${state.score} 分</strong>，正式名列「${edShort}」英雄榜 <strong>第 ${state.submittedRank} 名</strong>！`
        : `已收到「${esc(state.submittedName)}」的成績，差一點點就能進入前 10 名，再挑戰一次吧！`;
      submitSectionHtml = `
        <div class="journal-card quiz-submit-box is-submitted">
          <div class="qsb-done-row">
            <span class="qsb-done-badge">✓ RECORDED</span>
            <p class="qsb-prompt">${doneMsg}</p>
          </div>
        </div>`;
    }

    document.getElementById("quiz-result").innerHTML = `
      <div class="journal-card quiz-cert-card">
        <div class="cert-ribbon">${esc(edRibbon)}</div>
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
            更換玩法或版本
          </button>
        </div>
      </div>

      ${submitSectionHtml}

      <div class="journal-card quiz-leaderboard-panel" id="quiz-result-leaderboard">
        ${renderLeaderboardInnerHtml(state.boardTab, state.submittedEntryId)}
      </div>

      <div class="journal-card quiz-review-panel">
        <div class="panel-header">
          <h3 class="panel-title">本局遇見的自然鄰居回顧</h3>
          <span class="panel-hint">點擊物種可檢視規格檔案，或按喇叭聽唸法</span>
        </div>
        <div class="quiz-review-grid">
          ${state.history
            .map((h, i) => {
              const sp = h.question.species;
              const nameClean = shortName(sp.name);
              const thumb = h.question.photo?.thumb || sp.photos?.[0]?.thumb || "";
              const origin = store.originStatuses[sp.origin];
              return `
                <div class="quiz-review-row ${h.isCorrect ? "rev-ok" : "rev-miss"}">
                  <button type="button" class="quiz-review-item ${h.isCorrect ? "rev-ok" : "rev-miss"}" data-open-species="${esc(sp.id)}">
                    <span class="rev-thumb">
                      ${thumb ? `<img src="${esc(thumb)}" alt="${esc(sp.name)}" loading="lazy" />` : ""}
                      <span class="rev-mark">${h.isCorrect ? "✓" : "✕"}</span>
                    </span>
                    <span class="rev-info">
                      <span class="rev-qno">Q${String(i + 1).padStart(2, "0")} · ${origin ? esc(origin.short) : ""}</span>
                      <strong class="rev-name">${ztAnswer(nameClean)}</strong>
                      <span class="rev-link">檢視檔案 →</span>
                    </span>
                  </button>
                  ${
                    supportsSpeech
                      ? `<button type="button" class="rev-speak-btn" data-speak-text="${esc(nameClean)}" aria-label="朗讀 ${esc(nameClean)}" title="播放聲音">${SPEAKER_SVG}</button>`
                      : ""
                  }
                </div>`;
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

  document.addEventListener("submit", (e) => {
    if (e.target && e.target.id === "hero-submit-form") {
      e.preventDefault();
      const input = document.getElementById("hero-name-input");
      submitHeroScore(input ? input.value : "");
    }
  });

  document.addEventListener("click", (e) => {
    const lbTabBtn = e.target.closest("[data-lb-tab]");
    if (lbTabBtn) {
      state.boardTab = lbTabBtn.dataset.lbTab;
      const lobbyBoard = document.getElementById("quiz-lobby-leaderboard");
      if (lobbyBoard && !document.getElementById("quiz-lobby").classList.contains("hidden")) {
        lobbyBoard.innerHTML = renderLeaderboardInnerHtml(state.boardTab, null);
      }
      const resBoard = document.getElementById("quiz-result-leaderboard");
      if (resBoard && !document.getElementById("quiz-result").classList.contains("hidden")) {
        resBoard.innerHTML = renderLeaderboardInnerHtml(state.boardTab, state.submittedEntryId);
      }
      return;
    }

    if (e.target.closest("#btn-refresh-leaderboard")) {
      fetchCloudLeaderboard();
      return;
    }

    if (e.target.closest("#btn-clear-leaderboard")) {
      if (window.confirm("確定要清空這台裝置上的所有英雄榜紀錄嗎？")) {
        saveLeaderboard({ zhuyin: [], advanced: [] });
        state.submittedEntryId = null;
        const lobbyBoard = document.getElementById("quiz-lobby-leaderboard");
        if (lobbyBoard && !document.getElementById("quiz-lobby").classList.contains("hidden")) {
          lobbyBoard.innerHTML = renderLeaderboardInnerHtml(state.boardTab, null);
        }
        const resBoard = document.getElementById("quiz-result-leaderboard");
        if (resBoard && !document.getElementById("quiz-result").classList.contains("hidden")) {
          resBoard.innerHTML = renderLeaderboardInnerHtml(state.boardTab, null);
        }
      }
      return;
    }
    const speakBtn = e.target.closest("[data-speak-text]");
    if (speakBtn) {
      e.stopPropagation();
      speakText(speakBtn.dataset.speakText, speakBtn);
      return;
    }

    const edBtn = e.target.closest("[data-quiz-edition]");
    if (edBtn) {
      state.edition = edBtn.dataset.quizEdition;
      try {
        localStorage.setItem(EDITION_KEY, state.edition);
      } catch (_) {}
      renderLobby();
      return;
    }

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
  if (isCloudLeaderboard) fetchCloudLeaderboard();
});
