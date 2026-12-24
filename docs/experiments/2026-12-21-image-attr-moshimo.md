# 2026-12-21 詳細頁の画像リンク計測・もしも豆ECの導線（判定の事前登録）

## 変更1：詳細頁の大きな画像リンクに data-pos="detail_image" / data-cs を付与
- 対象：詳細頁（index 45頁・noindex 85頁）の `pic(c, "pl", "detail_image")`。画像が出るのは Amazon 直リンクのある56頁だけ（Creators API画像がある時のみ）
- affiliate_click のパラメータ名・network・link_type（data-amz の有無で image/text）は変更なし
- 判定（2026-12-23）：2026-12-21 以降の affiliate_click で capsule_slug / position の (not set) が 0件か

## 変更2：もしもアフィリエイトの豆専門EC（極･馨・コーヒーソルジャ）
- 対象：index のドルチェ グスト詳細頁 45頁だけ。「買い方（純正品の出品状況）」節の末尾。テキストリンクのみ
- 計測：affiliate_click（network="moshimo"、link_kind="shop"、item="gokukaori"/"soldier"、link_type="text"、position="bean_shop"、page_type、capsule_slug）
- 開示：ブロック内の注記と /about/ の「広告について」
- 判定（2027-01-04ごろ、14日間）：network=moshimo の affiliate_click 件数を、対象45頁の表示回数と並べて見る。0件が続けば撤去か置き場所の変更を提案

## 反映
- reflectedAt：2026-12-21T08:53+09:00（PR #20 → deploy-mixhost #40）

## 途中の変更（判定に影響）
- UIリニューアル（A案、ブランチ claude/2026-12-21-ui-hitohako）で、豆の専門店ブロックの位置が変わる。「買い方」節の末尾 → 「公式に記載のある項目」の後の独立した欄（カプセルの購入先と離すため）。計測の値（network=moshimo / position=bean_shop / item）は同じ
- 画面の下の方へ移るため、クリック数は位置変更の前後で分けて見る。UIリニューアルの反映日時：2026-12-21T22:12+09:00（PR #21 のマージ 22:11 → deploy-mixhost #42、22:12 完了）
- 2026-12-22（ブランチ claude/2026-12-22-machine-img-ad-footer、マージ後に反映）：豆の専門店の見出しと、全頁の購入リンクの横にあった「広告」ラベルを外し、ページ上部の一文とフッターの「広告について」にまとめた。計測の値・リンクは同じ。ラベルの有無でクリック率が変わり得るので、この日の前後も分けて見る。反映日時：2026-12-22T23:32+09:00（PR #22 のマージ 23:31 → deploy-mixhost #46、23:32 完了）
