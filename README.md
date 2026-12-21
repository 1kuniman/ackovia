# ackovia.com（カプセル早見）

機種を選ぶと、その機種で使えるコーヒーカプセル・ポッドだけが分かる静的サイト。

- ビルド：`node build.mjs`（依存パッケージなし）→ `dist/`
- データ：`data.mjs`（出典と確認日つき。確認できていない項目は載せない）
- 設定：`site.config.json`（siteName / origin / amazonTag / gaId / contactUrl）
- Vercel：Build Command `node build.mjs`、Output Directory `dist`
- 見た目と画面の動き：`ui/`（build.mjs が読み込んで各ページに埋め込む。外部ファイルは増やさない）
  - `style.css`：配色・レイアウト（A案「ひと箱、何杯？」）
  - `core.js`：一覧の行・使えない系統の注意・杯数の計算。**ビルドとブラウザで同じ関数**を使う（静的な一覧とトップの描き直しを同じ表示にするため）
  - `tool.js`：トップの機種検索・絞り込み・並び替え　`compare.js`：2品比較　`detail.js`：商品詳細の「選んだ機種との関係」
  - `amz.js`：Amazonの商品画像の出し分け。画像は `<template>` に入れて出力し、**画面幅768px以上・取得から20時間以内**の時だけ表示する（767px以下は画像を読み込まない）
- 機種（マシン）の画像とAmazonへのリンク（トップの機種カード・機種ページ）
  - ASINは **ビルドのたびに** `scripts/fetch-images.mjs` が Creators API の SearchItems で検索し、`scripts/machine-match.mjs` の条件（商品名に機種名・旧名称・共有していない型番が含まれる、別の機種名を含まない、付属品・互換品でない、ブランドがネスレ系）に合うものだけを採用する。商品名は保存しない
  - 対象は販売中（status="now"）の機種だけ。**生産終了機（status="end"、10機種）は検索せず、画像も購入リンクも出さない**（一時ファイルに入っていてもビルドで除く。`scripts/check-machine-links.mjs` がビルド後に点検し、違反があればデプロイを止める）
  - マシン単体を優先し、なければカプセルとのセット商品（画面に「カプセルとのセット商品」と出す）。採用なしの機種は画像・リンクなし
  - 採用結果の確認：Actions の asin-candidates を mode=machines で手動実行（商品名なし）。判定のテストは `node scripts/machine-match.test.mjs`
  - 計測：既存の affiliate_click に `item=<機種slug>`（リンクの `data-mc` の値）、position は `machine-card`（トップ）/ `machine-page`（機種ページ）
- 広告の表記：各ページ上部の一文と、フッターの「広告について」（#ads）にまとめている。購入リンクの横には「広告」ラベルを付けない（「公式」ラベルは残す）

## 変えてはいけないもの（計測・広告）
- 広告リンクの `href`・`rel`・`target`・`data-rk` `data-slug` `data-ms` `data-alt` `data-amz`、祖先の `data-pos` `data-cs`、body の `data-pt`。計測（affiliate_click / alt_capsule_click）はこれらを読む
- 広告リンクは `<a>` のまま（`<button>` にしない）。比較・絞り込みのボタンでは広告イベントを出さない
- 一覧の行を変える時は `ui/core.js` の `row` だけを直す（build.mjs とトップの両方に反映される）

## ルール
- main に直接 push しない。`claude/YYYY-MM-DD-内容` ブランチで PR、マージはオーナー
- 推測でデータを埋めない。味の評価・順位・価格は載せない
- メーカーや販売店の画像を保存して載せない
