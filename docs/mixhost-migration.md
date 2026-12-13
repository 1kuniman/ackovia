# mixhost 移行手順書（カプセル早見 / ackovia.com）

作成 2026-12-14。mixhostの管理画面（cPanel）の文言はClaude側で確認できていないため、「未確認」と書いた箇所は画面を見て読み替えてください。

## 全体の流れ
1. mixhost契約（オーナー）
2. mixhostにドメイン追加・専用FTPアカウント作成
3. GitHub Secrets 登録 → Actionsで配置
4. DNS切替前の確認（hostsファイル）
5. TTL短縮 → Aレコード切替 → SSL発行 → 切替後の確認
6. Vercelは当面残す（戻し先）

アクセスがほぼない今のうちに切り替えるのが安全です（切替直後、証明書が出るまでHTTPSで警告が出る時間があり得るため。下記5参照）。

## 1. デプロイ方式
- `.github/workflows/deploy-mixhost.yml`：mainへのpush・6時間ごと・手動で起動。`node build.mjs` → `dist/` をFTPS（lftp）でmixhostへ配置。
- FTPのSecretsが未登録の間は何もせず成功で終わる。
- 配置先にこのサイトの目印（`.ackovia-site`）がある時だけ、古いファイルを削除する。目印がなければ上書きのみ（配置先を間違えても他サイトのファイルを消さないため）。
- `.htaccess` と `404.html` は build.mjs が生成する。

### Secrets（オーナーが登録。Claude・Museには送らない）
GitHub → 1kuniman/ackovia → Settings → Secrets and variables → Actions → New repository secret

| 名前 | 内容 |
|---|---|
| FTP_HOST | mixhostのFTPサーバー名（契約後の案内メール／cPanelに記載。未確認） |
| FTP_USER | このサイト専用のFTPアカウント名 |
| FTP_PASSWORD | そのパスワード |
| FTP_DIR | 任意。専用FTPアカウントの直下が公開フォルダなら登録不要 |
| CREATORS_API_…（画像実装時に追加） | 名前は実装PRで確定して案内する |

FTPアカウントは**cPanelのメインアカウントを使わず、ackovia.com の公開フォルダだけに入れる専用アカウント**を作る（漏れた時の被害を1サイトに限定するため）。

注意：リポジトリはPublic。Secretsの値はログに出ないが、ワークフローのファイル自体は誰でも読める。

## 2. mixhost側の設定（契約後）
1. cPanel →「ドメイン」→ `ackovia.com` を追加。公開フォルダ（ドキュメントルート）の場所を控える。
2. cPanel →「FTPアカウント」→ 新規作成。ディレクトリに1の公開フォルダを指定。
3. サーバーのIPアドレスを控える（cPanelの「サーバー情報」等。未確認）。
4. 上のSecretsを登録 → GitHubの Actions → deploy-mixhost → Run workflow。
5. cPanelのファイルマネージャーで、公開フォルダに `index.html` `.htaccess` `404.html` `m/` `c/` があるか確認。

## 3. DNS切替前の確認
`.htaccess` が ackovia.com 以外のホスト名を ackovia.com へ転送するため、mixhostの仮URLやIP直打ちでは確認できない。PCのhostsファイルで確認する。
- Windows：`C:\Windows\System32\drivers\etc\hosts` に `<mixhostのIP> ackovia.com` を1行追加（管理者権限）
- ブラウザで http://ackovia.com/ を開く。この時点では証明書がないため、https側は警告が出る（想定どおり）。表示と `/m/genio-s-basic/`、存在しないURLで404ページが出ることを確認。
- **確認後、hostsの行を必ず消す。**

## 4. DNS切替（お名前.com）
現在：A `@` → 216.198.79.1（Vercel）、CNAME `www` → Vercel指定値、TTL 3600。
1. 前日まで：A と CNAME のTTLを 300 に下げる（値は変えない）。1時間以上待つ。
2. 切替：A `@` を mixhostのIPに変更。`www` はCNAMEを削除し、A `www` → mixhostのIP を追加（mixhostが別の指定をしている場合はそれに従う。未確認）。
3. 戻す時のために、変更前の値（上の「現在」）を残しておく。

## 5. SSL
- cPanelの AutoSSL（無料SSL）は、DNSがmixhostを向いてから発行される想定（mixhostで事前発行できるかは未確認）。
- 切替直後〜発行まで、https://ackovia.com/ で証明書警告が出る可能性がある。cPanel →「SSL/TLS ステータス」で ackovia.com と www を選び「AutoSSLを実行」。
- 30分たっても発行されなければ、DNSを戻す（下記7）。

## 6. 切替後の確認（Claudeがブラウザで実施、オーナーは管理画面）
- [ ] https://ackovia.com/ が警告なしで表示される
- [ ] http://ackovia.com/ と https://www.ackovia.com/about/ が https://ackovia.com/… に301転送される
- [ ] 機種切替・絞り込みが動く、`/m/genio-s-basic/` `/c/dolce-gusto-rich-blend/` `/compat/` `/about/` が表示される
- [ ] 存在しないURLで404ページが出る（HTTPステータス404）
- [ ] 「Amazonで探す」のURLに `tag=ackovia-22` が付いている
- [ ] `/sitemap.xml` `/robots.txt` が表示され、中身のURLが https://ackovia.com になっている
- [ ] ネスプレッソの個別ページに noindex がある
- [ ] GA4：測定IDを設定済みの場合のみ、リアルタイムに自分のアクセスが出る（現在 gaId は未設定）
- [ ] Search Console：登録済みの場合、URL検査でトップが取得できる
- [ ] GitHub Actions の定期実行が成功している（翌日に履歴を確認）

## 7. 復旧（問題が出た時）
- お名前.comで A `@` を 216.198.79.1 に、`www` を元のCNAMEに戻す。TTL 300なら数分で戻る。
- Vercelのプロジェクトとドメイン設定は消さずに残す。mainへのpushでVercel側も引き続き更新される。
- 2〜4週間問題がなければ、VercelからドメインとプロジェクトをOFFにする（Hobbyの商用不可への対応として、最終的には外す）。

## 8. 画像実装の段取り（Creators APIが使える場合）
前提：価格は初版では出さない。永続保存はASINのみ。
1. PR-A（データ）：data.mjs にASIN欄を追加。ASINはオーナーの確認か、API（SearchItems）の結果をオーナーが承認したものだけ入れる。ASIN確定分のリンクを商品ページ直行に変更。
2. PR-B（取得）：ビルド時にGetItemsで画像URLを取得。認証情報はActionsのSecretsから環境変数で渡す。取得失敗時は画像なしでビルドを通す。取得結果はリポジトリに保存しない。
3. PR-C（表示）：画像つきカード。比率維持、切り抜きなし。取得時刻をHTMLに埋め、20時間超で画像を外すJS。
4. 実装前にClaudeが確認すること：認証方式とエンドポイント、画像を返すリソース名、リクエスト上限（6時間ごと×約45〜130商品が収まるか）。いずれも未確認。
5. API不可の場合：PR-A〜Cは出さず、文字のみ継続。
