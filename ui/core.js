// ビルド（node build.mjs）とブラウザの両方で同じ関数を使う。一覧の行のHTMLはここだけで作る。
// c は build.mjs の DATA.C と同じ並びの配列：
// [0 slug, 1 系統, 2 ブランド, 3 種類, 4 名前, 5 箱[[個数,杯数|null]], 6 重さ, 7 原産国, 8 アレルギー表示, 9 "カフェインレス/アイス/フレーバー/ミルクレシピ"の0/1,
//  10 季節, 11 分類, 12 ASIN, 13 画像|0, 14 楽天URL, 15 Amazonのセット入数, 16 出品なしの注記]
var UI = (function () {
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var BR = { S: "スターバックス ", B: "", N: "" };
  var KIND = { black: "ブラック", milk: "ミルク入り", other: "お茶・ココア" };
  var nameOf = function (c) { return BR[c[2]] + c[4]; };
  var tagsOf = function (c) { var f = c[9]; return [f[0] == "1" && "カフェインレス", f[1] == "1" && "アイス向け", f[2] == "1" && "フレーバー", f[3] == "1" && "ミルクレシピ向け", c[10]].filter(Boolean); };
  // 種類の表示。ドルチェ グストは種類（ブラック等）、ネスプレッソは公式の分類
  var typeOf = function (c) { return c[1].slice(0, 2) == "dg" ? (KIND[c[3]] || "") : (c[11] || ""); };
  // 1杯に使う個数。全部の箱で個数と杯数が分かっていて、同じ正の整数比になるときだけ返す（それ以外は 0＝表示しない）
  var ratio = function (packs) { var r = 0, i, p, x; if (!packs.length) return 0; for (i = 0; i < packs.length; i++) { p = packs[i]; if (p[1] == null || !(p[1] > 0)) return 0; x = p[0] / p[1]; if (x < 1 || x !== Math.floor(x) || (r && r != x)) return 0; r = x; } return r; };
  // 1箱で作れる杯数の最大値（分かっている箱だけ）。1つも分からなければ null
  var maxCups = function (packs) { var m = null, i; for (i = 0; i < packs.length; i++) if (packs[i][1] != null && (m == null || packs[i][1] > m)) m = packs[i][1]; return m; };
  var packText = function (p) { return p[1] == null ? p[0] + "個入り（杯数未確認）" : p[0] + "個入り → " + p[1] + "杯"; };
  // カプセル r 個 → カップ1杯 の線画（飾り。同じ内容を必ず文字でも出す）。形は artDefs() の symbol を参照する
  var artW = function (r) { return r * 16 + 36; };
  var art = function (r) { return r >= 1 && r <= 3 ? '<svg class="art" viewBox="0 0 ' + artW(r) + ' 20" width="' + artW(r) + '" height="20" aria-hidden="true" focusable="false"><use href="#art' + r + '"/></svg>' : ""; };
  var artDefs = function () {
    var s = '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>', r, i, x;
    for (r = 1; r <= 3; r++) {
      s += '<symbol id="art' + r + '" viewBox="0 0 ' + artW(r) + ' 20">';
      for (i = 0; i < r; i++) { x = i * 16 + 2; s += '<path d="M' + x + ' 5h11l-1.7 10.4a1.6 1.6 0 0 1-1.6 1.4H' + (x + 3.3) + 'a1.6 1.6 0 0 1-1.6-1.4z"/>'; }
      x = r * 16 + 3; s += '<path d="M' + x + ' 10.5h8m-3-3 3 3-3 3"/>';
      x = r * 16 + 17; s += '<path d="M' + x + ' 5h12v7a4.5 4.5 0 0 1-4.5 4.5h-3A4.5 4.5 0 0 1 ' + x + ' 12zM' + (x + 12) + ' 7.2h1.6a2.4 2.4 0 0 1 0 4.8H' + (x + 12) + '"/>';
      s += "</symbol>";
    }
    return s + "</defs></svg>";
  };
  var amzUrl = function (c, X) {
    if (c[12]) return "https://www.amazon.co.jp/dp/" + c[12] + (X.tag ? "?tag=" + X.tag : "");
    var S = X.S[c[1]];
    return "https://www.amazon.co.jp/s?k=" + encodeURIComponent(S.brand + (c[1] == "dg-n" ? " ネオ" : c[1] == "ne-v" ? " ヴァーチュオ" : "") + " " + nameOf(c)) + (X.tag ? "&tag=" + X.tag : "");
  };
  // 杯数の欄。先頭の箱を大きく出し、残りは「ほか◯サイズ」に入れる
  var cupHtml = function (c) {
    var ps = c[5], p, r, h;
    if (!ps.length) return "";
    p = ps[0]; r = ratio(ps);
    h = '<div class="cup"><p class="cup-m"><span class="cn">' + p[0] + "個入り</span>" + (p[1] == null ? '<span class="cu">杯数未確認</span>' : '<span class="ar" aria-hidden="true">→</span><b class="cv">' + p[1] + "<small>杯</small></b>") + "</p>";
    if (r || ps.length > 1) h += '<div class="cup-x">' + (r ? '<p class="cup-r">' + art(r) + "<span>1杯に" + r + "個</span></p>" : "")
      + (ps.length > 1 ? '<details class="szs"><summary>ほか' + (ps.length - 1) + "サイズ</summary><ul>" + ps.slice(1).map(function (x) { return "<li>" + packText(x) + "</li>"; }).join("") + "</ul></details>" : "") + "</div>";
    return h + "</div>";
  };
  var row = function (c, X) {
    var nm = nameOf(c), tg = tagsOf(c), ty = typeOf(c), cup = cupHtml(c), im = c[12] && c[13] ? c[13] : 0;
    var meta = [c[6] && "1個 " + esc(c[6]) + "g", c[7] && "原産国 " + esc(c[7]), c[8] && "アレルギー表示 " + esc(c[8])].filter(Boolean);
    var amz = c[12]
      ? '<a href="' + amzUrl(c, X) + '" rel="nofollow sponsored">Amazonで見る' + (c[15] ? "（" + c[15] + "）" : "") + "</a>"
      : '<a href="' + amzUrl(c, X) + '" rel="nofollow sponsored" target="_blank">Amazonで探す</a>';
    var rk = c[14] ? '<a href="' + esc(c[14]) + '" rel="nofollow sponsored noopener" target="_blank" data-rk data-slug="' + c[0] + '">楽天市場で見る</a>' : "";
    return '<li class="row' + (cup ? "" : " nocup") + '" data-cs="' + c[0] + '" data-pos="list_row">'
      // 商品画像は template に入れておく（通信しない）。画面幅と有効期限を満たした時だけ ui/amz.js が取り出す
      + (im ? '<template class="amz-t"><a class="pi" data-amz href="' + amzUrl(c, X) + '" rel="nofollow sponsored"><img src="' + esc(im[0]) + '" width="' + (+im[1]) + '" height="' + (+im[2]) + '" style="aspect-ratio:' + (+im[1]) + "/" + (+im[2]) + '" alt="' + esc(nm) + '（Amazonの商品画像）" loading="lazy" decoding="async" referrerpolicy="no-referrer"></a></template>' : "")
      + '<div class="n"><a href="/c/' + c[0] + '/">' + esc(nm) + "</a>"
      + (ty || tg.length ? '<span class="k">' + (ty ? "<span>" + esc(ty) + "</span>" : "") + tg.map(function (t) { return '<i class="tg">' + esc(t) + "</i>"; }).join("") + "</span>" : "")
      + (c[16] ? '<small class="nn">' + esc(c[16]) + "</small>" : "") + "</div>"
      + cup
      + (meta.length ? '<p class="meta">' + meta.map(function (x) { return "<span>" + x + "</span>"; }).join("") + "</p>" : "")
      + '<div class="f"><button type="button" class="cmpb" data-cmp="' + c[0] + '" aria-pressed="false" hidden>比較に追加</button><span class="sl"><span class="ad">広告</span>' + (rk ? rk + amz : amz) + "</span></div></li>";
  };
  // 使えない系統の注意。短い結論と確認状況は常に出し、長い理由と出典は開閉の中に入れる
  var noHtml = function (s, X, title) {
    var x = X.I.filter(function (i) { return i.a == s || i.b == s; });
    if (!x.length) return "";
    return '<h2 class="no-h">' + esc(title) + '</h2><ul class="no-l">' + x.map(function (i) {
      var o = X.S[i.a == s ? i.b : i.a], part = /未取得/.test(i.basis);
      return "<li><b>" + esc(o.name) + "用の" + esc(o.unit) + (i.url ? "は使えません" : "は別規格です") + '</b> <span class="st' + (i.url && !part ? "" : " st-w") + '">' + (i.url ? (part ? "根拠あり・一部の公式文面は未取得" : "根拠あり") : "使えない旨の公式文面は未取得") + "</span></li>";
    }).join("") + '</ul><details class="no-d"><summary>理由と出典</summary>' + x.map(function (i) {
      var o = X.S[i.a == s ? i.b : i.a];
      return "<p>" + esc(o.name) + "用（" + X.cnt[i.a == s ? i.b : i.a] + "種）：" + esc(i.text) + "<br><small>" + (i.url ? '<a href="' + i.url + '">根拠</a>：' : "") + esc(i.basis) + "</small></p>";
    }).join("") + "</details>";
  };
  // 比較に使う最小限の値：[名前, 系統, 種類, 箱, 特徴, アレルギー表示]
  var cmpOf = function (c) { return [nameOf(c), c[1], typeOf(c), c[5], tagsOf(c), c[8] || ""]; };
  return { esc: esc, BR: BR, KIND: KIND, nameOf: nameOf, tagsOf: tagsOf, typeOf: typeOf, ratio: ratio, maxCups: maxCups, packText: packText, art: art, artDefs: artDefs, amzUrl: amzUrl, row: row, noHtml: noHtml, cmpOf: cmpOf };
})();
