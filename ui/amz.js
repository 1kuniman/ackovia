// Amazonの商品画像。HTMLには template の中にだけ置き（通信しない）、
// 「画面幅768px以上」かつ「取得から20時間以内」の時だけ取り出して表示する。条件を外れたら要素ごと外す。
// __T__＝画像URLの取得時刻、__MAX__＝使ってよい時間（build.mjs が埋める）
(function () {
  var mq = window.matchMedia("(min-width:768px)");
  function ok() { return mq.matches && Date.now() - __T__ <= __MAX__; }
  window.amzSync = function () {
    var o = ok(), ts = document.querySelectorAll("template.amz-t"), i, t, n, has;
    for (i = 0; i < ts.length; i++) {
      t = ts[i]; n = t.nextElementSibling; has = !!(n && n.hasAttribute("data-amz"));
      if (o && !has) { t.parentNode.insertBefore(t.content.cloneNode(true), t.nextSibling); t.parentNode.classList.add("hasimg"); }
      else if (!o && has) { t.parentNode.removeChild(n); t.parentNode.classList.remove("hasimg"); }
    }
  };
  document.addEventListener("DOMContentLoaded", window.amzSync);
  if (mq.addEventListener) mq.addEventListener("change", window.amzSync); else mq.addListener(window.amzSync);
})();
