// asins.json のASINについて、Creators API（GetItems）から商品画像のURLを取得し .cache/amazon.json に書く。
// ・画像そのものは保存しない。URLだけを、ビルド1回分の一時ファイルに書く（.cache/ はgit管理外）。
// ・失敗しても終了コード0で終わる（画像なしでビルドを続けるため）。古い結果は必ず消す。
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { getItems, hasCredentials } from "./creators-api.mjs";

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
  for (const [asin, it] of Object.entries(res)) {
    const im = it.images?.primary?.medium || it.images?.primary?.large;
    // AmazonのCDN上のhttps画像だけを受け付ける
    if (im?.url && /^https:\/\/[a-z0-9.-]+\.(media-amazon\.com|ssl-images-amazon\.com)\//.test(im.url) && im.width > 0 && im.height > 0) items[asin] = [im.url, im.width, im.height];
  }
  mkdirSync(new URL("../.cache/", import.meta.url), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ fetchedAt, items }));
  console.log(`画像取得: ${Object.keys(items).length} / ${asins.length} 件`);
} catch (e) {
  rmSync(OUT, { force: true });
  console.log(`画像取得に失敗（画像なしでビルドを続けます）: ${e.message}`);
}
