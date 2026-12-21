// ビルド結果（dist/）の点検：生産終了機には購入リンク（amazon.co.jp/dp）も機種リンクの計測属性も出ていないこと。
// 販売中の機種のリンクは data-mc に自分の slug を持つこと。違反があれば終了コード1（deploy-mixhost のビルドで実行）。
// 使い方: node scripts/check-machine-links.mjs [distのパス。既定 dist]
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { MACHINES } from "../data.mjs";
const D = process.argv[2] || new URL("../dist/", import.meta.url).pathname;
const bad = [];
let links = 0;
for (const m of MACHINES) {
  const h = readFileSync(join(D, "m", m.slug, "index.html"), "utf8");
  const card = (h.match(/<section class="mcard"[\s\S]*?<\/section>/) || [""])[0];
  const mc = [...h.matchAll(/data-mc="([^"]*)"/g)].map((x) => x[1]);
  if (m.status == "end" && (card || mc.length)) bad.push(`機種ページ ${m.slug}（生産終了）に機種リンク`);
  if (m.status == "now" && mc.some((s) => s != m.slug)) bad.push(`機種ページ ${m.slug} の data-mc が別の slug`);
  if (card && !/href="https:\/\/www\.amazon\.co\.jp\/dp\/[A-Z0-9]{10}/.test(card)) bad.push(`機種ページ ${m.slug} のリンクが商品ページでない`);
  links += mc.length;
}
// トップ：window.D の機種データ [6] URL・[8] 画像。生産終了機は空であること
const top = readFileSync(join(D, "index.html"), "utf8");
const D0 = JSON.parse(top.match(/window\.D=(\{.*?\});window\.CMPD/)[1]);
for (const r of D0.M) {
  const m = MACHINES.find((x) => x.slug == r[0]);
  if (m.status == "end" && (r[6] || r[7] || r[8])) bad.push(`トップの機種カード ${m.slug}（生産終了）に機種リンク`);
  if (r[8] && !r[8].includes(`data-mc="${m.slug}"`)) bad.push(`トップの機種カード ${m.slug} の画像の data-mc が別の slug`);
}
if (bad.length) { console.log("機種リンクの点検：NG\n" + bad.join("\n")); process.exit(1); }
console.log(`機種リンクの点検：OK（生産終了 ${MACHINES.filter((m) => m.status == "end").length} 機種にリンクなし・機種ページの機種リンク ${links} 件）`);
