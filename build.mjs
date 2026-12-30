// node build.mjs → dist/ に静的サイトを出力する。依存パッケージなし。
import { mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { SYSTEMS, MACHINES, CAPSULES, INCOMPAT, CHECKED } from "./data.mjs";
import { usableMachines } from "./scripts/machine-match.mjs";

const cfg = JSON.parse(readFileSync(new URL("./site.config.json", import.meta.url)));
// 見た目と画面の動きは ui/ に分けてある（style.css・core.js・amz.js・tool.js・compare.js・detail.js）。ここで読み込んで各ページに埋め込む。
const uiSrc = (f) => readFileSync(new URL("./ui/" + f, import.meta.url), "utf8");
const uiJs = (f) => uiSrc(f).split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n").trim(); // 行頭からのコメント行だけ落とす
const UI = new Function(uiSrc("core.js") + ";return UI")(); // 一覧の行はビルドとブラウザで同じ関数を使う
const J = (o) => JSON.stringify(o).replace(/</g, "\\u003c");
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
const amzDp = (asin) => `https://www.amazon.co.jp/dp/${asin}${TAGQ ? "?" + TAGQ : ""}`; // 商品ページへの直リンク（カプセル・機種で共通）
const amazon = (c) => asinOf(c) ? amzDp(asinOf(c)) : `https://www.amazon.co.jp/s?k=${encodeURIComponent(long(c))}${TAGQ ? "&" + TAGQ : ""}`;
// 商品画像（Creators API）。scripts/fetch-images.mjs が書いた一時ファイルがある時だけ使う。
// 規約上、画像URLの保持は24時間まで。取得から20時間を過ぎたものは使わず、表示側でも20時間で外す。
const IMG_MAX_AGE = 20 * 3600 * 1000;
let IMG = null;
try { const j = JSON.parse(readFileSync(new URL("./.cache/amazon.json", import.meta.url))); if (j && j.fetchedAt && Date.now() - j.fetchedAt < IMG_MAX_AGE && Object.keys(j.items || {}).length) IMG = j; } catch (e) {}
const imgOf = (c) => (IMG && asinOf(c) && IMG.items[asinOf(c)]) || null;
const pic = (c, cls = "pi", pos = "") => { const im = imgOf(c); return im ? `<a class="${cls}"${pos ? ` data-pos="${pos}" data-cs="${c.slug}"` : ""} data-amz href="${amazon(c)}" rel="nofollow sponsored"><img src="${esc(im[0])}" width="${+im[1]}" height="${+im[2]}" style="aspect-ratio:${+im[1]}/${+im[2]}" alt="${esc(full(c))}（Amazonの商品画像）" loading="lazy" decoding="async" referrerpolicy="no-referrer"></a>` : ""; };
// 画像は template に入れて出力し（通信しない）、画面幅768px以上・取得から20時間以内の時だけ ui/amz.js が取り出す。
const picT = (c, cls, pos) => { const h = pic(c, cls, pos); return h ? `<template class="amz-t">${h}</template>` : ""; };
// 機種（マシン）のASIN。scripts/fetch-images.mjs がビルドのたびに SearchItems で検索し、機種名（型番含む）が商品名に一致したものだけを書く。
// 一時ファイルの値なので、生産終了機（status="end"）・形式が不正なものは使わない（画像と同じく、取得から20時間以内のファイルだけ）。kind="set" はカプセルとのセット商品
const MACH = IMG ? usableMachines(IMG.machines) : {};
const machUrl = (m) => MACH[m.slug] ? amzDp(MACH[m.slug].asin) : "";
const machNote = (m) => MACH[m.slug] ? `Amazonの商品ページ${MACH[m.slug].kind == "set" ? "（カプセルとのセット商品）" : ""}` : "";
// 機種の画像（template。768px以上で ui/amz.js が取り出す）。計測は data-mc（item=機種slug）と祖先の data-pos（machine-card / machine-page）
const machPicT = (m) => { const a = MACH[m.slug], im = a && IMG.items[a.asin]; return im ? `<template class="amz-t"><a class="mpi" data-amz data-mc="${m.slug}" href="${amzDp(a.asin)}" rel="nofollow sponsored"><img src="${esc(im[0])}" width="${+im[1]}" height="${+im[2]}" style="aspect-ratio:${+im[1]}/${+im[2]}" alt="${esc(m.name)}（Amazonの商品画像）" loading="lazy" decoding="async" referrerpolicy="no-referrer"></a></template>` : ""; };
const AMZ_HEAD = () => IMG ? `<script>${uiJs("amz.js").replace("__T__", IMG.fetchedAt).replace("__MAX__", IMG_MAX_AGE)}</script>` : "";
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


const CSS = uiSrc("style.css").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\n\s*/g, "\n").replace(/\n+/g, "\n").trim();
// build.mjs のデータを ui/core.js の行と同じ並びの配列にする（トップの DATA.C と同じ並び。順序は変えない）
const T = (c) => [c.slug, c.sys, c.brand, c.kind, c.name, c.packs, c.g || "", c.origin || "", c.al || "", [c.decaf, c.ice, c.flav, c.milkuse].map((x) => x ? 1 : 0).join(""), c.season || "", c.cat || "", asinOf(c), imgOf(c) || 0, rakutenOf(c) ? rakutenOf(c).affUrl : "", APACK[c.slug] || "", noneList(c)];
const X = { S: SYSTEMS, tag: cfg.amazonTag, I: INCOMPAT, cnt: Object.fromEntries(Object.keys(SYSTEMS).map((s) => [s, bySys(s).length])) };
const SEARCH_NOTE = `<p class="aff">「Amazonで探す」は検索結果へのリンクです。検索結果には互換品や別の商品が出る場合があります。</p>`;
// 一覧の下に置く説明。検索リンクが1つでもあれば、互換品が混ざり得る注意を先に出す
const listNote = (caps) => `${!caps || caps.some((c) => !asinOf(c)) ? SEARCH_NOTE : ""}${AFF_NOTE}`;
// 比較（2品まで）に使う値と、比較のスクリプト。一覧のあるページ（系統・機種）に入れる
const cmpScripts = (s) => `<script>${uiJs("core.js")}</script><script>window.CMPD=${J(Object.fromEntries(bySys(s).map((c) => [c.slug, UI.cmpOf(T(c))])))};window.CMPS="${s}"</script><script>${uiJs("compare.js")}</script>`;

const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;
const crumb = (items) => ld({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x[0], item: cfg.origin + x[1] })) });
const sitemap = [];
function page(path, title, desc, body, extra = "", noindex = false, pt = "other") {
  if (!noindex) sitemap.push(path); else extra += `<meta name="robots" content="noindex,follow">`;
  const html = `<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${cfg.origin}${path}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${cfg.origin}${path}">
<style>${CSS}</style>${AMZ_HEAD()}${extra}${cfg.gaId ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${cfg.gaId}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","${cfg.gaId}");function ctx(a){var p=a.closest("[data-pos]"),r=a.closest("[data-cs]");return {page_type:document.body.getAttribute("data-pt")||"",position:p?p.getAttribute("data-pos"):"",capsule_slug:r?r.getAttribute("data-cs"):""}}function ext(o,a){var c=ctx(a);for(var k in c)o[k]=c[k];return o}document.addEventListener("click",function(e){var r=e.target.closest&&e.target.closest("a[data-rk]");if(r){gtag("event","affiliate_click",ext({network:"rakuten",link_kind:"product",item:r.getAttribute("data-slug")||"",link_type:"text",transport_type:"beacon"},r));return}});document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest('a[href*="amazon.co.jp"]');if(!a)return;var i=a.href.indexOf("/dp/"),n=i>0?a.href.substr(i+4,10):"",o={network:"amazon",link_kind:n?"product":"search",asin:n,link_type:a.hasAttribute("data-amz")?"image":"text",transport_type:"beacon"};if(a.hasAttribute("data-mc"))o.item=a.getAttribute("data-mc");gtag("event","affiliate_click",ext(o,a))});document.addEventListener("click",function(e){var m=e.target.closest&&e.target.closest("a[data-ms]");if(!m)return;gtag("event","affiliate_click",ext({network:"moshimo",link_kind:"shop",item:m.getAttribute("data-ms"),link_type:"text",transport_type:"beacon"},m))});document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[data-alt]");if(!a)return;gtag("event","alt_capsule_click",ext({to_slug:a.getAttribute("data-alt"),transport_type:"beacon"},a))})</script>` : ""}
</head><body data-pt="${pt}">${UI.artDefs()}<div class="wrap">
<header class="hd"><a href="/">${esc(cfg.siteName)}</a><nav><a href="/compat/">互換早見</a><a href="/about/">このサイトについて</a></nav></header>
<p class="adtop">当サイトはアフィリエイト広告を利用しています。<a href="#ads">広告について</a></p>
${body}
<footer class="ft"><p>データ確認日：${jdate(CHECKED)}。購入前にパッケージの対応表示を確認してください。味の評価やおすすめ順位は掲載していません。</p>
<section class="adft" id="ads" aria-labelledby="adsh"><h2 id="adsh">広告について</h2><p>当サイトはアフィリエイト広告（Amazonアソシエイト・楽天アフィリエイト・もしもアフィリエイト）を利用しています。「Amazonで見る」「Amazonで探す」「楽天市場で見る」のリンク、Amazonへの商品画像・機種名のリンク、「豆を挽いて淹れる場合」の専門店へのリンクはアフィリエイトリンクです。リンク先で購入されると、運営者が紹介料を受け取る場合があります。掲載内容や並び順は紹介料の有無で変えていません。</p>${cfg.amazonTag ? "<p>Amazonのアソシエイトとして、当サイトは適格販売により収入を得ています。</p>" : ""}</section>
<p>各社の名称は各社の商標です。当サイトはメーカーとは関係のない個人運営のサイトです。</p></footer>
</div></body></html>`;
  const f = join(OUT, path, "index.html"); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html);
}
// 一覧の行・使えない系統の注意は ui/core.js の関数で作る（トップの描き直しと同じ関数）
const row = (c) => UI.row(T(c), X);
const noBlock = (s) => { const h = UI.noHtml(s, X, "この系統では使えないもの"); return h ? `<section class="no">${h}</section>` : ""; };
const group = (id, name, caps) => `<section class="sec-gap" id="${id}"><div class="res-h"><h2>${esc(name)}</h2><span>${caps.length} 種</span></div><ul class="list">${caps.map(row).join("")}</ul></section>`;
const toc = (label, head, items) => `<nav class="toc" aria-label="${label}"><h2>${head}</h2><ul>${items.map((g) => `<li><a href="#${g[0]}">${esc(g[1])}<span>${g[2]}種</span></a></li>`).join("")}</ul></nav>`;

rmSync(OUT, { recursive: true, force: true });

// ── トップ（早見ツール）
const DATA = { S: SYSTEMS, M: MACHINES.map((m) => [m.slug, m.sys, m.name, m.note, m.status, m.model, machUrl(m), MACH[m.slug] ? MACH[m.slug].kind : "", machPicT(m)]), C: CAPSULES.map(T), I: INCOMPAT, tag: cfg.amazonTag };
const TOOL = `<script>${uiJs("core.js")}</script><script>window.D=${J(DATA)};window.CMPD={};D.C.forEach(function(c){CMPD[c[0]]=UI.cmpOf(c)})</script><script>${uiJs("compare.js")}</script><script>${uiJs("tool.js")}</script>`;
// JavaScript が使えない時に出る一覧は、先頭の系統のもの。特定の機種を選んだようには書かない
const first = MACHINES[0], firstAll = bySys(first.sys), FS = SYSTEMS[first.sys];
page("/", `${cfg.siteName}｜機種を選ぶと使えるカプセルだけが分かる`, `ドルチェ グスト・ネスプレッソの機種を選ぶと、その機種で使えるカプセル・ポッドだけを一覧表示。個数と杯数、カフェインレス、アイス向けで絞り込めます。全${CAPSULES.length}種・${MACHINES.length}機種、出典つき。`,
`<section class="intro"><h1>使えるカプセルを探す</h1><p class="lead">同じ16個入りでも、作れる杯数は商品によって違います。${CAPSULES.length}種・${MACHINES.length}機種を掲載しています。</p></section>
<div class="cols" id="finder">
<aside class="side"><section class="card mbox" id="mbox" aria-label="お使いの機種"><noscript><p>機種から絞り込むには JavaScript が必要です。下の「機種の一覧から探す」から、機種ごとのページへ進めます。</p></noscript></section>
<section class="card fbox" id="fbox" aria-labelledby="fh" hidden></section></aside>
<div class="main"><section id="res" class="sec-gap"><div class="res-h"><h2 id="rt" tabindex="-1">${esc(FS.name)}で使える${FS.unit}</h2><span id="rc" role="status" aria-live="polite">${firstAll.length}種</span></div>
<div class="tb" id="tb" hidden><button type="button" class="ftg" id="ftg" aria-expanded="false" aria-controls="fbox">絞り込み<span id="fn"></span></button><label class="srt"><span>並び替え</span><select id="sort"></select></label></div>
<div class="act" id="act" hidden></div>
<p class="note warn" id="sn" hidden></p>
<ul class="list" id="list">${firstAll.map(row).join("")}</ul>
<div id="rn">${listNote()}<p class="note" id="sn2"${FS.note ? "" : " hidden"}>${esc(FS.note)}</p></div></section>
<section class="no" id="no">${UI.noHtml(first.sys, X, "この系統では使えないもの")}</section></div></div>
<section><h2>系統から探す</h2><ul class="links">${Object.keys(SYSTEMS).map((s) => `<li><a href="${hubUrl(s)}">${esc(SYSTEMS[s].name)}（${bySys(s).length}種・${mOf(s).length}機種）</a></li>`).join("")}</ul></section>
<section><h2>機種の一覧から探す</h2>${Object.keys(SYSTEMS).map((s) => `<h3 class="gh"><a href="${hubUrl(s)}">${esc(SYSTEMS[s].name)}</a></h3><ul class="links">${mOf(s).map((m) => `<li><a href="/m/${m.slug}/">${esc(m.name)}</a></li>`).join("")}</ul>`).join("")}</section>${TOOL}`,
ld({ "@context": "https://schema.org", "@type": "WebSite", name: cfg.siteName, url: cfg.origin + "/" }), false, "top");

// ── 機種ページ
// 旧名称のある機種は、title・description にも旧名称を出す（2026-12-29。docs/experiments/2026-12-29-genio-s.md）
const oldName = (m) => ((m.note || "").match(/^旧名称\s*(.+)$/) || [])[1] || "";
// 名前と型番がまぎらわしい機種の組。4機種の頁に旧名称と型番の表を出す。書くのは data.mjs にある事実（名前・旧名称・型番・系統）だけ
const GENIO_S = ["genio-s-share", "genio-s-touch", "genio-s-plus", "genio-s-basic"].map((x) => MACHINES.find((m) => m.slug == x));
if (GENIO_S.some((m) => !m || m.sys != "dg-o" || m.status != "now")) throw new Error("GENIO_S：機種がないか、系統・販売状況が変わっている（表の文を見直す）");
const GENIO_SRC = [["ジェニオ エス タッチ／シェア", "https://nestle.jp/home/brands/dolce-gusto/user-support/genio_s"], ["ジェニオ エス ベーシック", "https://nestle.jp/home/brands/dolce-gusto/user-support/genio_s_basic"]];
const genioLead = (m) => GENIO_S.includes(m) ? `${GENIO_S.filter((x) => x != m).map((x) => esc(x.name.replace("ジェニオ エス ", ""))).join("・")}と、使えるカプセルは同じです。<a href="#genio-s">4機種の旧名称と型番</a>` : "";
const genioTable = (m, n) => {
  if (!GENIO_S.includes(m)) return "";
  const same = GENIO_S.filter((x) => x.model && GENIO_S.some((y) => y != x && y.model == x.model));
  return `<section id="genio-s"><h2>ジェニオ エス 4機種の旧名称と型番</h2><p class="lead">4機種とも${esc(SYSTEMS[m.sys].name)}用のカプセル（全${n}種）を使います。${same.length ? `${same.map((x) => esc(x.name.replace("ジェニオ エス ", ""))).join("と")}は型番が同じ ${esc(same[0].model)} なので、型番だけでは区別できません。どちらの機種でも、使えるカプセルは同じです。` : ""}</p>
<table class="ctbl"><thead><tr><th scope="col">機種名</th><th scope="col">旧名称</th><th scope="col">型番</th></tr></thead><tbody>${GENIO_S.map((x) => `<tr><th scope="row">${x == m ? `${esc(x.name)}<br>（このページ）` : `<span class="links"><a href="/m/${x.slug}/">${esc(x.name)}</a></span>`}</th><td>${oldName(x) ? esc(oldName(x)) : "—"}</td><td>${x.model ? esc(x.model) : "未確認"}</td></tr>`).join("")}</tbody></table>
<p class="note">旧名称と型番の出典：${GENIO_SRC.map(([t, u]) => `<a href="${u}">ネスレ日本のサポートページ（${esc(t)}）</a>`).join("、")}</p></section>`;
};
// 型番が同じ販売終了モデルの組。どちらの頁を見ても使うカプセルの系統は同じだと分かるように、2機種を並べて出す（2026-12-31。docs/experiments/2026-12-31-same-model.md）
// 書くのは data.mjs にある事実（名前・型番・方式・系統・販売状況）だけ
const SAME_MODEL = [["genio2-premium", "genio2"], ["piccolo-premium", "piccolo"]].map((g) => g.map((x) => MACHINES.find((m) => m.slug == x)));
for (const [a, b] of SAME_MODEL) if (!a || !b || !a.model || a.model != b.model || a.type != b.type || a.sys != b.sys || a.status != "end" || b.status != "end" || MACHINES.filter((m) => m.model == a.model).length != 2) throw new Error("SAME_MODEL：型番・方式・系統・販売状況のどれかが違う（表の文を見直す）");
const SAME_MODEL_SRC = "https://shop.nestle.jp/front/contents/machine/ndg/acc/";
const pairOf = (m) => SAME_MODEL.find((g) => g.includes(m));
const pairLead = (m) => { const g = pairOf(m); return g ? `（<a href="#same-model">${esc(g.find((x) => x != m).name)}と同じ</a>）` : ""; };
const pairTable = (m, n) => {
  const g = pairOf(m); if (!g) return "";
  return `<section id="same-model"><h2>型番 ${esc(m.model)} の2機種</h2><p class="lead">${g.map((x) => esc(x.name)).join("と")}は、ネスレ日本の付属品ページで同じ型番 ${esc(m.model)} にまとめられています。どちらも${esc(SYSTEMS[m.sys].name)}用のカプセルを使う系統で、このサイトの一覧（全${n}種）も同じです。</p>
<table class="ctbl"><thead><tr><th scope="col">機種名</th><th scope="col">型番</th><th scope="col">方式</th></tr></thead><tbody>${g.map((x) => `<tr><th scope="row">${x == m ? `${esc(x.name)}<br>（このページ）` : `<span class="links"><a href="/m/${x.slug}/">${esc(x.name)}</a></span>`}</th><td>${esc(x.model)}</td><td>${esc(x.type)}</td></tr>`).join("")}</tbody></table>
<p class="note">2機種とも販売終了モデルです。型番の出典：<a href="${SAME_MODEL_SRC}">ネスレ日本の付属品ページ</a>（2026年12月確認）。方式の出典：<a href="${m.src}">ネスレ日本の販売終了モデル一覧</a></p></section>`;
};
for (const m of MACHINES) {
  const S = SYSTEMS[m.sys], all = bySys(m.sys), ended = m.status == "end";
  const groups = (m.sys.startsWith("dg") ? Object.keys(KIND).map((k) => [KIND[k], all.filter((c) => c.kind == k)]) : [...new Set(all.map((c) => c.cat))].map((k) => [k, all.filter((c) => c.cat == k)])).filter((g) => g[1].length);
  page(`/m/${m.slug}/`, `${m.name}${oldName(m) ? `（旧 ${oldName(m)}）` : ""}で使える${S.unit}一覧（全${all.length}種）｜${S.brand}`, `${S.brand} ${m.name}${oldName(m) ? `（旧名称 ${oldName(m)}${m.model ? `、型番 ${m.model}` : ""}）` : m.model ? `（${m.model}）` : ""}で使える${S.unit}を全${all.length}種掲載。個数と杯数、カフェインレス、アイス向け、使えない${S.unit}も分かります。確認日${jdate(CHECKED)}。`,
`<nav class="bc"><a href="/">トップ</a> › <a href="${hubUrl(m.sys)}">${esc(S.name)}</a> › ${esc(m.name)}</nav>
<section class="intro"><h1>${esc(m.name)}で使える${S.unit}（全${all.length}種）</h1><p class="lead">${esc(S.brand)}・${esc(S.name)}${m.model ? `・型番 ${esc(m.model)}${pairLead(m)}` : ""}${m.type ? `・${esc(m.type)}` : ""}${m.note ? `・${esc(m.note)}` : ""}${ended ? "・販売終了モデル" : ""}</p></section>
${machUrl(m) ? `<section class="mcard" data-pos="machine-page" aria-label="この機種のAmazonの商品ページ">${machPicT(m)}<p class="mcard-t"><a href="${machUrl(m)}" rel="nofollow sponsored" data-mc="${m.slug}">${esc(m.name)}</a><span>${machNote(m)}</span></p></section>` : ""}
<div class="cols"><aside class="side">
${ended ? `<section class="fit is-warn"><b>販売終了モデルです。</b><p>メーカーの販売終了モデル一覧に掲載されている機種で、${esc(S.name)}用の${S.unit}を使う系統です。現行の${S.unit}すべてが使える旨のメーカー文面は未確認です。取扱説明書とパッケージの対応表示を確認してください。</p></section>` : `<section class="ok">${esc(m.name)}は${esc(S.name)}の機種です。下の${all.length}種が${esc(S.name)}用として販売されています。${genioLead(m)}</section>`}
${toc(m.sys.startsWith("dg") ? "種類別の目次" : "分類別の目次", m.sys.startsWith("dg") ? "種類から探す" : "分類から探す", groups.map((g, i) => ["g" + (i + 1), g[0], g[1].length]))}
</aside><div class="main">
${groups.map((g, i) => group("g" + (i + 1), g[0], g[1])).join("")}
${listNote(all)}
<p class="lead">${esc(S.name)}用の${S.unit}を、${m.sys.startsWith("dg") ? "種類" : "分類"}ごとに分けて並べています。<a href="${hubUrl(m.sys)}">${esc(S.name)}の系統ページ</a>には飲み方別の一覧があります。</p>
</div></div>
${noBlock(m.sys)}
${genioTable(m, all.length)}${pairTable(m, all.length)}<section><h2>同じ系統の機種</h2><ul class="links">${mOf(m.sys).filter((x) => x != m).map((x) => `<li><a href="/m/${x.slug}/">${esc(x.name)}</a></li>`).join("")}</ul></section>
<section class="src"><p>出典：<a href="${S.srcUrl}">${esc(S.src)}</a>、<a href="${m.src}">${esc(m.name)}の掲載ページ</a>。${esc(S.note)}</p></section>${cmpScripts(m.sys)}`,
crumb([["トップ", "/"], [S.name, hubUrl(m.sys)], [m.name, `/m/${m.slug}/`]]) + ld({ "@context": "https://schema.org", "@type": "ItemList", name: `${m.name}で使える${S.unit}`, numberOfItems: all.length, itemListElement: all.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: full(c), url: `${cfg.origin}/c/${c.slug}/` })) }), false, "machine");
}

// ── カプセルページ
// 上から「商品名・系統 → 選んだ機種との関係 → 箱ごとの杯数・種類・アレルギー → 購入先と広告表示」。機種の一覧・根拠・仕様・FAQ・出典はその後。
// 名前が似ていて規格が違う商品の組。Search Console で、もう一方の検索語にこちらが表示されていた組（2026-12-25 確認）。
// 両方の詳細頁に、もう一方の個別頁への案内を機種の選択に関係なく出す。互換ではない（互いの機種では使えない）。key は検索で使われた呼び名
const LOOKALIKE = [{ key: "リッチブレンド", a: "dolce-gusto-rich-blend", b: "dolce-gusto-neo-americano-rich-blend" }];
const capOf = (slug) => CAPSULES.find((x) => x.slug == slug);
for (const p of LOOKALIKE) if (!capOf(p.a) || !capOf(p.b) || capOf(p.a).sys == capOf(p.b).sys) throw new Error("LOOKALIKE の組が不正: " + p.a + " / " + p.b);
const lookOf = (c) => { const p = LOOKALIKE.find((x) => x.a == c.slug || x.b == c.slug); return p ? { key: p.key, o: capOf(p.a == c.slug ? p.b : p.a) } : null; };
const packShort = (c) => c.packs.map((p) => p[1] == null ? `${p[0]}個入り` : `${p[0]}個入り＝${p[1]}杯`).join("・");
// もう一方への案内（常に表示）
const lookHtml = (c) => {
  const L = lookOf(c); if (!L) return "";
  const S = SYSTEMS[c.sys], O = SYSTEMS[L.o.sys], on = UI.nameOf(T(L.o));
  return `<p class="look"><b>${esc(O.name)}用の${esc(L.key)}を探している場合：</b>${esc(O.name)}用は「${esc(on)}」（${esc(O.unit)}・${packShort(L.o)}）で、このページの${esc(S.unit)}とは規格が違います（互いの機種では使えません）。<a href="/c/${L.o.slug}/">${esc(on)}（${esc(O.name)}用）を見る</a></p>`;
};
// 呼び名と正式な商品名が違う側の頁に出す一文（例：「ネオ リッチ ブレンド ポッド」で探す人に、正式名が アメリカーノ リッチブレンド であることを伝える）
const lookLead = (c) => {
  const L = lookOf(c); if (!L || c.name == L.key) return "";
  const S = SYSTEMS[c.sys];
  return `<p class="lead">${esc(S.name)}の${esc(L.key)}系の${esc(S.unit)}を探している場合、正式な商品名は「${esc(UI.nameOf(T(c)))}」です。${esc(S.name)}の機種で使う${esc(S.unit)}で、${packShort(c)}の箱があります。</p>`;
};
const FIT = `<script>window.FIT=${J({ m: Object.fromEntries(MACHINES.map((m) => [m.slug, [m.name, m.sys, m.status == "end" ? 1 : 0]])), s: Object.fromEntries(Object.keys(SYSTEMS).map((s) => [s, [SYSTEMS[s].name, SYSTEMS[s].unit]])) })}</script><script>${uiJs("detail.js")}</script>`;
// 個数と杯数を title・description の前半に出す頁（2026-12-27 の実験。docs/experiments/2026-12-27-title-cups.md）。判定が終わるまで増やさない・外さない
const CUPS_FIRST = new Set(["cafe-au-lait", "original-blend", "regular-blend", "starbucks-caffe-latte", "starbucks-house-blend", "starbucks-pike-place-roast"].map((x) => "dolce-gusto-" + x));
for (const x of CUPS_FIRST) if (!CAPSULES.some((c) => c.slug == x && UI.ratio(c.packs))) throw new Error("CUPS_FIRST：頁がないか、1杯に使う個数が分からない: " + x);
const cupsMeta = (c, now) => {
  const [p, ...more] = c.packs, r = UI.ratio(c.packs);
  return {
    title: `${long(c).replace(/^ネスカフェ /, "")}｜${p[0]}個入りで${p[1]}杯（1杯に${r}個）・対応機種と買い方`,
    desc: `${p[0]}個入りで${p[1]}杯、1杯に${r}個使います。${more.length ? `ほかに${more.map((q) => `${q[0]}個入り（${q[1]}杯）`).join("、")}。` : ""}${long(c)}の対応機種（現行${now.length}機種）と純正品の買い方を掲載。${c.ext ? `抽出の表記は「${c.ext}」。` : ""}確認日${jdate(CHECKED)}。`,
  };
};
for (const c of CAPSULES) {
  const S = SYSTEMS[c.sys], ms = mOf(c.sys), now = ms.filter((m) => m.status == "now"), old = ms.filter((m) => m.status == "end");
  const milk2 = c.packs.some((p) => p[1] != null && p[0] == p[1] * 2);
  const rowsT = [["系統", `${S.name}（${S.unit}）`], c.cat && ["分類", c.cat], c.kind && c.sys.startsWith("dg") && ["種類", KIND[c.kind]], c.packs.length && ["個数と杯数", c.packs.map(pack).join("、")], c.g && ["1個の重さ", c.g + "g"], c.beans && ["生豆生産国", c.beans], c.origin && ["原産国", c.origin], c.al && ["アレルギー表示", c.al], c.ext && ["抽出の表記", c.ext], tags(c).length && ["特徴", tags(c).join("、")]].filter(Boolean);
  const rel = bySys(c.sys).filter((x) => x != c && (x.kind == c.kind && x.cat == c.cat)).slice(0, 8);
  const noindex = !c.packs.length && !c.g; // ネスプレッソ（個数・重さが未取得）は noindex のまま
  const alts = altsOf(c);
  const r = rakutenOf(c);
  const name = long(c);
  // 購入先。楽天で純正の商品を確認できている時は楽天を主に、Amazon（検索結果）を副にする。Amazon・楽天とも純正の出品が確認できない時は主ボタンにしない
  const amzBtn = `<a class="btn${r || isNone(c) ? "" : " p"}" href="${amazon(c)}" rel="nofollow sponsored">${amzLabel(c)}</a>`;
  const btns = `<section class="btns" data-pos="detail" data-cs="${c.slug}">${r ? `<span class="bp"><a class="btn p" href="${esc(r.affUrl)}" ${RK_ATTR} data-slug="${c.slug}">楽天市場で見る：${esc(r.shop)}</a></span><span class="bp">${amzBtn}</span>` : `<span class="bp">${amzBtn}</span><span class="bp"><span class="ad">公式</span><a class="btn o" href="${c.src}">公式の商品ページ</a></span>`}</section>`;
  const buyText = asinOf(c) ? `Amazonに純正品の商品ページへの直リンクがあります（商品はサイト運営者が確認したもの）。出典の${esc(S.src)}の商品ページも下に載せています。`
    : r ? `Amazonでは純正品の単品の商品ページを確認できていないため、${esc(r.shop)}（楽天市場）へのリンクを載せています（${jdate(r.checked)}照合）。Amazonは検索結果へのリンクです。`
    : `Amazonでは純正品の商品ページを確認できていないため、検索結果へのリンクです。検索結果には互換品や別の商品が出る場合があります。`;
  const buy = `<section class="buy" aria-labelledby="buyh"><h2 id="buyh">${noindex ? "購入先" : "買い方（純正品の出品状況）"}</h2>${picT(c, "pl", "detail_image")}${noneNote(c)}${noindex ? "" : `<p>${buyText}</p>`}${btns}
<p class="aff">${asinOf(c) ? "" : r || noindex ? "「Amazonで探す」は検索結果へのリンクです。検索結果には互換品や別の商品が出る場合があります。" : ""}価格・在庫・箱の入数は販売先でご確認ください。${c.packs.length > 1 ? "上の箱の一覧は製品の情報で、リンク先にすべての箱があるとは限りません。" : ""}</p>${AFF_NOTE}</section>`;
  const altBlock = isNone(c) ? `<section class="alt" data-pos="alt" data-cs="${c.slug}">${alts.length ? `<h2>同じ系統で買える近い銘柄</h2><p class="lead">${esc(S.name)}用で、カフェインレス・フレーバーの区分が同じで、Amazonに純正品の直リンクがある銘柄です。味が同じという意味ではありません。</p><ul class="links">${alts.map((x) => `<li><a href="/c/${x.slug}/" data-alt="${x.slug}">${esc(full(x))}</a></li>`).join("")}</ul>` : ""}<p class="lead"><a href="${hubUrl(c.sys)}#machines">${esc(S.name)}の機種一覧へ戻る</a></p></section>` : "";
  // 箱ごとの杯数（製品の箱の情報）。1杯に使う個数は、個数と杯数の両方が分かっている時だけ出す
  const rt = UI.ratio(c.packs);
  const pk = `<section class="pk" aria-labelledby="pkh"><h2 id="pkh">${c.packs.length ? "ひと箱で作れる杯数" : "分類"}</h2>${c.packs.length ? `<ul class="pk-l">${c.packs.map((p) => `<li><span class="cn">${p[0]}個入り</span>${p[1] == null ? `<span class="cu">杯数未確認</span>` : `<span><span class="ar" aria-hidden="true">→</span> <b class="cv">${p[1]}<small>杯</small></b></span>`}</li>`).join("")}</ul>${rt ? `<p class="cup-r">${UI.art(rt)}<span>1杯に${rt}個${milk2 ? "（コーヒーとミルクの2個で1杯になる種類です）" : ""}</span></p>` : ""}` : `<p class="note">箱の個数と杯数は未確認です。</p>`}
<p class="pk-d">${[c.cat && `分類 <b>${esc(c.cat)}</b>`, c.kind && c.sys.startsWith("dg") && `種類 <b>${KIND[c.kind]}</b>`, c.al && `アレルギー表示 <b>${esc(c.al)}</b>`, tags(c).length && `特徴 <b>${esc(tags(c).join("、"))}</b>`].filter(Boolean).map((x) => `<span>${x}</span>`).join("")}</p></section>`;
  // 選んだ機種との関係。未選択の時はこのまま（ui/detail.js が、トップで選んだ機種に合わせて書き換える）
  const fit = `<p class="fit" id="fit" data-sys="${c.sys}"><a href="#machines">対応機種を確認</a>（${esc(S.name)}の現行${now.length}機種${old.length ? `・販売終了${old.length}機種` : ""}）</p>`;
  const machinesHtml = `<ul class="links">${now.map((m) => `<li><a href="/m/${m.slug}/">${esc(m.name)}</a></li>`).join("")}</ul>${old.length ? `<p class="lead">販売終了モデル（${old.map((m) => `<a href="/m/${m.slug}/">${esc(m.name)}</a>`).join("、")}）も同じ系統ですが、使える旨のメーカー文面は未確認です。</p>` : ""}`;
  const specHtml = `<div class="tbl"><table class="spec">${rowsT.map((r) => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join("")}</table></div><p class="lead">カフェイン量・カロリーは公式ページで文字として確認できなかったため掲載していません。${noindex ? "" : "強さ（濃さ）の表記は公式ページから取得していないため掲載していません。"}</p>`;
  // パンくずは「トップ › 系統 › 商品」。代表の機種は入れない（選んだ機種と取り違えるため）。機種への導線は「対応機種」の欄にある
  const crumbs = [["トップ", "/"], [S.name, hubUrl(c.sys)], [full(c), `/c/${c.slug}/`]];
  const bc = `<nav class="bc"><a href="/">トップ</a> › <a href="${hubUrl(c.sys)}">${esc(S.name)}</a> › ${esc(full(c))}</nav>`;
  const relHtml = rel.length ? `<section><h2>同じ系統・同じ分類</h2><ul class="links">${rel.map((x) => `<li><a href="/c/${x.slug}/">${esc(full(x))}</a></li>`).join("")}</ul></section>` : "";
  const srcHtml = `<section class="src"><p>出典：<a href="${c.src}">${esc(S.src)}の商品ページ</a>。${esc(S.note)}</p></section>`;
  const faq = noindex ? [] : [
    [`${name}が使える機種は？`, `${S.name}の機種で使えます。現行機種は${now.map((m) => m.name).join("、")}の${now.length}機種です。${old.length ? `販売終了モデル${old.length}機種も同じ系統ですが、使える旨のメーカー文面は未確認です。` : ""}`],
    [`${name}は純正品ですか、互換品ですか？`, `${S.src}で販売されている純正品です（出典の商品ページ）。このサイトは互換カプセルを掲載していません。`],
    c.ext && /ml/.test(c.ext) ? [`${name}の抽出量は？`, `公式の表記は「${c.ext}」です。`] : null,
    c.packs.length ? [`${name}は1箱に何個入っていますか？`, `${c.packs.map(pack).join("、")}の箱があります。${milk2 ? "コーヒーとミルクの2個で1杯になる種類です。" : ""}`] : null,
  ].filter(Boolean);
  // index 頁（ドルチェ グスト）と noindex 頁（ネスプレッソ）で、title・description・FAQ の有無は従来どおり
  const cm = CUPS_FIRST.has(c.slug) ? cupsMeta(c, now) : null;
  page(`/c/${c.slug}/`, cm ? cm.title : noindex ? `${long(c)}｜${c.packs.length ? "使える機種・個数と杯数" : "使える機種と分類"}` : `${name}｜対応機種と買い方`,
    cm ? cm.desc : noindex ? `${long(c)}が使える機種${now.length}機種と、使えない機種を掲載。${c.packs.length ? "個数と杯数は" + c.packs.map(pack).join("、") + "。" : ""}${c.origin ? "原産国" + c.origin + "。" : ""}確認日${jdate(CHECKED)}。` : `${name}の対応機種（現行${now.length}機種）、抽出量・個数と杯数、純正品の買い方を掲載。${c.packs.length ? "個数と杯数は" + c.packs.map(pack).join("、") + "。" : ""}確認日${jdate(CHECKED)}。`,
`${bc}
<div class="dt"><div class="dt-a"><section class="intro"><h1>${esc(name)}</h1><p class="lead">${esc(S.name)}用の${S.unit}${c.season ? `・${esc(c.season)}` : ""}</p>${lookLead(c)}</section>
${fit}${lookHtml(c)}
${pk}</div>
<div class="dt-b">${buy}
${altBlock}</div></div>
<div class="stack prose"><section id="machines"><h2>${noindex ? "使える機種" : "対応機種"}</h2>${machinesHtml}</section>
${noBlock(c.sys)}
<section><h2>公式に記載のある項目</h2>${specHtml}</section>
${!noindex && c.sys.startsWith("dg") ? beanBlock(c) : ""}
${faq.length ? `<section class="faq"><h2>よくある質問</h2>${faq.map((q) => `<h3>${esc(q[0])}</h3><p>${esc(q[1])}</p>`).join("")}</section>` : ""}
${relHtml}
${srcHtml}</div>${FIT}`,
crumb(crumbs) + (faq.length ? ld({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((q) => ({ "@type": "Question", name: q[0], acceptedAnswer: { "@type": "Answer", text: q[1] } })) }) : ""), noindex, "capsule");
}

// ── 系統ハブ
// 形の説明は既存の hint から表示用に作る（「〜を入れる機種」→「〜用」）
const forWhat = (S) => S.hint.replace("を入れる機種", "用");
for (const s of Object.keys(SYSTEMS)) {
  const S = SYSTEMS[s], all = bySys(s), ms = mOf(s), now = ms.filter((m) => m.status == "now"), old = ms.filter((m) => m.status == "end");
  const ways = WAYS.map((w, i) => ["way" + (i + 1), w[0], all.filter((c) => wayOf(c) == w[0])]).filter((g) => g[2].length);
  page(hubUrl(s), `${S.name}の機種とカプセル一覧（${ms.length}機種・${all.length}種）`, `${S.name}の機種${ms.length}機種と、使える${S.unit}${all.length}種を飲み方別に掲載。使えない${S.unit}の根拠も明記。確認日${jdate(CHECKED)}。`,
`<nav class="bc"><a href="/">トップ</a> › ${esc(S.name)}</nav>
<section class="intro"><h1>${esc(S.name)}<span class="h1s">の機種と${S.unit}</span></h1><p class="hint"><span class="shape ${S.shape}" aria-hidden="true"></span>${esc(forWhat(S))}</p><p class="lead">${esc(S.brand)}の系統です。</p></section>
<div class="cols"><aside class="side">
${noBlock(s)}
${toc("飲み方別の目次", "飲み方から探す", ways.map((g) => [g[0], g[1], g[2].length]))}
<section id="machines"><details class="mall card"><summary>機種：全${ms.length}機種${old.length ? `のうち現行${now.length}・販売終了${old.length}` : "（すべて現行）"}</summary><h3>現行（${now.length}機種）</h3><ul class="links">${now.map((m) => `<li><a href="/m/${m.slug}/">${esc(m.name)}</a></li>`).join("")}</ul>${old.length ? `<h3>販売終了モデル（${old.length}機種）</h3><ul class="links">${old.map((m) => `<li><a href="/m/${m.slug}/">${esc(m.name)}</a></li>`).join("")}</ul><p class="note">販売終了モデルで現行の${S.unit}が使える旨のメーカー文面は未確認です。</p>` : ""}</details></section>
</aside><div class="main">
${ways.map((g) => group(g[0], g[1], g[2])).join("")}
${listNote(all)}
<p class="lead">飲み方の分け方：データファイルの属性（カフェインレス・アイス向け・フレーバー・ミルクレシピ向け・種類）で、上から順に最初に当てはまるものに入れています。</p>
</div></div>
<section class="src"><p>出典：<a href="${S.srcUrl}">${esc(S.src)}</a>。${esc(S.note)}</p></section>
<script>(function(){var d=document.querySelector("#machines details");function o(){if(location.hash=="#machines")d.open=true}if(window.matchMedia("(min-width:1024px)").matches)d.open=true;o();addEventListener("hashchange",o)})()</script>${cmpScripts(s)}`,
crumb([["トップ", "/"], [S.name, hubUrl(s)]]), false, "list");
}

// ── 互換早見
const keys = Object.keys(SYSTEMS);
page("/compat/", `カプセル・ポッドの互換早見｜ドルチェ グスト ネオ・オリジナル、ネスプレッソ`, `ドルチェ グスト オリジナルとネオ、ネスプレッソ オリジナルとヴァーチュオで、どの機種にどのカプセル・ポッドが使えるかを系統ごとに整理。根拠と確認状況を明記。`,
`<nav class="bc"><a href="/">トップ</a> › 互換早見</nav><div class="stack prose"><section class="intro"><h1>カプセル・ポッドの互換早見</h1><p class="lead">名前が似ていても、系統が違うと使えません。箱を買う前に、機種の系統を確認してください。</p></section>
${keys.map((s) => `<section><div class="res-h"><h2><a href="${hubUrl(s)}">${esc(SYSTEMS[s].name)}</a></h2><span>${bySys(s).length} 種・${mOf(s).length} 機種</span></div><p class="lead"><span class="shape ${SYSTEMS[s].shape}" aria-hidden="true" style="vertical-align:-1px;margin-right:6px"></span>${esc(SYSTEMS[s].hint)}</p><ul class="links">${mOf(s).map((m) => `<li><a href="/m/${m.slug}/">${esc(m.name)}</a></li>`).join("")}</ul></section>`).join("")}
<section><h2>使えない組み合わせと根拠</h2>${INCOMPAT.map((i) => `<div class="no old-style" style="margin-top:8px"><b>${esc(SYSTEMS[i.a].name)} ⇔ ${esc(SYSTEMS[i.b].name)}</b><p>${esc(i.text)}<br><small>${i.url ? `<a href="${i.url}">根拠</a>：` : ""}${esc(i.basis)}</small></p></div>`).join("")}</section></div>`,
crumb([["トップ", "/"], ["互換早見", "/compat/"]]));

// ── このサイトについて
page("/about/", `このサイトについて｜${cfg.siteName}`, `${cfg.siteName}の掲載方針、出典、広告について。`,
`<nav class="bc"><a href="/">トップ</a> › このサイトについて</nav><div class="stack prose"><section><h1>このサイトについて</h1></section>
<section><h2>掲載方針</h2><ul><li>メーカーや公式販売店のページに書かれている事実だけを載せます。確認できなかった項目は「未確認」と書くか、載せません。</li><li>味の評価、おすすめ順位、飲んだ感想は載せません。</li><li>価格は変わるため載せません。</li><li>互換カプセル（メーカー以外が作るカプセル）は、メーカーの推奨外で故障時に保証の対象外になる場合があります。</li></ul></section>
<section><h2>出典</h2><ul>${keys.map((s) => `<li>${esc(SYSTEMS[s].name)}：<a href="${SYSTEMS[s].srcUrl}">${esc(SYSTEMS[s].src)}</a></li>`).join("")}<li>ドルチェ グストの販売終了モデル：<a href="${DGS_URL()}">ネスレ日本「ドルチェ グスト」の販売終了モデル一覧</a></li></ul><p>データ確認日：${jdate(CHECKED)}</p></section>
<section><h2>広告について</h2><p>このサイトはAmazonアソシエイト・プログラムと楽天アフィリエイトに参加しています。「Amazonで探す」「Amazonで見る」「楽天市場で見る」のリンクから購入されると、運営者が紹介料を受け取る場合があります。ドルチェ グストのカプセルの頁にある「豆を挽いて淹れる場合」の専門店へのリンク（${BEAN_SHOPS.map((b) => esc(b[1])).join("・")}）は、もしもアフィリエイトを経由したアフィリエイトリンクです。掲載内容や並び順は紹介料の有無で変えていません。</p></section>
${cfg.contactUrl ? `<section><h2>お問い合わせ</h2><p><a href="${cfg.contactUrl}">お問い合わせフォーム</a></p></section>` : ""}</div>`,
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
