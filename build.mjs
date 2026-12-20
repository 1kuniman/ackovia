// node build.mjs → dist/ に静的サイトを出力する。依存パッケージなし。
import { mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { SYSTEMS, MACHINES, CAPSULES, INCOMPAT, CHECKED } from "./data.mjs";

const cfg = JSON.parse(readFileSync(new URL("./site.config.json", import.meta.url)));
const OUT = new URL("./dist/", import.meta.url).pathname;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const jdate = (d) => { const [y, m, dd] = d.split("-"); return `${y}年${+m}月${+dd}日`; };
const KIND = { black: "ブラック", milk: "ミルク入り", other: "お茶・ココア" };
const BR = { S: "スターバックス ", B: "", N: "" };
const full = (c) => BR[c.brand] + c.name;
const long = (c) => `${SYSTEMS[c.sys].brand}${c.sys == "dg-n" ? " ネオ" : c.sys == "ne-v" ? " ヴァーチュオ" : ""} ${full(c)}`;
// ASINが確定している商品は商品ページへ直行、未確定は検索結果へ。ASINは asins.json（人が確認したものだけ）。
const ASINS = JSON.parse(readFileSync(new URL("./asins.json", import.meta.url)));
for (const [slug, a] of Object.entries(ASINS)) { if (!/^[A-Z0-9]{10}$/.test(a)) throw new Error("ASINの形式が不正: " + slug); if (!CAPSULES.some((c) => c.slug == slug)) throw new Error("asins.json に未知のslug: " + slug); }
const asinOf = (c) => ASINS[c.slug] || "";
const TAGQ = cfg.amazonTag ? "tag=" + cfg.amazonTag : "";
const amazon = (c) => asinOf(c) ? `https://www.amazon.co.jp/dp/${asinOf(c)}${TAGQ ? "?" + TAGQ : ""}` : `https://www.amazon.co.jp/s?k=${encodeURIComponent(long(c))}${TAGQ ? "&" + TAGQ : ""}`;
// 商品画像（Creators API）。scripts/fetch-images.mjs が書いた一時ファイルがある時だけ使う。
// 規約上、画像URLの保持は24時間まで。取得から20時間を過ぎたものは使わず、表示側でも20時間で外す。
const IMG_MAX_AGE = 20 * 3600 * 1000;
let IMG = null;
try { const j = JSON.parse(readFileSync(new URL("./.cache/amazon.json", import.meta.url))); if (j && j.fetchedAt && Date.now() - j.fetchedAt < IMG_MAX_AGE && Object.keys(j.items || {}).length) IMG = j; } catch (e) {}
const imgOf = (c) => (IMG && asinOf(c) && IMG.items[asinOf(c)]) || null;
const pic = (c, cls = "pi", pos = "") => { const im = imgOf(c); return im ? `<a class="${cls}"${pos ? ` data-pos="${pos}" data-cs="${c.slug}"` : ""} data-amz href="${amazon(c)}" rel="nofollow sponsored"><img src="${esc(im[0])}" width="${+im[1]}" height="${+im[2]}" style="aspect-ratio:${+im[1]}/${+im[2]}" alt="${esc(full(c))}（Amazonの商品画像）" loading="lazy" decoding="async" referrerpolicy="no-referrer"></a>` : ""; };
// 20時間を過ぎていたら画像を外す。headで判定し、描画後に要素ごと取り除く。
const AMZ_HEAD = () => IMG ? `<script>(function(){var d=document.documentElement;if(Date.now()-${IMG.fetchedAt}>${IMG_MAX_AGE}){d.className+=" amz-x";document.addEventListener("DOMContentLoaded",function(){var n=document.querySelectorAll("[data-amz]");for(var i=0;i<n.length;i++)n[i].parentNode.removeChild(n[i]);n=document.querySelectorAll(".hasimg");for(i=0;i<n.length;i++)n[i].classList.remove("hasimg")})}})()</script>` : "";
// 楽天市場フォールバック。Amazonで純正単品の直リンクがない商品だけに出す（rakuten.json、人が照合したものだけ）。
const RAKUTEN = JSON.parse(readFileSync(new URL("./rakuten.json", import.meta.url))).items;
for (const [slug, r] of Object.entries(RAKUTEN)) {
  if (!CAPSULES.some((c) => c.slug == slug)) throw new Error("rakuten.json に未知のslug: " + slug);
  if (ASINS[slug]) throw new Error("Amazonの直リンクがある商品に楽天リンクは出さない: " + slug);
  if (r.affUrl) {
    const u = new URL(r.affUrl);
    if (u.origin != "https://hb.afl.rakuten.co.jp" || !u.pathname.startsWith("/ichiba/") || u.searchParams.get("pc") != r.url) throw new Error("楽天リンクの形式・遷移先が不正: " + slug);
  }
}
const rakutenOf = (c) => { const r = RAKUTEN[c.slug]; return r && r.verdict == "ok" && r.affUrl ? r : null; };
const RK_ATTR = 'rel="nofollow sponsored noopener" target="_blank" data-rk';
// もしもアフィリエイト：豆を挽いて淹れる場合の専門EC（2026-12-21、ドルチェ グストの index 詳細頁だけで試行）。カプセルの代わりではなく追加の導線
const MS_ATTR = 'rel="nofollow sponsored noopener" target="_blank"';
const BEAN_SHOPS = [
  ["gokukaori", "極･馨", "//af.moshimo.com/af/c/click?a_id=6008107&p_id=2766&pc_id=10535&pl_id=28258"],
  ["soldier", "コーヒーソルジャ", "//af.moshimo.com/af/c/click?a_id=6008107&p_id=1956&pc_id=8565&pl_id=21269"],
];
const beanBlock = (c) => `<div class="bean" data-pos="bean_shop" data-cs="${c.slug}"><p class="bean-h">豆を挽いて淹れる場合</p><p>カプセルではなく、コーヒー豆を挽いて淹れる場合の専門店です。豆はカプセル専用のマシン（${esc(SYSTEMS[c.sys].name)}など）では使えません。</p><p class="bean-l">${BEAN_SHOPS.map((b) => `<a href="${esc(b[2])}" ${MS_ATTR} data-ms="${b[0]}">${esc(b[1])}</a>`).join("")}</p><p class="aff">上の「${BEAN_SHOPS.map((b) => b[1]).join("」「")}」はもしもアフィリエイトを経由したアフィリエイトリンクです。リンク先で購入されると、運営者が紹介料を受け取る場合があります。</p></div>`;
const AFF_NOTE = `<p class="aff">「Amazonで見る」「Amazonで探す」「楽天市場で見る」はアフィリエイトリンクです。リンク先で購入されると、運営者が紹介料を受け取る場合があります。掲載内容は紹介料の有無で変えていません。</p>`;
// Amazon直リンク先がセット（同一銘柄の複数本）のとき、入数をボタンに出す（asin-packs.json）
const APACK = JSON.parse(readFileSync(new URL("./asin-packs.json", import.meta.url))).items;
for (const slug of Object.keys(APACK)) if (!ASINS[slug]) throw new Error("asin-packs.json にASINのない商品: " + slug);
const amzLabel = (c) => asinOf(c) ? `Amazonで見る${APACK[c.slug] ? `（${APACK[c.slug]}）` : ""}` : "Amazonで探す";
// Amazonにも楽天にもない商品（rakuten.json verdict:none かつ amazonNone）。小さい注記だけ出す（カエドキと同じ文言）
const isNone = (c) => { const r = RAKUTEN[c.slug]; return !asinOf(c) && !!r && r.verdict == "none" && !!r.amazonNone; };
const noneList = (c) => isNone(c) ? `Amazon・楽天に純正出品なし（${jdate(RAKUTEN[c.slug].checked)}確認）` : "";
const noneNote = (c) => { const r = RAKUTEN[c.slug]; return !asinOf(c) && r && r.verdict == "none" && r.amazonNone ? `<p class="aff">※Amazonと楽天に純正品の出品は確認できませんでした（${jdate(r.checked)}確認）。</p>` : ""; };
const pack = (p) => p[1] == null ? `${p[0]}個（杯数未確認）` : p[0] == p[1] ? `${p[0]}個＝${p[1]}杯` : `${p[0]}個 → ${p[1]}杯`;
const bySys = (s) => CAPSULES.filter((c) => c.sys == s);
const mOf = (s) => MACHINES.filter((m) => m.sys == s);
const incompatOf = (s) => INCOMPAT.filter((i) => i.a == s || i.b == s).map((i) => ({ ...i, other: i.a == s ? i.b : i.a }));
const tags = (c) => [c.decaf && "カフェインレス", c.ice && "アイス向け", c.flav && "フレーバー", c.milkuse && "ミルクレシピ向け", c.season].filter(Boolean);
// 系統ハブ（トップ → 系統ハブ → 機種 → カプセル）
const HUB = { "dg-o": "dolce-gusto-original", "dg-n": "dolce-gusto-neo", "ne-o": "nespresso-original", "ne-v": "nespresso-vertuo" };
const hubUrl = (s) => `/s/${HUB[s]}/`;
// 飲み方別のグループ。データファイルの属性だけで機械的に分ける（上から順に、最初に当てはまったグループに入れる）
const WAYS = [["カフェインレス", (c) => c.decaf], ["アイス向け", (c) => c.ice], ["フレーバー", (c) => c.flav], ["ミルクレシピ向け", (c) => c.milkuse], ["ミルク入り", (c) => c.kind == "milk"], ["お茶・ココア", (c) => c.kind == "other"], ["ブラック", () => true]];
const wayOf = (c) => WAYS.find((w) => w[1](c))[0];
// 「同じ系統で買える近い銘柄」：Amazon・楽天とも純正品の出品がない頁（isNone）に、直リンクのある頁を最大3件。
// 必須の条件：同じ系統（sys）・カフェインレスかどうかが同じ（decaf）・フレーバーかどうかが同じ（flav）・直リンクがある（asinOf）。
// 採点：本来は「強さ」の差で並べる指示だが、ネスプレッソの強さはデータファイルに未取得（SYSTEMS の note のとおり）のため使えない。
//   代わりにデータにある属性で採点する：分類（cat）が同じ +3、アイス向けが同じ +1、ミルクレシピ向けが同じ +1。同点はデータファイルの掲載順。
//   条件に合う直リンク頁がなければ0件のまま（無理に埋めない）。強さのデータを取得したら、ここに強さの差を加える。
const altsOf = (c) => {
  if (!isNone(c)) return [];
  const all = bySys(c.sys);
  return all.filter((x) => x != c && asinOf(x) && !!x.decaf == !!c.decaf && !!x.flav == !!c.flav)
    .map((x) => ({ x, sc: (x.cat == c.cat ? 3 : 0) + (!!x.ice == !!c.ice ? 1 : 0) + (!!x.milkuse == !!c.milkuse ? 1 : 0), i: all.indexOf(x) }))
    .sort((a, b) => b.sc - a.sc || a.i - b.i).slice(0, 3).map((o) => o.x);
};

const CSS = `:root{--bg:#f2f3ef;--surface:#fff;--ink:#1b1f24;--muted:#5d6670;--line:#d7dad3;--accent:#1d3f9e;--accent-soft:#e4e9f8;--ok:#17734a;--no:#a6281f;--warn:#8a5a00;--body:"Hiragino Kaku Gothic ProN","Hiragino Sans","Yu Gothic",Meiryo,sans-serif;--num:ui-monospace,"SF Mono",Menlo,Consolas,monospace}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#14171b;--surface:#1c2026;--ink:#e9ebee;--muted:#9aa3ad;--line:#333a43;--accent:#9db4ff;--accent-soft:#232c47;--ok:#5fd09a;--no:#ff8f85;--warn:#e2b55a;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#14171b;--surface:#1c2026;--ink:#e9ebee;--muted:#9aa3ad;--line:#333a43;--accent:#9db4ff;--accent-soft:#232c47;--ok:#5fd09a;--no:#ff8f85;--warn:#e2b55a;color-scheme:dark}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:var(--bg);color:var(--ink);font:400 16px/1.7 var(--body)}
.wrap{max-width:720px;margin:0 auto;padding:16px 16px 48px;display:grid;gap:26px}h1,h2,h3{margin:0;text-wrap:balance;line-height:1.35}h1{font-size:1.45rem}h2{font-size:1.05rem}a{color:var(--accent)}
button{font:inherit;color:inherit;cursor:pointer}:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
.hd{display:flex;justify-content:space-between;align-items:baseline;gap:12px;border-bottom:1px solid var(--line);padding-bottom:10px}.hd a{font-weight:700;text-decoration:none;color:var(--ink)}.hd nav{display:flex;gap:14px;font-size:.84rem}.hd nav a{font-weight:400;color:var(--accent)}
.bc{font-size:.78rem;color:var(--muted)}.bc a{color:var(--muted)}.lead{margin:6px 0 0;color:var(--muted);font-size:.9rem}
.step h2{display:flex;gap:8px;align-items:baseline}.step h2 b{font-family:var(--num);color:var(--accent)}
.seg{display:flex;gap:8px;margin-top:10px}.seg button{flex:1;background:var(--surface);border:1.5px solid var(--line);border-radius:6px;padding:10px;font-weight:700;min-height:48px}.seg button[aria-pressed="true"]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.grp{margin-top:12px;display:grid;gap:8px}.grp-h{font-size:.8rem;color:var(--muted);display:flex;align-items:center;gap:8px}
.shape{width:18px;height:14px;border:2px solid var(--muted);flex:none}.shape.cap{border-radius:3px 3px 9px 9px}.shape.pod{height:7px;border-radius:9px}.shape.dome{border-radius:9px 9px 2px 2px}
.mach{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.mach button{background:var(--surface);border:1.5px solid var(--line);border-radius:6px;padding:10px 12px;text-align:left;font-weight:500;line-height:1.35;min-height:48px}
.mach button[aria-pressed="true"]{border-color:var(--accent);background:var(--accent-soft);box-shadow:inset 4px 0 0 var(--accent)}.mach small{display:block;color:var(--muted);font-weight:400;font-size:.72rem}
details.old{margin-top:2px}details.old summary{font-size:.84rem;color:var(--accent);cursor:pointer;padding:6px 0}details.old .mach{margin-top:6px}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.chips button{background:transparent;border:1.5px solid var(--line);border-radius:999px;padding:6px 14px;font-size:.9rem;min-height:40px}.chips button[aria-pressed="true"]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.res-h{display:flex;justify-content:space-between;align-items:baseline;gap:12px;border-bottom:2px solid var(--ink);padding-bottom:6px}.res-h span{font-family:var(--num);font-size:.86rem;color:var(--muted);white-space:nowrap}
.list{list-style:none;margin:0;padding:0}.row{display:grid;grid-template-columns:1fr auto;gap:4px 12px;padding:12px 0;border-bottom:1px solid var(--line)}
.row.hasimg{grid-template-columns:56px 1fr auto}.row.hasimg .pi{grid-row:1/span 2}.row.hasimg .f{grid-column:2/-1}.pi{display:flex;align-items:center;justify-content:center;width:56px;height:56px;background:#fff;border:1px solid var(--line);border-radius:6px;overflow:hidden}.pi img,.pl img{max-width:100%;max-height:100%;width:auto;height:auto;display:block}.pl{display:flex;align-items:center;justify-content:center;width:180px;height:180px;max-width:100%;background:#fff;border:1px solid var(--line);border-radius:8px;margin:0 0 14px;padding:8px;box-sizing:border-box}.amz-x [data-amz]{display:none}
.row .n{font-weight:700;line-height:1.4}.row .nn{display:block;font-weight:400;font-size:.75rem;color:var(--muted);margin-top:2px}.row .n a{color:var(--ink)}.tg{font-style:normal;font-weight:500;font-size:.72rem;color:var(--muted);border:1px solid var(--line);border-radius:3px;padding:0 5px;margin-left:6px;white-space:nowrap}
.row .cnt{font-family:var(--num);font-variant-numeric:tabular-nums;text-align:right;font-size:.84rem;line-height:1.5;white-space:nowrap}.row .f{grid-column:1/-1;font-size:.8rem;color:var(--muted);display:flex;flex-wrap:wrap;gap:2px 14px}.row .f a{white-space:nowrap}
.empty{padding:20px 0;color:var(--muted)}.no{border-left:4px solid var(--no);padding:8px 12px;background:var(--surface);font-size:.88rem}.no b{color:var(--no)}.no p{margin:4px 0}.no small{color:var(--muted)}
.ok{border-left:4px solid var(--ok);padding:8px 12px;background:var(--surface);font-size:.9rem}
.spec{width:100%;border-collapse:collapse;font-size:.92rem}.spec th,.spec td{text-align:left;padding:8px 6px;border-bottom:1px solid var(--line);vertical-align:top}.spec th{width:34%;color:var(--muted);font-weight:500}
.btns{display:flex;flex-wrap:wrap;gap:8px}.aff{font-size:12px;color:var(--muted);margin:8px 0 0}.bean{margin-top:14px;padding:10px 12px;border:1px solid var(--line,#ddd);border-radius:6px;font-size:.9rem}.bean-h{font-weight:700;margin:0 0 4px}.bean p{margin:4px 0 0;overflow-wrap:anywhere}.bean-l{display:flex;flex-wrap:wrap;gap:6px 16px}.bean-l a{display:inline-flex;align-items:center;min-height:44px;max-width:100%}.btn{display:inline-block;padding:10px 16px;border-radius:6px;font-weight:700;text-decoration:none;border:1.5px solid var(--accent)}.btn.p{background:var(--accent);color:var(--bg)}
.links{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:.9rem;list-style:none;margin:8px 0 0;padding:0}
.row .n{min-width:0;overflow-wrap:anywhere}.row .f a{display:inline-flex;align-items:center;min-height:44px;white-space:nowrap}.btn{min-height:44px;max-width:100%;display:inline-flex;align-items:center}.pi img,.pl img{object-fit:contain}.tbl{overflow-x:auto;max-width:100%}
.alt{background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:10px 12px}.alt h2{font-size:.95rem}.alt .links a{display:inline-flex;align-items:center;min-height:44px}
.ft{font-size:.78rem;color:var(--muted);border-top:1px solid var(--line);padding-top:14px}.ft ul{margin:6px 0;padding-left:18px}.ft p{margin:6px 0}`;

const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;
const crumb = (items) => ld({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x[0], item: cfg.origin + x[1] })) });
const sitemap = [];
function page(path, title, desc, body, extra = "", noindex = false, pt = "other") {
  if (!noindex) sitemap.push(path); else extra += `<meta name="robots" content="noindex,follow">`;
  const html = `<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${cfg.origin}${path}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${cfg.origin}${path}">
<style>${CSS}</style>${AMZ_HEAD()}${extra}${cfg.gaId ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${cfg.gaId}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","${cfg.gaId}");function ctx(a){var p=a.closest("[data-pos]"),r=a.closest("[data-cs]");return {page_type:document.body.getAttribute("data-pt")||"",position:p?p.getAttribute("data-pos"):"",capsule_slug:r?r.getAttribute("data-cs"):""}}function ext(o,a){var c=ctx(a);for(var k in c)o[k]=c[k];return o}document.addEventListener("click",function(e){var r=e.target.closest&&e.target.closest("a[data-rk]");if(r){gtag("event","affiliate_click",ext({network:"rakuten",link_kind:"product",item:r.getAttribute("data-slug")||"",link_type:"text",transport_type:"beacon"},r));return}});document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest('a[href*="amazon.co.jp"]');if(!a)return;var i=a.href.indexOf("/dp/"),n=i>0?a.href.substr(i+4,10):"";gtag("event","affiliate_click",ext({network:"amazon",link_kind:n?"product":"search",asin:n,link_type:a.hasAttribute("data-amz")?"image":"text",transport_type:"beacon"},a))});document.addEventListener("click",function(e){var m=e.target.closest&&e.target.closest("a[data-ms]");if(!m)return;gtag("event","affiliate_click",ext({network:"moshimo",link_kind:"shop",item:m.getAttribute("data-ms"),link_type:"text",transport_type:"beacon"},m))});document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[data-alt]");if(!a)return;gtag("event","alt_capsule_click",ext({to_slug:a.getAttribute("data-alt"),transport_type:"beacon"},a))})</script>` : ""}
</head><body data-pt="${pt}"><div class="wrap">
<header class="hd"><a href="/">${esc(cfg.siteName)}</a><nav><a href="/compat/">互換早見</a><a href="/about/">このサイトについて</a></nav></header>
${body}
<footer class="ft"><p>データ確認日：${jdate(CHECKED)}。購入前にパッケージの対応表示を確認してください。味の評価やおすすめ順位は掲載していません。</p>
<p>${cfg.amazonTag ? "Amazonのアソシエイトとして、当サイトは適格販売により収入を得ています。" : ""}各社の名称は各社の商標です。当サイトはメーカーとは関係のない個人運営のサイトです。</p></footer>
</div></body></html>`;
  const f = join(OUT, path, "index.html"); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html);
}
const row = (c) => `<li class="row${imgOf(c) ? " hasimg" : ""}" data-cs="${c.slug}" data-pos="list_row">${pic(c)}<div class="n"><a href="/c/${c.slug}/">${esc(full(c))}</a>${tags(c).map((t) => `<i class="tg">${esc(t)}</i>`).join("")}${isNone(c) ? `<small class="nn">${noneList(c)}</small>` : ""}</div><div class="cnt">${c.packs.length ? c.packs.map(pack).join("<br>") : esc(c.cat || "")}</div><div class="f">${[c.g && `1個 ${esc(c.g)}g`, c.origin && `原産国 ${esc(c.origin)}`, c.al && `アレルギー表示 ${esc(c.al)}`].filter(Boolean).map((x) => `<span>${x}</span>`).join("")}<a href="${amazon(c)}" rel="nofollow sponsored"${asinOf(c) ? "" : ' target="_blank"'}>${amzLabel(c)}</a>${rakutenOf(c) ? `<a href="${esc(rakutenOf(c).affUrl)}" ${RK_ATTR} data-slug="${c.slug}">楽天市場で見る</a>` : ""}</div></li>`;
const noBlock = (s) => { const x = incompatOf(s); return x.length ? `<section class="no"><b>この系統では使えないもの</b>${x.map((i) => `<p>${esc(SYSTEMS[i.other].name)}用（${bySys(i.other).length}種）：${esc(i.text)}<br><small>${i.url ? `<a href="${i.url}">根拠</a>：` : ""}${esc(i.basis)}</small></p>`).join("")}</section>` : ""; };

rmSync(OUT, { recursive: true, force: true });

// ── トップ（早見ツール）
const DATA = { S: SYSTEMS, M: MACHINES.map((m) => [m.slug, m.sys, m.name, m.note, m.status, m.model]), C: CAPSULES.map((c) => [c.slug, c.sys, c.brand, c.kind, c.name, c.packs, c.g || "", c.origin || "", c.al || "", [c.decaf, c.ice, c.flav, c.milkuse].map((x) => x ? 1 : 0).join(""), c.season || "", c.cat || "", asinOf(c), imgOf(c) || 0, rakutenOf(c) ? rakutenOf(c).affUrl : "", APACK[c.slug] || "", noneList(c)]), I: INCOMPAT, tag: cfg.amazonTag };
const TOOL = `<script>
const D=${JSON.stringify(DATA)};const BR={S:"スターバックス ",B:"",N:""};
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const F=[["black","ブラック",c=>c[3]=="black"&&c[9][2]=="0"],["milk","ミルク入り",c=>c[3]=="milk"],["other","お茶・ココア",c=>c[3]=="other"],["decaf","カフェインレス",c=>c[9][0]=="1"],["ice","アイス向け",c=>c[9][1]=="1"],["flav","フレーバー",c=>c[9][2]=="1"],["sb","スターバックス",c=>c[2]=="S"],["big","30個以上の箱あり",c=>c[5].some(p=>p[0]>=30)]];
let mi=0,br="dg";const on=new Set();
function save(){try{localStorage.setItem("m",D.M[mi][0])}catch(e){}}
function pick(slug){const i=D.M.findIndex(m=>m[0]==slug);if(i>=0){mi=i;br=D.M[i][1].slice(0,2);return true}}
function btn(m,i){return '<button type="button" data-i="'+i+'" aria-pressed="'+(i==mi)+'">'+esc(m[2])+(m[5]||m[3]?'<small>'+esc([m[5],m[3]].filter(Boolean).join("・"))+'</small>':'')+'</button>'}
function machines(){$("seg").innerHTML=[["dg","ドルチェ グスト"],["ne","ネスプレッソ"]].map(b=>'<button type="button" data-b="'+b[0]+'" aria-pressed="'+(br==b[0])+'">'+b[1]+'</button>').join("");
 $("ms").innerHTML=Object.keys(D.S).filter(s=>s.slice(0,2)==br).map(s=>{const now=[],old=[];D.M.forEach((m,i)=>{if(m[1]==s)(m[4]=="now"?now:old).push(btn(m,i))});
  return '<div class="grp"><div class="grp-h"><span class="shape '+D.S[s].shape+'"></span>'+esc(D.S[s].name)+'（'+esc(D.S[s].hint)+'）</div><div class="mach">'+now.join("")+'</div>'+(old.length?'<details class="old"'+(D.M[mi][1]==s&&D.M[mi][4]=="end"?" open":"")+'><summary>販売終了モデル '+old.length+'機種</summary><div class="mach">'+old.join("")+'</div></details>':'')+'</div>'}).join("")}
function chips(){const s=D.M[mi][1],all=D.C.filter(c=>c[1]==s);$("chips").innerHTML=F.filter(f=>all.some(f[2])).map(f=>'<button type="button" data-f="'+f[0]+'" aria-pressed="'+on.has(f[0])+'">'+f[1]+'</button>').join("");[...on].forEach(k=>{if(!all.some(F.find(f=>f[0]==k)[2]))on.delete(k)})}
function render(){const m=D.M[mi],s=m[1],S=D.S[s],all=D.C.filter(c=>c[1]==s),rows=all.filter(c=>F.every(f=>!on.has(f[0])||f[2](c)));
 $("rt").innerHTML='<a href="/m/'+m[0]+'/">'+esc(m[2])+'</a> で使える'+S.unit;$("rc").textContent=rows.length+" / "+all.length+" 種";
 $("list").innerHTML=rows.length?rows.map(c=>{const tg=[c[9][0]=="1"&&"カフェインレス",c[9][1]=="1"&&"アイス向け",c[9][2]=="1"&&"フレーバー",c[9][3]=="1"&&"ミルクレシピ向け",c[10]].filter(Boolean);
  const cnt=c[5].length?c[5].map(p=>p[1]==null?p[0]+"個（杯数未確認）":p[0]==p[1]?p[0]+"個＝"+p[1]+"杯":p[0]+"個 → "+p[1]+"杯").join("<br>"):esc(c[11]);
  const q=encodeURIComponent(S.brand+(s=="dg-n"?" ネオ":s=="ne-v"?" ヴァーチュオ":"")+" "+BR[c[2]]+c[4]);
  const f=[c[6]&&"1個 "+esc(c[6])+"g",c[7]&&"原産国 "+esc(c[7]),c[8]&&"アレルギー表示 "+esc(c[8])].filter(Boolean).map(x=>"<span>"+x+"</span>");
  f.push(c[12]?'<a href="https://www.amazon.co.jp/dp/'+c[12]+(D.tag?"?tag="+D.tag:"")+'" rel="nofollow sponsored">Amazonで見る'+(c[15]?"（"+c[15]+"）":"")+'</a>':'<a href="https://www.amazon.co.jp/s?k='+q+(D.tag?"&tag="+D.tag:"")+'" rel="nofollow sponsored" target="_blank">Amazonで探す</a>');
  if(c[14])f.push('<a href="'+esc(c[14])+'" rel="nofollow sponsored noopener" target="_blank" data-rk data-slug="'+c[0]+'">楽天市場で見る</a>');
  const im=c[13]&&!document.documentElement.classList.contains("amz-x")?c[13]:0;
  return '<li class="row'+(im?' hasimg':'')+'" data-cs="'+c[0]+'" data-pos="list_row">'+(im?'<a class="pi" data-amz href="https://www.amazon.co.jp/dp/'+c[12]+(D.tag?"?tag="+D.tag:"")+'" rel="nofollow sponsored"><img src="'+esc(im[0])+'" width="'+im[1]+'" height="'+im[2]+'" style="aspect-ratio:'+im[1]+'/'+im[2]+'" alt="'+esc(BR[c[2]]+c[4])+'（Amazonの商品画像）" loading="lazy" decoding="async" referrerpolicy="no-referrer"></a>':'')+'<div class="n"><a href="/c/'+c[0]+'/">'+esc(BR[c[2]]+c[4])+'</a>'+tg.map(t=>'<i class="tg">'+esc(t)+'</i>').join("")+(c[16]?'<small class="nn">'+esc(c[16])+'</small>':'')+'</div><div class="cnt">'+cnt+'</div><div class="f">'+f.join("")+'</div></li>'}).join(""):'<li class="empty">この条件に合うものはありません。絞り込みを1つ外してみてください。</li>';
 const x=D.I.filter(i=>i.a==s||i.b==s);$("no").innerHTML=x.length?'<b>この機種では使えないもの</b>'+x.map(i=>{const o=i.a==s?i.b:i.a;return '<p>'+esc(D.S[o].name)+'用（'+D.C.filter(c=>c[1]==o).length+'種）：'+esc(i.text)+'<br><small>'+esc(i.basis)+'</small></p>'}).join(""):"";$("no").hidden=!x.length;
 $("sn").textContent=m[4]=="end"?"販売終了モデルです。現行のオリジナル用カプセルが使える旨のメーカー文面は未確認です。取扱説明書とパッケージで確認してください。":S.note;$("sn").hidden=!$("sn").textContent}
function go(){machines();chips();render()}
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
 if(b.dataset.b){br=b.dataset.b;mi=D.M.findIndex(m=>m[1].slice(0,2)==br);on.clear()}
 else if(b.dataset.i!=null){const p=D.M[mi][1];mi=+b.dataset.i;if(D.M[mi][1]!=p)on.clear();try{history.replaceState(null,"","#"+D.M[mi][0])}catch(e){}save()}
 else if(b.dataset.f){on.has(b.dataset.f)?on.delete(b.dataset.f):on.add(b.dataset.f)}else return;go()});
let saved="";try{saved=localStorage.getItem("m")||""}catch(e){}
pick(location.hash.slice(1))||pick(saved);addEventListener("hashchange",()=>{if(pick(location.hash.slice(1)))go()});go();
</script>`;
const first = MACHINES[0], firstAll = bySys(first.sys);
page("/", `${cfg.siteName}｜機種を選ぶと使えるカプセルだけが分かる`, `ドルチェ グスト・ネスプレッソの機種を選ぶと、その機種で使えるカプセル・ポッドだけを一覧表示。個数と杯数、カフェインレス、アイス向けで絞り込めます。全${CAPSULES.length}種・${MACHINES.length}機種、出典つき。`,
`<section><h1>機種を選ぶと、使えるカプセルだけ残ります</h1><p class="lead">${CAPSULES.length}種・${MACHINES.length}機種を掲載。個数と杯数の違いも並べて表示します。</p></section>
<section class="step"><h2><b>1</b>お使いのマシン</h2><div class="seg" id="seg"></div><div id="ms"></div></section>
<section class="step"><h2><b>2</b>絞り込み（複数選べます）</h2><div class="chips" id="chips"></div></section>
<section aria-live="polite"><div class="res-h"><h2 id="rt">${esc(first.name)} で使えるカプセル</h2><span id="rc">${firstAll.length} 種</span></div><ul class="list" id="list">${firstAll.map(row).join("")}</ul>${AFF_NOTE}<p class="lead" id="sn"></p></section>
<section class="no" id="no"></section>
<section><h2>系統から探す</h2><ul class="links">${Object.keys(SYSTEMS).map((s) => `<li><a href="${hubUrl(s)}">${esc(SYSTEMS[s].name)}（${bySys(s).length}種・${mOf(s).length}機種）</a></li>`).join("")}</ul></section>
<section><h2>機種の一覧から探す</h2>${Object.keys(SYSTEMS).map((s) => `<h3 style="font-size:.9rem;margin-top:12px"><a href="${hubUrl(s)}">${esc(SYSTEMS[s].name)}</a></h3><ul class="links">${mOf(s).map((m) => `<li><a href="/m/${m.slug}/">${esc(m.name)}</a></li>`).join("")}</ul>`).join("")}</section>${TOOL}`,
ld({ "@context": "https://schema.org", "@type": "WebSite", name: cfg.siteName, url: cfg.origin + "/" }), false, "top");

// ── 機種ページ
for (const m of MACHINES) {
  const S = SYSTEMS[m.sys], all = bySys(m.sys), ended = m.status == "end";
  const groups = m.sys.startsWith("dg") ? Object.keys(KIND).map((k) => [KIND[k], all.filter((c) => c.kind == k)]) : [...new Set(all.map((c) => c.cat))].map((k) => [k, all.filter((c) => c.cat == k)]);
  page(`/m/${m.slug}/`, `${m.name}で使える${S.unit}一覧（全${all.length}種）｜${S.brand}`, `${S.brand} ${m.name}${m.model ? `（${m.model}）` : ""}で使える${S.unit}を全${all.length}種掲載。個数と杯数、カフェインレス、アイス向け、使えない${S.unit}も分かります。確認日${jdate(CHECKED)}。`,
`<nav class="bc"><a href="/">トップ</a> › <a href="${hubUrl(m.sys)}">${esc(S.name)}</a> › ${esc(m.name)}</nav>
<section><h1>${esc(m.name)}で使える${S.unit}（全${all.length}種）</h1><p class="lead">${esc(S.brand)}・${esc(S.name)}${m.model ? `・型番 ${esc(m.model)}` : ""}${m.type ? `・${esc(m.type)}` : ""}${m.note ? `・${esc(m.note)}` : ""}${ended ? "・販売終了モデル" : ""}</p></section>
${ended ? `<section class="no"><b>販売終了モデルです。</b><p>メーカーの販売終了モデル一覧に掲載されている機種で、${esc(S.name)}用の${S.unit}を使う系統です。現行の${S.unit}すべてが使える旨のメーカー文面は未確認です。取扱説明書とパッケージの対応表示を確認してください。</p></section>` : `<section class="ok">${esc(m.name)}は${esc(S.name)}の機種です。下の${all.length}種が${esc(S.name)}用として販売されています。</section>`}
<p class="lead">${esc(S.name)}用の${S.unit}を、${m.sys.startsWith("dg") ? "種類" : "分類"}ごとに分けて並べています。<a href="${hubUrl(m.sys)}">${esc(S.name)}の系統ページ</a>には飲み方別の一覧があります。</p>
${groups.filter((g) => g[1].length).map((g) => `<section><div class="res-h"><h2>${esc(g[0])}</h2><span>${g[1].length} 種</span></div><ul class="list">${g[1].map(row).join("")}</ul></section>`).join("")}${AFF_NOTE}
${noBlock(m.sys)}
<section><h2>同じ系統の機種</h2><ul class="links">${mOf(m.sys).filter((x) => x != m).map((x) => `<li><a href="/m/${x.slug}/">${esc(x.name)}</a></li>`).join("")}</ul></section>
<section class="ft" style="border:0;padding:0"><p>出典：<a href="${S.srcUrl}">${esc(S.src)}</a>、<a href="${m.src}">${esc(m.name)}の掲載ページ</a>。${esc(S.note)}</p></section>`,
crumb([["トップ", "/"], [S.name, hubUrl(m.sys)], [m.name, `/m/${m.slug}/`]]) + ld({ "@context": "https://schema.org", "@type": "ItemList", name: `${m.name}で使える${S.unit}`, numberOfItems: all.length, itemListElement: all.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: full(c), url: `${cfg.origin}/c/${c.slug}/` })) }), false, "machine");
}

// ── カプセルページ
for (const c of CAPSULES) {
  const S = SYSTEMS[c.sys], ms = mOf(c.sys), now = ms.filter((m) => m.status == "now"), old = ms.filter((m) => m.status == "end");
  const milk2 = c.packs.some((p) => p[1] != null && p[0] == p[1] * 2);
  const rowsT = [["系統", `${S.name}（${S.unit}）`], c.cat && ["分類", c.cat], c.kind && c.sys.startsWith("dg") && ["種類", KIND[c.kind]], c.packs.length && ["個数と杯数", c.packs.map(pack).join("、")], c.g && ["1個の重さ", c.g + "g"], c.beans && ["生豆生産国", c.beans], c.origin && ["原産国", c.origin], c.al && ["アレルギー表示", c.al], c.ext && ["抽出の表記", c.ext], tags(c).length && ["特徴", tags(c).join("、")]].filter(Boolean);
  const rel = bySys(c.sys).filter((x) => x != c && (x.kind == c.kind && x.cat == c.cat)).slice(0, 8);
  const noindex = !c.packs.length && !c.g; // ネスプレッソ（個数・重さが未取得）は noindex のまま
  const alts = altsOf(c);
  const r = rakutenOf(c);
  const btns = `<section class="btns" data-pos="detail" data-cs="${c.slug}"><a class="btn p" href="${amazon(c)}" rel="nofollow sponsored">${amzLabel(c)}</a>${r ? `<a class="btn" href="${esc(r.affUrl)}" ${RK_ATTR} data-slug="${c.slug}">楽天市場で見る：${esc(r.shop)}</a>` : `<a class="btn" href="${c.src}">公式の商品ページ</a>`}</section>${noneNote(c)}${AFF_NOTE}`;
  const altBlock = isNone(c) ? `<section class="alt" data-pos="alt" data-cs="${c.slug}">${alts.length ? `<h2>同じ系統で買える近い銘柄</h2><p class="lead">${esc(S.name)}用で、カフェインレス・フレーバーの区分が同じで、Amazonに純正品の直リンクがある銘柄です。味が同じという意味ではありません。</p><ul class="links">${alts.map((x) => `<li><a href="/c/${x.slug}/" data-alt="${x.slug}">${esc(full(x))}</a></li>`).join("")}</ul>` : ""}<p class="lead"><a href="${hubUrl(c.sys)}#machines">${esc(S.name)}の機種一覧へ戻る</a></p></section>` : "";
  const machinesHtml = `<ul class="links">${now.map((m) => `<li><a href="/m/${m.slug}/">${esc(m.name)}</a></li>`).join("")}</ul>${old.length ? `<p class="lead">販売終了モデル（${old.map((m) => `<a href="/m/${m.slug}/">${esc(m.name)}</a>`).join("、")}）も同じ系統ですが、使える旨のメーカー文面は未確認です。</p>` : ""}`;
  const specHtml = `<div class="tbl"><table class="spec">${rowsT.map((r) => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join("")}</table></div><p class="lead">カフェイン量・カロリーは公式ページで文字として確認できなかったため掲載していません。</p>`;
  const crumbs = [["トップ", "/"], [S.name, hubUrl(c.sys)], [now[0].name, `/m/${now[0].slug}/`], [full(c), `/c/${c.slug}/`]];
  const bc = `<nav class="bc"><a href="/">トップ</a> › <a href="${hubUrl(c.sys)}">${esc(S.name)}</a> › <a href="/m/${now[0].slug}/">${esc(now[0].name)}</a> › ${esc(full(c))}</nav>`;
  const relHtml = rel.length ? `<section><h2>同じ系統・同じ分類</h2><ul class="links">${rel.map((x) => `<li><a href="/c/${x.slug}/">${esc(full(x))}</a></li>`).join("")}</ul></section>` : "";
  const srcHtml = `<section class="ft" style="border:0;padding:0"><p>出典：<a href="${c.src}">${esc(S.src)}の商品ページ</a>。${esc(S.note)}</p></section>`;
  if (noindex) {
    // noindex 頁：title・見出し構成は従来どおり（代替リンク・戻りリンク・パンくずだけ追加）
    page(`/c/${c.slug}/`, `${long(c)}｜${c.packs.length ? "使える機種・個数と杯数" : "使える機種と分類"}`, `${long(c)}が使える機種${now.length}機種と、使えない機種を掲載。${c.packs.length ? "個数と杯数は" + c.packs.map(pack).join("、") + "。" : ""}${c.origin ? "原産国" + c.origin + "。" : ""}確認日${jdate(CHECKED)}。`,
`${bc}
<section><h1>${esc(long(c))}</h1><p class="lead">${esc(S.name)}用の${S.unit}${c.season ? `・${esc(c.season)}` : ""}</p></section>
${pic(c, "pl", "detail_image")}
${milk2 ? `<section class="ok">コーヒーとミルクの2個で1杯になる種類です。箱の「個数」の半分が杯数です。</section>` : ""}
<section><h2>使える機種</h2>${machinesHtml}</section>
${noBlock(c.sys)}
<section><h2>公式に記載のある項目</h2>${specHtml}</section>
${btns}
${altBlock}
${relHtml}
${srcHtml}`,
crumb(crumbs), true, "capsule");
    continue;
  }
  // index 頁（ドルチェ グスト）：「対応機種」「抽出量・強さ」「買い方（純正品の出品状況）」の3見出し＋FAQ。事実はすべて data.mjs・asins.json・rakuten.json から
  const name = long(c);
  const buyText = asinOf(c) ? `Amazonに純正品の商品ページへの直リンクがあります（商品はサイト運営者が確認したもの）。出典の${esc(S.src)}の商品ページも下に載せています。`
    : r ? `Amazonでは純正品の単品の商品ページを確認できていないため、${esc(r.shop)}（楽天市場）へのリンクを載せています（${jdate(r.checked)}照合）。Amazonは検索結果へのリンクです。`
    : `Amazonでは純正品の商品ページを確認できていないため、検索結果へのリンクです。検索結果には互換品や別の商品が出る場合があります。`;
  const faq = [
    [`${name}が使える機種は？`, `${S.name}の機種で使えます。現行機種は${now.map((m) => m.name).join("、")}の${now.length}機種です。${old.length ? `販売終了モデル${old.length}機種も同じ系統ですが、使える旨のメーカー文面は未確認です。` : ""}`],
    [`${name}は純正品ですか、互換品ですか？`, `${S.src}で販売されている純正品です（出典の商品ページ）。このサイトは互換カプセルを掲載していません。`],
    c.ext && /ml/.test(c.ext) ? [`${name}の抽出量は？`, `公式の表記は「${c.ext}」です。`] : null,
    c.packs.length ? [`${name}は1箱に何個入っていますか？`, `${c.packs.map(pack).join("、")}の箱があります。${milk2 ? "コーヒーとミルクの2個で1杯になる種類です。" : ""}`] : null,
  ].filter(Boolean);
  const amount = [c.packs.length && `個数と杯数：${c.packs.map(pack).join("、")}`, c.ext && `抽出の表記：${c.ext}`, c.g && `1個の重さ：${c.g}g`].filter(Boolean);
  page(`/c/${c.slug}/`, `${name}｜対応機種と買い方`, `${name}の対応機種（現行${now.length}機種）、抽出量・個数と杯数、純正品の買い方を掲載。${c.packs.length ? "個数と杯数は" + c.packs.map(pack).join("、") + "。" : ""}確認日${jdate(CHECKED)}。`,
`${bc}
<section><h1>${esc(name)}</h1><p class="lead">${esc(S.name)}用の${S.unit}${c.season ? `・${esc(c.season)}` : ""}</p></section>
${pic(c, "pl", "detail_image")}
${milk2 ? `<section class="ok">コーヒーとミルクの2個で1杯になる種類です。箱の「個数」の半分が杯数です。</section>` : ""}
<section><h2>対応機種</h2>${machinesHtml}</section>
${noBlock(c.sys)}
<section><h2>抽出量・強さ</h2><ul>${amount.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><p class="lead">強さ（濃さ）の表記は公式ページから取得していないため掲載していません。</p></section>
<section><h2>買い方（純正品の出品状況）</h2><p>${buyText}</p>${btns}${c.sys.startsWith("dg") ? beanBlock(c) : ""}</section>
<section><h2>公式に記載のある項目</h2>${specHtml}</section>
<section><h2>よくある質問</h2>${faq.map((q) => `<h3 style="font-size:.95rem;margin-top:12px">${esc(q[0])}</h3><p>${esc(q[1])}</p>`).join("")}</section>
${relHtml}
${srcHtml}`,
crumb(crumbs) + ld({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((q) => ({ "@type": "Question", name: q[0], acceptedAnswer: { "@type": "Answer", text: q[1] } })) }), false, "capsule");
}

// ── 系統ハブ
for (const s of Object.keys(SYSTEMS)) {
  const S = SYSTEMS[s], all = bySys(s), ms = mOf(s), now = ms.filter((m) => m.status == "now"), old = ms.filter((m) => m.status == "end");
  const ways = WAYS.map((w) => [w[0], all.filter((c) => wayOf(c) == w[0])]).filter((g) => g[1].length);
  page(hubUrl(s), `${S.name}の機種とカプセル一覧（${ms.length}機種・${all.length}種）`, `${S.name}の機種${ms.length}機種と、使える${S.unit}${all.length}種を飲み方別に掲載。使えない${S.unit}の根拠も明記。確認日${jdate(CHECKED)}。`,
`<nav class="bc"><a href="/">トップ</a> › ${esc(S.name)}</nav>
<section><h1>${esc(S.name)}の機種と${S.unit}</h1><p class="lead"><span class="shape ${S.shape}" style="display:inline-block;vertical-align:-1px;margin-right:6px"></span>${esc(S.brand)}の系統です。${esc(S.hint)}。${S.note ? esc(S.note) : ""}</p></section>
<section id="machines"><h2>機種（${ms.length}機種）</h2><ul class="links">${now.map((m) => `<li><a href="/m/${m.slug}/">${esc(m.name)}</a></li>`).join("")}</ul>${old.length ? `<h3 style="font-size:.9rem;margin-top:12px">販売終了モデル（${old.length}機種）</h3><ul class="links">${old.map((m) => `<li><a href="/m/${m.slug}/">${esc(m.name)}</a></li>`).join("")}</ul>` : ""}</section>
${noBlock(s)}
${ways.map((g) => `<section><div class="res-h"><h2>${esc(g[0])}</h2><span>${g[1].length} 種</span></div><ul class="list">${g[1].map(row).join("")}</ul></section>`).join("")}${AFF_NOTE}
<p class="lead">飲み方の分け方：データファイルの属性（カフェインレス・アイス向け・フレーバー・ミルクレシピ向け・種類）で、上から順に最初に当てはまるものに入れています。</p>
<section class="ft" style="border:0;padding:0"><p>出典：<a href="${S.srcUrl}">${esc(S.src)}</a>。</p></section>`,
crumb([["トップ", "/"], [S.name, hubUrl(s)]]), false, "list");
}

// ── 互換早見
const keys = Object.keys(SYSTEMS);
page("/compat/", `カプセル・ポッドの互換早見｜ドルチェ グスト ネオ・オリジナル、ネスプレッソ`, `ドルチェ グスト オリジナルとネオ、ネスプレッソ オリジナルとヴァーチュオで、どの機種にどのカプセル・ポッドが使えるかを系統ごとに整理。根拠と確認状況を明記。`,
`<nav class="bc"><a href="/">トップ</a> › 互換早見</nav><section><h1>カプセル・ポッドの互換早見</h1><p class="lead">名前が似ていても、系統が違うと使えません。箱を買う前に、機種の系統を確認してください。</p></section>
${keys.map((s) => `<section><div class="res-h"><h2>${esc(SYSTEMS[s].name)}</h2><span>${bySys(s).length} 種・${mOf(s).length} 機種</span></div><p class="lead"><span class="shape ${SYSTEMS[s].shape}" style="display:inline-block;vertical-align:-1px;margin-right:6px"></span>${esc(SYSTEMS[s].hint)}</p><ul class="links">${mOf(s).map((m) => `<li><a href="/m/${m.slug}/">${esc(m.name)}</a></li>`).join("")}</ul></section>`).join("")}
<section><h2>使えない組み合わせと根拠</h2>${INCOMPAT.map((i) => `<div class="no" style="margin-top:8px"><b>${esc(SYSTEMS[i.a].name)} ⇔ ${esc(SYSTEMS[i.b].name)}</b><p>${esc(i.text)}<br><small>${i.url ? `<a href="${i.url}">根拠</a>：` : ""}${esc(i.basis)}</small></p></div>`).join("")}</section>`,
crumb([["トップ", "/"], ["互換早見", "/compat/"]]));

// ── このサイトについて
page("/about/", `このサイトについて｜${cfg.siteName}`, `${cfg.siteName}の掲載方針、出典、広告について。`,
`<nav class="bc"><a href="/">トップ</a> › このサイトについて</nav><section><h1>このサイトについて</h1></section>
<section><h2>掲載方針</h2><ul><li>メーカーや公式販売店のページに書かれている事実だけを載せます。確認できなかった項目は「未確認」と書くか、載せません。</li><li>味の評価、おすすめ順位、飲んだ感想は載せません。</li><li>価格は変わるため載せません。</li><li>互換カプセル（メーカー以外が作るカプセル）は、メーカーの推奨外で故障時に保証の対象外になる場合があります。</li></ul></section>
<section><h2>出典</h2><ul>${keys.map((s) => `<li>${esc(SYSTEMS[s].name)}：<a href="${SYSTEMS[s].srcUrl}">${esc(SYSTEMS[s].src)}</a></li>`).join("")}<li>ドルチェ グストの販売終了モデル：<a href="${DGS_URL()}">ネスレ日本「ドルチェ グスト」の販売終了モデル一覧</a></li></ul><p>データ確認日：${jdate(CHECKED)}</p></section>
<section><h2>広告について</h2><p>このサイトはAmazonアソシエイト・プログラムと楽天アフィリエイトに参加しています。「Amazonで探す」「Amazonで見る」「楽天市場で見る」のリンクから購入されると、運営者が紹介料を受け取る場合があります。ドルチェ グストのカプセルの頁にある「豆を挽いて淹れる場合」の専門店へのリンク（${BEAN_SHOPS.map((b) => esc(b[1])).join("・")}）は、もしもアフィリエイトを経由したアフィリエイトリンクです。掲載内容や並び順は紹介料の有無で変えていません。</p></section>
${cfg.contactUrl ? `<section><h2>お問い合わせ</h2><p><a href="${cfg.contactUrl}">お問い合わせフォーム</a></p></section>` : ""}`,
crumb([["トップ", "/"], ["このサイトについて", "/about/"]]));
function DGS_URL() { return MACHINES.find((m) => m.slug == "genio").src; }

writeFileSync(join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map((p) => `<url><loc>${cfg.origin}${p}</loc><lastmod>${CHECKED}</lastmod></url>`).join("\n")}\n</urlset>\n`);
writeFileSync(join(OUT, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${cfg.origin}/sitemap.xml\n`);
// 404ページ（Vercelは dist/404.html を自動で使う。mixhostは .htaccess の ErrorDocument で使う）
page("/404/", `ページが見つかりません｜${cfg.siteName}`, "お探しのページは見つかりませんでした。", `<div class="h1"><h1>ページが見つかりません</h1><p>URLが変わったか、掲載を終了した可能性があります。</p></div><section><p><a href="/">トップで機種から探す</a>　<a href="/compat/">互換早見を見る</a></p></section>`, "", true);
writeFileSync(join(OUT, "404.html"), readFileSync(join(OUT, "404", "index.html")));
rmSync(join(OUT, "404"), { recursive: true });
// mixhost（Apache互換）用の設定。Vercelでは使われない
const host = new URL(cfg.origin).host;
writeFileSync(join(OUT, ".htaccess"), `# build.mjs が生成。手で編集しない
Options -Indexes
ErrorDocument 404 /404.html
<IfModule mod_rewrite.c>
RewriteEngine On
# http→https、www→wwwなし を1回の転送で
# 証明書発行の確認用パスは転送しない
RewriteCond %{REQUEST_URI} !^/\\.well-known/
RewriteCond %{HTTPS} !=on [OR]
RewriteCond %{HTTP_HOST} !^${host.replace(/\./g, "\\.")}$ [NC]
RewriteRule ^ https://${host}%{REQUEST_URI} [R=301,L]
</IfModule>
<IfModule mod_headers.c>
# HTMLは毎回サーバーに確認させる（定期ビルドの内容をすぐ反映するため）
<FilesMatch "\\.(html|xml|txt)$">
Header set Cache-Control "no-cache"
</FilesMatch>
Header always set X-Content-Type-Options "nosniff"
Header always set Referrer-Policy "strict-origin-when-cross-origin"
</IfModule>
`);
// デプロイ先が正しいフォルダかを確かめる目印（workflowが参照）
writeFileSync(join(OUT, ".ackovia-site"), "capsule-hayami\n");
const slugs = new Set(); for (const x of [...MACHINES, ...CAPSULES]) { if (slugs.has(x.slug)) throw new Error("slug重複: " + x.slug); slugs.add(x.slug); }
console.log(`indexable ${sitemap.length} / machines ${MACHINES.length} / capsules ${CAPSULES.length}`);
