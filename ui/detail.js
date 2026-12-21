// 商品詳細：トップで選んだ機種（localStorage の "m"）と、この商品の系統の関係を、購入先より先に伝える。
// 未選択なら HTML に書いてある「対応機種を確認」のまま。window.FIT = { m: {機種slug: [名前, 系統, 販売終了なら1]}, s: {系統: [名前, 単位]} }
(function () {
  var el = document.getElementById("fit"), F = window.FIT, k = "";
  if (!el || !F) return;
  try { k = localStorage.getItem("m") || ""; } catch (e) {}
  var m = F.m[k]; if (!m) return;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var sys = el.getAttribute("data-sys"), S = F.s[sys], O = F.s[m[1]], n = "「" + esc(m[0]) + "」", chk = ' <a href="#machines">対応機種を確認</a>';
  if (m[1] != sys) { el.className = "fit is-no"; el.innerHTML = "<b>選んだ機種とは系統が一致しません。</b>" + n + "は" + esc(O[0]) + "の機種で、この" + S[1] + "は" + esc(S[0]) + '用です。<br><a href="/m/' + k + '/">' + esc(m[0]) + "で使える" + O[1] + 'を見る</a>　<a href="/">機種を選び直す</a>'; }
  else if (m[2]) { el.className = "fit is-warn"; el.innerHTML = "<b>メーカー文面未確認。</b>選んだ機種" + n + "は" + esc(S[0]) + "の販売終了モデルです。この" + S[1] + "が使える旨のメーカー文面は未確認です。取扱説明書とパッケージで確認してください。" + chk; }
  else { el.className = "fit is-ok"; el.innerHTML = "<b>系統が一致します。</b>選んだ機種" + n + "は" + esc(S[0]) + "の機種です。" + chk; }
})();
