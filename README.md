# ackovia.com（カプセル早見）

機種を選ぶと、その機種で使えるコーヒーカプセル・ポッドだけが分かる静的サイト。

- ビルド：`node build.mjs`（依存パッケージなし）→ `dist/`
- データ：`data.mjs`（出典と確認日つき。確認できていない項目は載せない）
- 設定：`site.config.json`（siteName / origin / amazonTag / gaId / contactUrl）
- Vercel：Build Command `node build.mjs`、Output Directory `dist`

## ルール
- main に直接 push しない。`claude/YYYY-MM-DD-内容` ブランチで PR、マージはオーナー
- 推測でデータを埋めない。味の評価・順位・価格は載せない
- メーカーや販売店の画像を保存して載せない
