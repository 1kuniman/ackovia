// 2品までの比較。一覧の「比較に追加」ボタン（ui/core.js の row が出す）と、画面下のバー、比較の表を受け持つ。
// 使う値は window.CMPD[slug] = [名前, 系統, 種類, 箱[[個数,杯数|null]], 特徴[], アレルギー表示]（build.mjs が既存データから作る）。
// 広告リンクはここには置かない（表からは各商品の詳細ページへ移る）。選択は同じタブの中だけ sessionStorage に持つ。
(function () {
  var UI = window.UI, esc = UI.esc, KEY = "cmp", st = { s: "", a: [] }, bar, dlg, note = "";
  var get = function (slug) { return (window.CMPD || {})[slug]; };
  try { var j = JSON.parse(sessionStorage.getItem(KEY) || "null"); if (j && j.a && j.a.length <= 2) st = { s: j.s || "", a: j.a, n: j.n || {} }; } catch (e) {}
  st.n = st.n || {};
  var save = function () { try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  var nameOf = function (slug) { var d = get(slug); return d ? d[0] : st.n[slug] || slug; };

  function build() {
    bar = document.createElement("div"); bar.className = "cbar"; bar.id = "cbar"; bar.hidden = true; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "比較する商品");
    bar.innerHTML = '<div class="cbar-i"><ul class="cbar-l" id="cl"></ul><p class="cbar-s" id="cmsg" role="status" aria-live="polite"></p><button type="button" id="cgo" class="btn p"></button></div>';
    document.body.appendChild(bar);
    dlg = document.createElement("dialog"); dlg.className = "cdlg"; dlg.id = "cdlg"; dlg.setAttribute("aria-labelledby", "cdt");
    document.body.appendChild(dlg);
    dlg.addEventListener("click", function (e) { if (e.target == dlg || (e.target.closest && e.target.closest("[data-close]"))) dlg.close(); });
  }
  function sync() {
    if (!bar) build();
    var bs = document.querySelectorAll("button.cmpb"), i, b, on;
    for (i = 0; i < bs.length; i++) { b = bs[i]; on = st.a.indexOf(b.getAttribute("data-cmp")) >= 0; b.hidden = false; b.setAttribute("aria-pressed", on); b.textContent = on ? "比較中（外す）" : "比較に追加"; }
    document.getElementById("cl").innerHTML = st.a.map(function (s) { return "<li><span>" + esc(nameOf(s)) + '</span><button type="button" data-rm="' + s + '" aria-label="' + esc(nameOf(s)) + ' を比較から外す">×</button></li>'; }).join("");
    var go = document.getElementById("cgo");
    go.textContent = st.a.length == 2 ? "2品を比べる" : "あと1品";
    if (st.a.length == 2) go.removeAttribute("aria-disabled"); else go.setAttribute("aria-disabled", "true");
    document.getElementById("cmsg").textContent = note || (st.a.length == 1 ? "あと1品選ぶと比べられます。" : "");
    bar.hidden = !st.a.length && !note;
    // バーが最後の行や広告の説明を隠さないよう、バーの高さぶん下に余白を足す
    document.body.style.paddingBottom = bar.hidden ? "" : bar.offsetHeight + "px";
    document.documentElement.style.scrollPaddingBottom = bar.hidden ? "" : bar.offsetHeight + 8 + "px"; // キーボードで移動した先がバーの下に隠れないように
  }
  function say(t) { note = t; sync(); }
  // 表示中の一覧の系統。別の系統の商品は比べられないので、選択を外して知らせる
  function setSys(s) {
    if (st.a.length && st.s && s && st.s != s) { st = { s: s, a: [], n: {} }; save(); note = "系統が変わったため、比較の選択を外しました（別の系統の商品は比べられません）。"; }
    else if (!st.a.length) st.s = s;
  }
  function toggle(slug) {
    var i = st.a.indexOf(slug), d = get(slug);
    note = "";
    if (i >= 0) { st.a.splice(i, 1); delete st.n[slug]; }
    else if (st.a.length >= 2) { say("比べられるのは2品までです。入れ替えるには、どちらかを「×」で外してから追加してください。"); return; }
    else { if (d) { st.s = d[1]; st.n[slug] = d[0]; } st.a.push(slug); }
    save(); sync();
  }

  // ── 比較の表。同じ入数の箱があれば、いちばん小さい共通の入数で杯数を並べる
  function packs(d) { return d[3].length ? d[3].map(UI.packText).join("<br>") : "箱の情報は未確認"; }
  function table(A, B) {
    var common = 0, i, k, pa, pb, rows = [], ra = UI.ratio(A[3]), rb = UI.ratio(B[3]), cup = function (d, n) { for (var x = 0; x < d[3].length; x++) if (d[3][x][0] == n) return d[3][x][1]; return null; };
    var ns = A[3].map(function (p) { return p[0]; }).filter(function (n) { return cup(A, n) != null && cup(B, n) != null; }).sort(function (a, b) { return a - b; });
    if (ns.length) common = ns[0];
    var head = common
      ? '<p class="chead">' + common + '個入りで比べる</p><div class="cbig"><div><span>' + esc(A[0]) + "</span><b>" + cup(A, common) + "<small>杯</small></b>" + (ra ? "<em>" + UI.art(ra) + "1杯に" + ra + "個</em>" : "") + "</div><div><span>" + esc(B[0]) + "</span><b>" + cup(B, common) + "<small>杯</small></b>" + (rb ? "<em>" + UI.art(rb) + "1杯に" + rb + "個</em>" : "") + "</div></div>"
      : (A[3].length || B[3].length ? '<p class="chead">箱の入数が異なります</p><p class="csub">同じ入数の箱がないため、それぞれの箱の個数と杯数を並べています。</p>' : '<p class="chead">箱の個数・杯数は未確認です</p>');
    var rest = function (d) { var r = d[3].filter(function (p) { return p[0] != common; }); return r.length ? r.map(UI.packText).join("<br>") : (d[3].length ? "掲載なし" : "未確認"); };
    rows.push([A[1].slice(0, 2) == "dg" ? "種類" : "分類", A[2] || "未確認", B[2] || "未確認"]);
    if (common) rows.push([common + "個入りで作れる杯数", cup(A, common) + "杯", cup(B, common) + "杯"]);
    else if (A[3].length || B[3].length) rows.push(["箱の個数と杯数", packs(A), packs(B)]);
    if (A[3].length || B[3].length) rows.push(["1杯に使う個数", ra ? ra + "個" : "未確認", rb ? rb + "個" : "未確認"]);
    if (common && (A[3].length > 1 || B[3].length > 1)) rows.push(["ほかの箱", rest(A), rest(B)]);
    if (A[4].length || B[4].length) rows.push(["特徴", A[4].length ? esc(A[4].join("、")) : "該当の表示なし", B[4].length ? esc(B[4].join("、")) : "該当の表示なし"]);
    if (A[5] || B[5]) rows.push(["アレルギー表示", A[5] ? esc(A[5]) : "未確認", B[5] ? esc(B[5]) : "未確認"]);
    return head + '<table class="ctbl"><thead><tr><th scope="col"><span class="vh">項目</span></th><th scope="col">' + esc(A[0]) + '</th><th scope="col">' + esc(B[0]) + "</th></tr></thead><tbody>"
      + rows.map(function (r) { return "<tr" + (r[1] != r[2] ? ' class="df"' : "") + '><th scope="row">' + r[0] + (r[1] != r[2] ? '<span class="dfm">違い</span>' : "") + "</th><td>" + r[1] + "</td><td>" + r[2] + "</td></tr>"; }).join("") + "</tbody></table>";
  }
  function show() {
    var A = get(st.a[0]), B = get(st.a[1]);
    if (!A || !B) { say("この一覧にない商品が選ばれています。「×」で外して選び直してください。"); return; }
    dlg.innerHTML = '<div class="cdlg-i"><div class="cdlg-h"><h2 id="cdt">2品を比べる</h2><button type="button" data-close class="lk">閉じる</button></div>' + table(A, B)
      + '<p class="csub">未確認の項目は「ない」という意味ではありません。価格・在庫は掲載していません。</p><div class="cgo"><a class="btn" href="/c/' + st.a[0] + '/">' + esc(A[0]) + ' の詳細・購入先へ</a><a class="btn" href="/c/' + st.a[1] + '/">' + esc(B[0]) + " の詳細・購入先へ</a></div></div>";
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("button"); if (!b) return;
    if (b.classList.contains("cmpb")) toggle(b.getAttribute("data-cmp"));
    else if (b.hasAttribute("data-rm")) { toggle(b.getAttribute("data-rm")); var n = bar.hidden ? document.querySelector("button.cmpb") : document.getElementById("cgo"); if (n) n.focus(); }
    else if (b.id == "cgo") { if (st.a.length == 2) show(); else say("あと1品選ぶと比べられます。"); }
  });
  window.CMP = { sync: sync, setSys: setSys };
  // 一覧ページ（系統・機種）は読み込み時に1回そろえる。トップは ui/tool.js が描き直しのたびに呼ぶ
  if (window.CMPS) { setSys(window.CMPS); sync(); }
})();
