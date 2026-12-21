// トップの早見ツール。window.D（build.mjs が埋めるデータ）と UI（ui/core.js）を使う。
// 状態の区別：src = "none"（未選択）/ "hash"（リンクで指定）/ "pick"（この画面で選んだ）/ "saved"（前回の選択）
(function () {
  const D = window.D, UI = window.UI, esc = UI.esc, $ = (i) => document.getElementById(i);
  const X = { S: D.S, tag: D.tag, I: D.I, cnt: {} };
  D.C.forEach((c) => { X.cnt[c[1]] = (X.cnt[c[1]] || 0) + 1; });
  // 絞り込み（既存の8条件。選んだ条件すべてに一致＝AND）
  const F = [
    ["black", "ブラック", (c) => c[3] == "black" && c[9][2] == "0", "kind"], ["milk", "ミルク入り", (c) => c[3] == "milk", "kind"], ["other", "お茶・ココア", (c) => c[3] == "other", "kind"],
    ["decaf", "カフェインレス", (c) => c[9][0] == "1", "feat"], ["ice", "アイス向け", (c) => c[9][1] == "1", "feat"], ["flav", "フレーバー", (c) => c[9][2] == "1", "feat"],
    ["sb", "スターバックス", (c) => c[2] == "S", "brand"], ["big", "30個以上の箱あり", (c) => c[5].some((p) => p[0] >= 30), "pack"]];
  const G = [["kind", "種類"], ["feat", "飲み方・特徴"], ["brand", "ブランド"], ["pack", "入数"]];
  const fOf = (k) => F.find((f) => f[0] == k);
  let mi = -1, src = "none", open = true, br = "dg", mq = "", q = "", sort = "";
  const on = new Set();
  // 全角半角・英字の大小・空白・ひらがなカタカナの違いを吸収する
  const norm = (s) => String(s || "").normalize("NFKC").toLowerCase().replace(/[\u3041-\u3096]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 96)).replace(/[\s・･]/g, "");
  const sysOf = () => (mi < 0 ? "" : D.M[mi][1]);
  const saveM = () => { try { localStorage.setItem("m", D.M[mi][0]); } catch (e) {} };
  const saveUi = () => { try { sessionStorage.setItem("ui", JSON.stringify({ m: mi < 0 ? "" : D.M[mi][0], on: [...on], q: q, sort: sort })); } catch (e) {} };
  function pick(slug, how) {
    const i = slug ? D.M.findIndex((m) => m[0] == slug) : -1; if (i < 0) return false;
    const prev = sysOf(); mi = i; br = D.M[i][1].slice(0, 2); src = how; open = false; mq = "";
    if (prev && prev != sysOf()) { on.clear(); q = ""; sort = ""; }
    return true;
  }

  // ── 機種の欄
  function mbtn(m, i, withSys) {
    const sub = [withSys && D.S[m[1]].name, m[5] && "型番 " + m[5], m[3], m[4] == "end" && "販売終了"].filter(Boolean).join("・");
    return '<button type="button" data-i="' + i + '" aria-pressed="' + (i == mi) + '">' + esc(m[2]) + (sub ? "<small>" + esc(sub) + "</small>" : "") + "</button>";
  }
  function mres() {
    const el = $("mres"), k = norm(mq);
    if (k) { // 検索：販売終了モデルも対象。複数当たっても自動では選ばない
      const hit = []; D.M.forEach((m, i) => { if (norm(m[2] + " " + m[3] + " " + m[5]).indexOf(k) >= 0) hit.push(i); });
      el.innerHTML = '<p class="mhit" role="status">' + (hit.length ? "「" + esc(mq.trim()) + "」に一致：" + hit.length + "機種" + (hit.length > 1 ? "。お使いの機種を選んでください。" : "") : "「" + esc(mq.trim()) + '」に一致する機種はありません。別の言葉で探すか、<a href="/compat/">互換早見</a>で系統を確認してください。') + "</p>" + (hit.length ? '<div class="mach">' + hit.map((i) => mbtn(D.M[i], i, true)).join("") + "</div>" : "");
      return;
    }
    el.innerHTML = '<div class="seg" role="group" aria-label="ブランド">' + [["dg", "ドルチェ グスト"], ["ne", "ネスプレッソ"]].map((b) => '<button type="button" data-b="' + b[0] + '" aria-pressed="' + (br == b[0]) + '">' + b[1] + "</button>").join("") + "</div>"
      + Object.keys(D.S).filter((s) => s.slice(0, 2) == br).map((s) => {
        const now = [], old = []; D.M.forEach((m, i) => { if (m[1] == s) (m[4] == "now" ? now : old).push(mbtn(m, i)); });
        return '<div class="grp"><div class="grp-h"><span class="shape ' + D.S[s].shape + '" aria-hidden="true"></span>' + esc(D.S[s].name) + "（" + esc(D.S[s].hint) + '）</div><div class="mach">' + now.join("") + "</div>" + (old.length ? '<details class="old"' + (mi >= 0 && D.M[mi][1] == s && D.M[mi][4] == "end" ? " open" : "") + "><summary>販売終了モデル " + old.length + '機種</summary><div class="mach">' + old.join("") + "</div></details>" : "") + "</div>";
      }).join("");
  }
  function mbox() {
    const el = $("mbox");
    if (mi >= 0 && !open) {
      const m = D.M[mi], S = D.S[m[1]];
      el.className = "card mbox sel";
      el.innerHTML = '<div class="msel" data-pos="machine-card">' + (m[8] || "") + '<div class="msel-t"><span class="msel-l">' + (src == "saved" ? "前回選んだ機種" : src == "hash" ? "リンクで指定された機種" : "選んだ機種") + "</span><strong>" + (m[6] ? '<a href="' + m[6] + '" rel="nofollow sponsored" data-mc="' + m[0] + '">' + esc(m[2]) + "</a>" : esc(m[2])) + "</strong>" + (m[6] ? '<span class="msel-a">Amazonの商品ページ' + (m[7] == "set" ? "（カプセルとのセット商品）" : "") + "</span>" : "") + '<span class="msel-s"><span class="shape ' + S.shape + '" aria-hidden="true"></span>' + esc(S.name) + (m[4] == "end" ? "・販売終了モデル" : "") + '</span></div><button type="button" id="mchg" class="lk">変更</button></div>';
      if (window.amzSync) window.amzSync(); // 機種の画像（768px以上・20時間以内の時だけ）
      return;
    }
    el.className = "card mbox";
    el.innerHTML = '<div class="mpick"><h2>お使いの機種</h2><label class="fl" for="mq">機種名・型番で検索</label><input id="mq" type="search" autocomplete="off" enterkeyhint="search" placeholder="例：ジェニオ、EF1058" value="' + esc(mq) + '"><div id="mres"></div><p class="mhelp"><a href="/compat/">機種名がわからない（互換早見へ）</a></p>' + (mi >= 0 ? '<button type="button" id="mcan" class="lk">変更をやめる</button>' : "") + "</div>";
    mres();
  }

  // ── 絞り込みの欄（系統が変わった時だけ作り直す。押した時は中身だけ書き換えてフォーカスを保つ）
  function fbox() {
    const el = $("fbox"), s = sysOf();
    if (!s) { el.hidden = true; el.innerHTML = ""; return; }
    const all = D.C.filter((c) => c[1] == s);
    [...on].forEach((k) => { if (!all.some(fOf(k)[2])) on.delete(k); });
    el.hidden = false;
    el.innerHTML = '<h2 id="fh" tabindex="-1">絞り込み</h2><label class="fl" for="cq">カプセル名で検索</label><input id="cq" type="search" autocomplete="off" enterkeyhint="search" placeholder="例：カフェオレ" value="' + esc(q) + '"><p class="fhint">選んだ条件すべてに一致する商品を表示します。</p>'
      + G.map((g) => { const fs = F.filter((f) => f[3] == g[0] && all.some(f[2])); return fs.length ? '<div class="fg" role="group" aria-label="' + g[1] + '"><h3>' + g[1] + '</h3><div class="chips">' + fs.map((f) => '<button type="button" data-f="' + f[0] + '" aria-pressed="false"><span>' + f[1] + '</span><span class="cc"></span></button>').join("") + "</div></div>" : ""; }).join("")
      + '<p class="fmsg" id="fmsg" role="status" aria-live="polite"></p><button type="button" id="fsee" class="btn p fsee"></button>';
    // 並び替え。杯数が1つも分からない系統では杯数順を出さない
    const hasCups = all.some((c) => UI.maxCups(c[5]) != null);
    if (!hasCups && sort == "cups") sort = "";
    $("sort").innerHTML = '<option value="">掲載順</option><option value="name">商品名順</option>' + (hasCups ? '<option value="cups">1箱の最大杯数が多い順</option>' : "");
    $("sort").value = sort;
  }
  const match = (c, extra) => (!q || norm(UI.nameOf(c)).indexOf(norm(q)) >= 0) && F.every((f) => !(on.has(f[0]) || f[0] == extra) || f[2](c));

  // ── 結果
  function render() {
    const tb = $("tb"), act = $("act"), sn = $("sn"), sn2 = $("sn2"), no = $("no");
    if (mi < 0) {
      $("rt").textContent = "機種を選ぶと、使えるカプセルだけを表示します"; $("rc").textContent = "";
      tb.hidden = act.hidden = sn.hidden = no.hidden = true; $("rn").hidden = true;
      $("list").innerHTML = '<li class="empty">まず「お使いの機種」で機種を選んでください。機種名や型番でも探せます。</li>';
      if (window.CMP) window.CMP.sync(); return;
    }
    const m = D.M[mi], s = m[1], S = D.S[s], all = D.C.filter((c) => c[1] == s);
    let rows = all.filter((c) => match(c));
    if (sort == "name") rows = rows.slice().sort((a, b) => UI.nameOf(a).localeCompare(UI.nameOf(b), "ja"));
    else if (sort == "cups") rows = rows.map((c, i) => [c, i, UI.maxCups(c[5])]).sort((a, b) => (b[2] == null ? -1 : b[2]) - (a[2] == null ? -1 : a[2]) || a[1] - b[1]).map((x) => x[0]);
    // 販売終了モデルは「使える」と言い切らない（メーカー文面が未確認のため）
    $("rt").innerHTML = '<a href="/m/' + m[0] + '/">' + esc(m[2]) + "</a>" + (m[4] == "end" ? " と同じ系統（" + esc(S.name) + "）の" + S.unit : " で使える" + S.unit);
    $("rc").textContent = rows.length == all.length ? all.length + "種" : all.length + "種中" + rows.length + "種";
    tb.hidden = false; $("rn").hidden = false;
    const nsel = on.size + (q ? 1 : 0);
    $("fn").textContent = nsel ? "（" + nsel + "）" : "";
    act.hidden = !nsel;
    act.innerHTML = nsel ? '<span class="act-l">選択中の条件</span>' + [...on].map((k) => '<button type="button" data-x="' + k + '" aria-label="' + fOf(k)[1] + ' の条件を外す">' + fOf(k)[1] + '<span aria-hidden="true"> ×</span></button>').join("") + (q ? '<button type="button" data-x="@q" aria-label="検索語を消す">「' + esc(q) + '」<span aria-hidden="true"> ×</span></button>' : "") + '<button type="button" data-x="@all" class="lk">すべて解除</button>' : "";
    $("list").innerHTML = rows.length ? rows.map((c) => UI.row(c, X)).join("")
      : '<li class="empty">選んだ条件すべてに一致する商品はありません（機種は ' + esc(m[2]) + ' のままです）。<span class="empty-b">' + (q ? '<button type="button" data-x="@q">検索語だけ消す</button>' : "") + (on.size ? '<button type="button" data-x="@f">絞り込みを解除する</button>' : "") + "</span></li>";
    // 絞り込みボタンの状態。足すと0件になる条件は「0件」と出す（選択中のものは必ず外せる）
    document.querySelectorAll("#fbox [data-f]").forEach((b) => {
      const k = b.dataset.f, sel = on.has(k), n = sel ? 0 : all.filter((c) => match(c, k)).length;
      b.setAttribute("aria-pressed", sel); b.lastChild.textContent = sel ? "" : n ? n : "0件";
      if (!sel && !n) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled");
    });
    $("fsee").textContent = rows.length + "種を見る";
    sn.textContent = m[4] == "end" ? "販売終了モデルです。現行の" + (s == "dg-o" ? "オリジナル用" : "") + "カプセルが使える旨のメーカー文面は未確認です。取扱説明書とパッケージで確認してください。" : "";
    sn.hidden = !sn.textContent; sn2.textContent = S.note; sn2.hidden = !S.note;
    no.innerHTML = UI.noHtml(s, X, "この機種では使えないもの"); no.hidden = !no.innerHTML;
    if (window.amzSync) window.amzSync();
    if (window.CMP) { window.CMP.setSys(s); window.CMP.sync(); }
    saveUi();
  }
  function go() { mbox(); fbox(); render(); }
  function fpanel(o) { const f = $("fbox"), t = $("ftg"); f.classList.toggle("fopen", o); t.setAttribute("aria-expanded", o); }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("button"); if (!b || !b.closest("#finder")) return;
    if (b.dataset.b) { br = b.dataset.b; mres(); const n = document.querySelector('#mres [data-b="' + br + '"]'); if (n) n.focus(); }
    else if (b.dataset.i != null) { pick(D.M[+b.dataset.i][0], "pick"); try { history.replaceState(null, "", "#" + D.M[mi][0]); } catch (er) {} saveM(); go(); $("mchg").focus(); }
    else if (b.id == "mchg") { open = true; mbox(); $("mq").focus(); }
    else if (b.id == "mcan") { open = false; mbox(); $("mchg").focus(); }
    else if (b.dataset.f) {
      const k = b.dataset.f;
      if (b.getAttribute("aria-disabled") == "true") { $("fmsg").textContent = "「" + fOf(k)[1] + "」を足すと0件になります。いま選んでいる条件と同時に当てはまる商品がないためです。"; return; }
      on.has(k) ? on.delete(k) : on.add(k); $("fmsg").textContent = ""; render();
    }
    else if (b.dataset.x) {
      const k = b.dataset.x;
      if (k == "@q" || k == "@all") { q = ""; $("cq").value = ""; }
      if (k == "@f" || k == "@all") on.clear();
      if (k[0] != "@") on.delete(k);
      $("fmsg").textContent = ""; render();
      const n = $("act").querySelector("button") || $("sort"); n.focus();
    }
    else if (b.id == "ftg") { const o = !$("fbox").classList.contains("fopen"); fpanel(o); if (o) { $("fh").focus(); $("fbox").scrollIntoView({ block: "start" }); } }
    else if (b.id == "fsee") { fpanel(false); $("rt").focus(); $("res").scrollIntoView({ block: "start" }); }
  });
  document.addEventListener("input", (e) => {
    if (e.target.id == "mq") { mq = e.target.value; mres(); }
    else if (e.target.id == "cq") { q = e.target.value.trim(); render(); }
  });
  $("sort").addEventListener("change", (e) => { sort = e.target.value; render(); });

  // ── 起動。URLの #機種 を優先し、なければ前回の選択。どちらもなければ未選択のまま（先頭の機種を勝手に選ばない）
  let saved = ""; try { saved = localStorage.getItem("m") || ""; } catch (e) {}
  const h = location.hash.slice(1);
  if (!pick(h, h == saved ? "saved" : "hash")) pick(saved, "saved");
  // 詳細ページから「戻る」で帰ってきた時・再読み込みの時は、条件と並び順を元に戻す
  const nav = ((performance.getEntriesByType && performance.getEntriesByType("navigation")[0]) || {}).type;
  if (mi >= 0 && (nav == "back_forward" || nav == "reload")) {
    try { const u = JSON.parse(sessionStorage.getItem("ui") || "null"); if (u && u.m == D.M[mi][0]) { (u.on || []).forEach((k) => { if (fOf(k)) on.add(k); }); q = u.q || ""; sort = u.sort || ""; } } catch (e) {}
  }
  addEventListener("hashchange", () => { const x = location.hash.slice(1); if (x != (mi < 0 ? "" : D.M[mi][0]) && pick(x, "hash")) go(); });
  go();
})();
