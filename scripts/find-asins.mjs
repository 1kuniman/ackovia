// ASIN未登録のカプセルについて、Amazonの検索結果から候補を出す。
// 出力（asin-candidates.md）を人が確認し、正しいものだけを asins.json に入れる。自動では登録しない。
// 使い方: node scripts/find-asins.mjs [系統をカンマ区切り。既定 dg-o,dg-n]
import { readFileSync, writeFileSync } from "node:fs";
import { SYSTEMS, CAPSULES } from "../data.mjs";
import { hasCredentials, searchItems } from "./creators-api.mjs";

const cfg = JSON.parse(readFileSync(new URL("../site.config.json", import.meta.url)));
const asins = JSON.parse(readFileSync(new URL("../asins.json", import.meta.url)));
const systems = (process.argv[2] || "dg-o,dg-n").split(",");
const BR = { S: "スターバックス ", B: "", N: "" };
const long = (c) => `${SYSTEMS[c.sys].brand}${c.sys == "dg-n" ? " ネオ" : c.sys == "ne-v" ? " ヴァーチュオ" : ""} ${BR[c.brand]}${c.name}`;

if (!hasCredentials()) { console.log("Creators API の認証情報がないため終了します。"); process.exit(0); }
const targets = CAPSULES.filter((c) => systems.includes(c.sys) && !asins[c.slug]);
let md = `# ASIN候補（${new Date().toISOString()}）\n\n正しい商品の行だけを選び、asins.json に "slug": "ASIN" の形で入れる。\nこのファイルはAmazonから取得した情報を含むため、保存・転載しない（24時間以内に破棄）。\n`;
let found = 0;
for (const c of targets) {
  md += `\n## ${long(c)}\nslug: \`${c.slug}\`　掲載中の個数: ${c.packs.map((p) => p[0] + "個").join("・") || "未取得"}\n\n`;
  try {
    const items = await searchItems(long(c), cfg.amazonTag, ["itemInfo.title", "itemInfo.byLineInfo"]);
    if (!items.length) { md += "候補なし\n"; continue; }
    found++;
    for (const it of items) {
      const brand = it.itemInfo?.byLineInfo?.brand?.displayValue || "";
      md += `- \`${it.asin}\` ${it.itemInfo?.title?.displayValue || ""}${brand ? `（${brand}）` : ""} https://www.amazon.co.jp/dp/${it.asin}\n`;
    }
  } catch (e) { md += `取得失敗: ${e.message}\n`; }
}
writeFileSync("asin-candidates.md", md);
console.log(`対象 ${targets.length} 件、候補あり ${found} 件。asin-candidates.md に出力しました。`);
