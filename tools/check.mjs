// 公開前の点検。使い方: node tools/check.mjs
// 1) ページに書いてある日付・時間・会場・主催が、元の情報(assets/site-data.js)と同じか
// 2) 検索やSNSに出る文の日付と「予定」が、元の情報と合っているか
// 3) ページの中のリンクと画像が、実際にあるか
// 4) 出店者・協賛の書きまちがい(ジャンルの名前・ロゴの場所)がないか
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
globalThis.window = {};
(0, eval)(readFileSync(join(root, "assets/site-data.js"), "utf8"));
const { texts, calendar, cats } = createRequire(import.meta.url)("../assets/site.js");
const S = window.SITE, T = texts(S), bad = [];
const pages = ["index.html", "history.html", "sponsor.html"];
for (const p of pages) {
  const h = readFileSync(join(root, p), "utf8");
  for (const [, k, v] of h.matchAll(/data-site="(\w+)"[^>]*>([^<]*)</g)) {
    if (!(k in T)) bad.push(`${p}: data-site="${k}" という名前は無い`);
    else if (v !== T[k]) bad.push(`${p}: 「${v}」→ 元の情報は「${T[k]}」`);
  }
  const head = h.slice(0, h.indexOf("</head>"));
  for (const [, t] of head.matchAll(/(?:<title>|content=")([^"<]*\d{4}年\d+月\d+日[^"<]*)/g)) {
    if (!t.includes(T.day + T.week)) bad.push(`${p}: 検索・SNS用の文の日付が違う「${t}」`);
    if (t.includes("予定") !== (S.event.status === "予定")) bad.push(`${p}: 検索・SNS用の文の「予定」が合わない「${t}」`);
  }
  const start = h.match(/"startDate":"([\d-]+)/);
  if (start && start[1] !== S.event.date) bad.push(`${p}: 検索用の startDate が違う ${start[1]}`);
  for (const [, u] of h.matchAll(/(?:href|src)="([^"]*)"/g)) {
    if (!u || /^(https?:|mailto:|tel:)/.test(u)) continue;
    const [f, id] = u.split("#"), file = f ? join(root, dirname(p), f) : join(root, p);
    if (!existsSync(file)) bad.push(`${p}: リンク先が無い ${u}`);
    else if (id && !readFileSync(file, "utf8").includes(`id="${id}"`)) bad.push(`${p}: 行き先の場所が無い ${u}`);
  }
}
// カレンダー用のファイル(時刻は世界標準時で書いてある)が、元の情報と同じか
const ics = readFileSync(join(root, "assets/market.ics"), "utf8");
const utc = (x) => new Date(x.replace(/(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)/, "$1-$2-$3T$4:$5:$6+09:00")).toISOString().replace(/[-:]|\.000/g, "");
const [from, to] = calendar(S).match(/\d{8}T\d{6}/g).map(utc);
if (!ics.includes("DTSTART:" + from) || !ics.includes("DTEND:" + to)) bad.push("market.ics の日付・時間が違う");
if (ics.includes("(予定)") !== (S.event.status === "予定") || !ics.includes(S.event.no)) bad.push("market.ics の題が違う");
if (S.noticeUntil && !/^\d{4}-\d{2}-\d{2}$/.test(S.noticeUntil)) bad.push(`noticeUntil の書き方が違う ${S.noticeUntil}`);
for (const s of S.shops) if (!cats[s.cat]) bad.push(`出店者「${s.name}」の cat が違う ${s.cat}`);
for (const s of S.sponsors) {
  if (!["large", "logo", "name"].includes(s.size)) bad.push(`協賛「${s.name}」の size が違う ${s.size}`);
  if (s.size !== "name" && !s.logo) bad.push(`協賛「${s.name}」のロゴがまだ無い`);
}
for (const s of [...S.shops, ...S.sponsors]) {
  if (!s.name) bad.push("名前が空の出店者・協賛がある");
  if (s.logo && !existsSync(join(root, s.logo))) bad.push(`「${s.name}」のロゴが無い ${s.logo}`);
}
console.log(bad.length ? "直す所:\n- " + bad.join("\n- ") : `問題なし(${pages.length}ページ)`);
process.exitCode = bad.length ? 1 : 0;
