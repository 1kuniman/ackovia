// asins.json のASINについて、Creators API（GetItems）から商品画像のURLを取得し .cache/amazon.json に書く。
// 機種（マシン）は SearchItems で検索し、機種名・型番が商品名に含まれるものだけASINを採用して machines に書く（scripts/machine-match.mjs）。
// ・画像そのものは保存しない。URLだけを、ビルド1回分の一時ファイルに書く（.cache/ はgit管理外）。
// ・失敗しても終了コード0で終わる（画像なしでビルドを続けるため）。古い結果は必ず消す。
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { getItems, hasCredentials } from "./creators-api.mjs";
import { findMachineAsins } from "./machine-asins.mjs";

const OUT = new URL("../.cache/amazon.json", import.meta.url);
rmSync(OUT, { force: true });
try {
  const cfg = JSON.parse(readFileSync(new URL("../site.config.json", import.meta.url)));
  const asins = [...new Set(Object.values(JSON.parse(readFileSync(new URL("../asins.json", import.meta.url)))))];
  if (!hasCredentials()) { console.log("画像取得: 認証情報がないためスキップ"); process.exit(0); }
  if (!asins.length) { console.log("画像取得: asins.json が空のためスキップ"); process.exit(0); }
  const fetchedAt = Date.now();
  const res = await getItems(asins, cfg.amazonTag, ["images.primary.medium", "images.primary.large"]);
  const items = {};
  const take = (res) => { for (const [asin, it] of Object.entries(res)) {
    const im = it.images?.primary?.medium || it.images?.primary?.large;
    // AmazonのCDN上のhttps画像だけを受け付ける
    if (im?.url && /^https:\/\/[a-z0-9.-]+\.(media-amazon\.com|ssl-images-amazon\.com)\//.test(im.url) && im.width > 0 && im.height > 0) items[asin] = [im.url, im.width, im.height];
  } };
  take(res);
  console.log(`画像取得: ${Object.keys(items).length} / ${asins.length} 件`);
  // 機種：失敗してもカプセルの画像は残す（機種は画像・リンクなしになる）
  let machines = {};
  try {
    machines = (await findMachineAsins(cfg.amazonTag)).machines;
    const ma = [...new Set(Object.values(machines).map((x) => x[0]))];
    if (ma.length) take(await getItems(ma, cfg.amazonTag, ["images.primary.medium", "images.primary.large"]));
    // ログには slug と ASIN と種類だけを出す（商品名は出さない）
    console.log(`機種のASIN: 採用 ${Object.keys(machines).length} 件 ` + Object.entries(machines).map(([s, x]) => `${s}=${x[0]}${x[1] == "set" ? "(セット商品)" : ""}${items[x[0]] ? "" : "(画像なし)"}`).join(" "));
  } catch (e) {
    machines = {};
    console.log(`機種のASINの検索に失敗（機種は画像・リンクなし）: ${e.message}`);
  }
  mkdirSync(new URL("../.cache/", import.meta.url), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ fetchedAt, items, machines }));
} catch (e) {
  rmSync(OUT, { force: true });
  console.log(`画像取得に失敗（画像なしでビルドを続けます）: ${e.message}`);
}
