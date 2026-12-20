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
- reflectedAt：未記入（マージ後のデプロイ日時を記入）
