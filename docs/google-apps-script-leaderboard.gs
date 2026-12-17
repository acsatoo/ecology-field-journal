/**
 * 小小自然探險手帳 — 自然小挑戰「全班共享 Top 10 英雄榜」Google Apps Script
 *
 * 部署步驟（只要一次、約 30 秒）：
 * 1. 打開試算表「小小自然探險手帳｜自然小挑戰英雄榜」
 * 2. 上方選單點「擴充功能」→「Apps Script」
 * 3. 把編輯器內原有程式碼清空，貼上本檔全部內容後按「儲存（Ctrl/Cmd + S）」
 * 4. 右上角按「部署」→「新增部署作業」
 * 5. 類型選「網頁應用程式」：
 *    - 執行身分：我（acsatoo@gmail.com）
 *    - 誰可以存取：所有人（Anyone）
 * 6. 按「部署」→ 同意權限 → 複製產生的「網頁應用程式網址」（https://script.google.com/macros/s/.../exec）
 */

const SHEET_NAME = "Heroes";
const MAX_TOP = 10;

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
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

function readTopBoards(sheet) {
  const values = sheet.getDataRange().getValues();
  const zhuyin = [];
  const advanced = [];

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const name = String(row[1] || "").trim();
    if (!name) continue;
    const entry = {
      id: String(row[0] || "row_" + i),
      name: name,
      score: Number(row[2]) || 0,
      accuracy: Number(row[3]) || 0,
      correctCount: Number(row[4]) || 0,
      total: Number(row[5]) || 0,
      bestStreak: Number(row[6]) || 0,
      edition: row[7] === "zhuyin" ? "zhuyin" : "advanced",
      mode: String(row[8] || "photo"),
      dateStr:
        row[9] instanceof Date
          ? Utilities.formatDate(row[9], "Asia/Taipei", "MM/dd")
          : String(row[9] || ""),
      ts: Number(row[10]) || 0
    };
    if (entry.edition === "zhuyin") zhuyin.push(entry);
    else advanced.push(entry);
  }

  zhuyin.sort(compareHeroes);
  advanced.sort(compareHeroes);

  return {
    zhuyin: zhuyin.slice(0, MAX_TOP),
    advanced: advanced.slice(0, MAX_TOP)
  };
}

function doGet() {
  try {
    const sheet = getHeroSheet();
    const boards = readTopBoards(sheet);
    return jsonResponse({ ok: true, zhuyin: boards.zhuyin, advanced: boards.advanced });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");

    // Prevent formula injection and trim to max 12 chars
    let cleanName = String(body.name || "").trim().replace(/^[=+\-@]+/, "").slice(0, 12);
    if (!cleanName) cleanName = "小小探險家";

    const total = Math.max(1, Math.min(30, Math.round(Number(body.total) || 10)));
    const correctCount = Math.max(0, Math.min(total, Math.round(Number(body.correctCount) || 0)));
    const score = Math.max(0, Math.min(100, Math.round(Number(body.score) || 0)));
    const accuracy = Math.max(0, Math.min(100, Math.round(Number(body.accuracy) || 0)));
    const bestStreak = Math.max(0, Math.min(total, Math.round(Number(body.bestStreak) || 0)));
    const edition = body.edition === "zhuyin" ? "zhuyin" : "advanced";
    const mode = ["photo", "clue", "origin"].indexOf(body.mode) >= 0 ? body.mode : "photo";

    const now = new Date();
    const dateStr = Utilities.formatDate(now, "Asia/Taipei", "MM/dd");
    const ts = now.getTime();
    const id = String(body.id || "hero_" + ts);

    const sheet = getHeroSheet();
    sheet.appendRow([
      id,
      cleanName,
      score,
      accuracy,
      correctCount,
      total,
      bestStreak,
      edition,
      mode,
      dateStr,
      ts
    ]);

    const boards = readTopBoards(sheet);
    const targetList = boards[edition] || [];
    const rankIdx = targetList.findIndex(function (item) {
      return item.id === id;
    });

    return jsonResponse({
      ok: true,
      entryId: id,
      madeBoard: rankIdx >= 0,
      rank: rankIdx >= 0 ? rankIdx + 1 : null,
      zhuyin: boards.zhuyin,
      advanced: boards.advanced
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
