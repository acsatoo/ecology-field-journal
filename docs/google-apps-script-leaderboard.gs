/**
 * 小小自然探險手帳 — 自然小挑戰「全班共享 Top 10 英雄榜」Google Apps Script（安全強化版）
 *
 * 資安防護項目：
 * - 完全由伺服器端產生 entryId（不採用前端傳入之 id），杜絕試算表公式注入（Formula Injection）
 * - 所有文字欄位寫入試算表前均濾除控制字元、公式前綴，並加前置單引號強制純文字儲存
 * - 後端嚴格驗算 total（1~10）、correctCount、accuracy、score 合理上限與連對數，防止異常分數灌水
 * - 內建節流保護（每分鐘上限 20 筆）與請求大小上限（2 KB），避免惡意洗榜或耗盡配額
 * - 超過 60 列時自動精簡保留各版本前 25 名，避免試算表無限膨脹
 * - 內建網址與基礎不雅字詞過濾，保護國小生瀏覽環境
 *
 * 更新部署步驟：
 * 1. 打開試算表「小小自然探險手帳｜自然小挑戰英雄榜」→「擴充功能」→「Apps Script」
 * 2. 以本檔完整取代編輯器內容並按「儲存（Ctrl/Cmd + S）」
 * 3. 右上角「部署」→「管理部署作業」→ 點鉛筆「編輯」→ 版本選「建立新版本」→ 按「部署」
 *    （維持「執行身分：我（試算表擁有者）」、「誰可以存取：所有人」，原網址完全不變！）
 */

const SHEET_NAME = "Heroes";
const MAX_TOP = 10;
const MAX_KEEP_PER_EDITION = 25;
const COMPACT_THRESHOLD_ROWS = 60;
const MAX_PAYLOAD_BYTES = 2048;
const RATE_LIMIT_WINDOW_SEC = 60;
const RATE_LIMIT_MAX_REQ = 20;

const BLOCKED_TERMS = [
  "幹你",
  "靠北",
  "靠腰",
  "機掰",
  "雞掰",
  "三小",
  "王八蛋",
  "智障",
  "白癡",
  "低能",
  "去死",
  "色情",
  "fuck",
  "shit",
  "bitch",
  "porn",
  "sex"
];

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function sanitizeText(raw, maxLen) {
  return String(raw || "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[=+\-@]+/, "")
    .slice(0, maxLen);
}

function sanitizeNickname(raw) {
  let name = sanitizeText(raw, 12);
  if (!name) return "小小探險家";

  // Block URLs / domain spam
  if (/(https?:\/\/|www\.|\.[a-z]{2,4}(\/|$))/i.test(name)) {
    return "小小探險家";
  }

  // Basic child-safe profanity check
  const lower = name.toLowerCase();
  for (let i = 0; i < BLOCKED_TERMS.length; i++) {
    if (lower.indexOf(BLOCKED_TERMS[i]) >= 0) {
      return "小小探險家";
    }
  }
  return name;
}

// Prefix leading apostrophe so Google Sheets stores strings strictly as plain text (never formulas / auto-dates)
function toPlainCell(str) {
  const clean = String(str || "").replace(/[\u0000-\u001F\u007F]/g, "");
  return "'" + clean;
}

function checkRateLimit() {
  const cache = CacheService.getScriptCache();
  const bucket = "rl_" + Math.floor(Date.now() / (RATE_LIMIT_WINDOW_SEC * 1000));
  const current = Number(cache.get(bucket) || 0);
  if (current >= RATE_LIMIT_MAX_REQ) {
    return false;
  }
  cache.put(bucket, String(current + 1), RATE_LIMIT_WINDOW_SEC + 10);
  return true;
}

function getHeroSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow([
      "id",
      "name",
      "score",
      "accuracy",
      "correctCount",
      "total",
      "bestStreak",
      "edition",
      "mode",
      "dateStr",
      "ts"
    ]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function compareHeroes(a, b) {
  if (b.score !== a.score) return b.score - a.score;
  if (b.total !== a.total) return b.total - a.total;
  if (b.bestStreak !== a.bestStreak) return b.bestStreak - a.bestStreak;
  return a.ts - b.ts;
}

function readAllBoards(sheet) {
  const values = sheet.getDataRange().getValues();
  const zhuyin = [];
  const advanced = [];

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const name = sanitizeText(row[1], 12);
    if (!name) continue;
    const total = Math.max(1, Math.min(10, Math.round(Number(row[5]) || 10)));
    const correctCount = Math.max(0, Math.min(total, Math.round(Number(row[4]) || 0)));
    const maxScore = Math.round((correctCount / total) * 100);
    const edition = row[7] === "zhuyin" ? "zhuyin" : "advanced";
    const rawScore = Math.round(Number(row[2]) || 0);
    const score =
      edition === "zhuyin" ? maxScore : Math.max(0, Math.min(maxScore, rawScore));

    const entry = {
      id: sanitizeText(row[0], 40) || "row_" + i,
      name: name,
      score: score,
      accuracy: maxScore,
      correctCount: correctCount,
      total: total,
      bestStreak: Math.max(0, Math.min(correctCount, Math.round(Number(row[6]) || 0))),
      edition: edition,
      mode: ["photo", "clue", "origin"].indexOf(String(row[8] || "")) >= 0 ? String(row[8]) : "photo",
      dateStr:
        row[9] instanceof Date
          ? Utilities.formatDate(row[9], "Asia/Taipei", "MM/dd")
          : sanitizeText(row[9], 10),
      ts: Number(row[10]) || 0
    };
    if (entry.edition === "zhuyin") zhuyin.push(entry);
    else advanced.push(entry);
  }

  zhuyin.sort(compareHeroes);
  advanced.sort(compareHeroes);

  return {
    totalRows: Math.max(0, values.length - 1),
    zhuyin: zhuyin,
    advanced: advanced
  };
}

function compactSheetIfNeeded(sheet, allBoards) {
  if (allBoards.totalRows <= COMPACT_THRESHOLD_ROWS) return;

  const kept = allBoards.zhuyin
    .slice(0, MAX_KEEP_PER_EDITION)
    .concat(allBoards.advanced.slice(0, MAX_KEEP_PER_EDITION));

  const header = [
    "id",
    "name",
    "score",
    "accuracy",
    "correctCount",
    "total",
    "bestStreak",
    "edition",
    "mode",
    "dateStr",
    "ts"
  ];
  const rows = [header].concat(
    kept.map(function (it) {
      return [
        toPlainCell(it.id),
        toPlainCell(it.name),
        it.score,
        it.accuracy,
        it.correctCount,
        it.total,
        it.bestStreak,
        toPlainCell(it.edition),
        toPlainCell(it.mode),
        toPlainCell(it.dateStr),
        it.ts
      ];
    })
  );

  sheet.clearContents();
  sheet.getRange(1, 1, rows.length, header.length).setValues(rows);
  sheet.setFrozenRows(1);
}

function doGet() {
  try {
    const sheet = getHeroSheet();
    const allBoards = readAllBoards(sheet);
    return jsonResponse({
      ok: true,
      zhuyin: allBoards.zhuyin.slice(0, MAX_TOP),
      advanced: allBoards.advanced.slice(0, MAX_TOP)
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: "Unable to load leaderboard" });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    if (!checkRateLimit()) {
      return jsonResponse({ ok: false, error: "Too many submissions, please try again shortly" });
    }

    const rawContents = (e && e.postData && e.postData.contents) || "";
    if (!rawContents || rawContents.length > MAX_PAYLOAD_BYTES) {
      return jsonResponse({ ok: false, error: "Invalid payload size" });
    }

    let body;
    try {
      body = JSON.parse(rawContents);
    } catch (_) {
      return jsonResponse({ ok: false, error: "Invalid JSON" });
    }

    if (!body || typeof body !== "object") {
      return jsonResponse({ ok: false, error: "Invalid payload" });
    }

    lock.waitLock(10000);

    const cleanName = sanitizeNickname(body.name);
    const edition = body.edition === "zhuyin" ? "zhuyin" : "advanced";
    const mode = ["photo", "clue", "origin"].indexOf(body.mode) >= 0 ? body.mode : "photo";

    // Strict server-side score & bounds verification (quiz supports 1..10 questions)
    const total = Math.max(1, Math.min(10, Math.round(Number(body.total) || 10)));
    const correctCount = Math.max(0, Math.min(total, Math.round(Number(body.correctCount) || 0)));
    const accuracy = Math.round((correctCount / total) * 100);
    const maxScore = accuracy;
    const minAdvancedScore = Math.max(0, maxScore - correctCount * 3);
    const rawScore = Math.round(Number(body.score) || 0);
    const score =
      edition === "zhuyin"
        ? maxScore
        : Math.max(minAdvancedScore, Math.min(maxScore, rawScore));
    const bestStreak = Math.max(0, Math.min(correctCount, Math.round(Number(body.bestStreak) || 0)));

    const now = new Date();
    const dateStr = Utilities.formatDate(now, "Asia/Taipei", "MM/dd");
    const ts = now.getTime();
    // Always generate ID server-side (never trust client-supplied body.id)
    const id = "hero_" + ts + "_" + Utilities.getUuid().replace(/-/g, "").slice(0, 8);

    const sheet = getHeroSheet();
    sheet.appendRow([
      toPlainCell(id),
      toPlainCell(cleanName),
      score,
      accuracy,
      correctCount,
      total,
      bestStreak,
      toPlainCell(edition),
      toPlainCell(mode),
      toPlainCell(dateStr),
      ts
    ]);

    const allBoards = readAllBoards(sheet);
    compactSheetIfNeeded(sheet, allBoards);

    const topZhuyin = allBoards.zhuyin.slice(0, MAX_TOP);
    const topAdvanced = allBoards.advanced.slice(0, MAX_TOP);
    const targetList = edition === "zhuyin" ? topZhuyin : topAdvanced;
    const rankIdx = targetList.findIndex(function (item) {
      return item.id === id;
    });

    return jsonResponse({
      ok: true,
      entryId: id,
      madeBoard: rankIdx >= 0,
      rank: rankIdx >= 0 ? rankIdx + 1 : null,
      zhuyin: topZhuyin,
      advanced: topAdvanced
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: "Submission failed" });
  } finally {
    lock.releaseLock();
  }
}
