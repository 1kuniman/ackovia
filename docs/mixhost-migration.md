# mixhost 運用メモ（カプセル早見 / ackovia.com）

2026-12-14 にVercelからmixhostへ移行済み。この文書は移行後の運用手順。
（移行前の手順書はFTPS前提だったが、mixhostが暗黙FTPS〈990番〉を受け付けないため、rsync over SSHに切り替えた。PR #4）

## 配置の仕組み
- `.github/workflows/deploy-mixhost.yml`
  - 起動：mainへのpush／6時間ごと（cron `23 */6 * * *`、UTC）／手動（Run workflow）
  - 手順：商品画像URLの取得（失敗しても続行）→ `node build.mjs` → `dist/` を rsync over SSH で `public_html/ackovia.com` へ
  - 配置先に目印 `.ackovia-site`（中身 `capsule-hayami`）がある時だけ、古いファイルを削除（`--delete`）。目印がなければ上書きのみ
  - `.well-known/` と `cgi-bin/` は削除対象外（証明書の自動更新を壊さないため）
- `.htaccess`・`404.html`・目印ファイルは build.mjs が生成する。サーバー上で直接編集しない（次の配置で上書きされる）

## Secrets（オーナーが登録。Claude・Museには送らない）
GitHub → 1kuniman/ackovia → Settings → Secrets and variables → Actions

| 名前 | 内容 |
|---|---|
| SSH_HOST | mixhostのサーバー名 |
| SSH_USER | cPanelユーザー名 |
| SSH_PRIVATE_KEY | 上記ユーザーのSSH秘密鍵（パスフレーズなし） |
| CREATORS_API_CREDENTIAL_ID / CREATORS_API_CREDENTIAL_SECRET | 商品画像用。未登録・失敗時は画像なしで配置 |

注意：SSH鍵はcPanelアカウント全体（同居する5サイトすべて）に届く。鍵が漏れた場合の被害は1サイトに限られない。疑わしい時はcPanelの「SSHアクセス」で鍵を無効化し、作り直してSecretを差し替える。
リポジトリはPublic。Secretsの値はログに出ないが、ワークフローの内容は誰でも読める。

## 定期実行の確認
- GitHubの定期実行は遅延・スキップがある。Actions → deploy-mixhost で、event が `schedule` の実行が6時間おきに並んでいるかを見る
- 画像URLは取得から20時間を超えると、ページ側のJSが自動で外す（規約の24時間制限の保険）。定期実行が止まっても規約違反にはならないが、画像が出ない時間が生じる
- 長く止まる場合は cron の分を変えて再登録する（PR #9 で 17→23 に変更した実績あり）

## 障害時
- 表示が壊れた：直前のコミットを revert するPR → マージで再配置
- 配置が失敗する：Actionsのログを確認。SSH接続エラーなら鍵・ホスト名、rsyncエラーなら容量・権限
- サーバー自体の障害：VercelはDNSを戻せば復旧できる状態で当面残している（A `@` → 216.198.79.1、`www` → Vercel指定のCNAME）。Vercel側の整理後はこの手段はなくなる

## 確認項目（変更を本番に出した後）
- [ ] https://ackovia.com/ が表示され、機種切替・絞り込みが動く
- [ ] 「Amazonで探す／見る」のURLに `tag=ackovia-22`
- [ ] http・www・存在しないURLの扱い（https://ackovia.com/… への301、404ページ）
- [ ] `/sitemap.xml` `/robots.txt`
- [ ] GA4リアルタイムにアクセスが出る（測定ID G-WB16GS5TET）

## 画像実装（Creators API）
- `asins.json`：slug → ASIN。人が確認したものだけ入れる
- ASIN候補：Actions → asin-candidates → Run workflow。結果は実行ページの Artifacts（保持1日）。実行ログにもエラーの種類ごとの件数を出す
- 価格は表示しない（初版の方針）

### ASINの選定ルール（2026-12-16 オーナー決定）
- 対象：メーカー純正の単品のみ。セット品・詰め合わせ・互換品は除外
- 個数：16個入り（スターバックスは12個入り）を優先。16個の純正単品がない場合は、30個入りの純正単品を採用してよい
- 対応機種が曖昧なもの（オリジナル用かネオ用か確認できない等）は登録しない。確認できるまで検索リンクのまま。誤購入を防ぐため
- 純正単品が見つからない商品は検索リンクのまま
- 保留中（2026-12-16時点）
  - dolce-gusto-starbucks-iced-americano：候補 B09VPG9GGB。オリジナル用と確認できたら登録
  - dolce-gusto-neo-espresso / dolce-gusto-neo-espresso-signature / dolce-gusto-neo-americano-rich-blend：純正単品が確認できたら登録
