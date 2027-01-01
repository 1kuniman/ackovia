# 2027-01-02 販売終了4機種の型番を足す（判定の事前登録）

**目的は、検索の数字を上げることではなく、情報の抜けを埋めること。** 表示が少なく、効果は判定できない見込みなので、先にそう決めておく。

## 変更
data.mjs の型番の欄に、次の4件を入れた。

| 頁 | 型番 | 出典（ネスレ日本の公式ページ。2027-01-02 確認） |
|---|---|---|
| genio-i | MD9747S | 付属品ページ、ジェニオ アイのサポートページ（「型番はMD9747S」「マシンの底面にも記載」） |
| esperta | MD9779 | 付属品ページ、エスペルタの付属品の頁 |
| piccolo-xs | MD9781 | 付属品ページ、ピッコロ XS の取扱説明書 |
| lumio | MD9777 | 付属品ページ、ルミオの付属品の頁 |

- 付属品ページ：https://shop.nestle.jp/front/contents/machine/ndg/acc/ （4件とも掲載）
- サポートページ：https://nestle.jp/home/brands/dolce-gusto/user-support/genio_i
- 機種ごとの付属品の頁：https://shop.nestle.jp/front/contents/machine/ndg/parts/esperta/ 、https://shop.nestle.jp/front/contents/machine/ndg/parts/lumio/
- 取扱説明書：https://shop.nestle.jp/contents/pdf/brand/ndg/user-support/pdf/piccolo_xs.pdf
- 変わるところ：見出しの下の型番、description（og:description も同じ）の機種名の後ろの（型番）、トップの機種検索（変更前は「MD9777」と入れても見つからなかった）
- title・URL・sitemap・構造化データ・広告リンク・計測属性・広告表記は変えない。販売終了モデルなので購入リンクは足さない
- 「ジェニオ」の型番は、機種名と型番が1対1で書かれた公式の記載を確認していないので、空欄のままにする

## 反映前の値（Search Console の CSV。12/13〜12/31 の19日、クリック/表示/順位）
| 頁 | 値 |
|---|---|
| genio-i | 3/23/17.26 |
| esperta | 1/8/15.62 |
| piccolo-xs | 0/6/21.83 |
| lumio | 2/12/7.25 |
| 合計 | 6/49（1日2.6回。28日で約72回のペース） |

## 判定
- 境界日は本番反映日。前後どちらにも入れない。反映前28日と反映後28日の、表示・クリック・CTR・順位を比べる。反映前はデータが 12/13 からしかないので、表示とクリックは1日あたりに直す
- **数字は Search Console の CSV エクスポートだけを使う。画面の読み取り値は使わない**
- 次の順に見る

| 順 | 反映後28日の4頁の合計 | 読み方 |
|---|---|---|
| 1 | 表示34未満で、比べる16頁は同じ落ち方をしていない | description の型番だけを戻す。頁とトップの検索の型番は、正しい事実なので残す |
| 2 | 1に当てはまらず、表示100未満 | **判定不能**と書いて終える。延長はしない。今のペースなら、これになる見込み |
| 3 | 表示100以上 | CTR と順位を16頁と比べる。それでも「型番の効果」とは断定しない |

- 「同じ落ち方」＝16頁の1日あたりの表示も半分未満になっていること
- 34 は、事前登録した時のペース（28日で約68回）の半分。新しい値に合わせて動かさない
- CSV の検索語に4つの型番が出たかも見る。匿名化される検索語が多いので、出なくても「検索されていない」とは書かない

## ほかの判定への影響（比べる頁の登録）
- PR #26・PR #28 の比べる機種頁を、この4頁を外して **20頁から16頁**にする（12/13〜12/28 の値で 24/268 → 19/229）
- 12/13〜12/28 の CSV に表示がなかった1頁は **vertuo-pop**（Muse が第6回取得のページ別 CSV で確認、2027-01-02）。12/13〜12/31 の CSV では 0/2 で現れ、機種頁は29頁そろった。**あとから表示が出ても比較には入れない**
- 1/31 ごろの PR #28 の判定が終わるまで、残りの頁の title・description・本文は変えない
- PR #26 の title の比べ方（シェア・タッチ と プラス・ベーシック）には影響しない

### 内訳：29機種 − 13頁 ＝ 16頁
| 除く理由 | 頁数 | 頁 |
|---|---|---|
| PR #26 の対象（title・description と本文を変更） | 2 | genio-s-share、genio-s-touch |
| PR #26 の対象（本文に表を追加。title の比べる相手） | 2 | genio-s-plus、genio-s-basic |
| PR #28 の対象（本文に同じ型番の表を追加） | 4 | genio2-premium、genio2、piccolo-premium、piccolo |
| 今回の対象（型番を追加） | 4 | genio-i、esperta、piccolo-xs、lumio |
| 12/13〜12/28 の CSV に表示がなかった頁 | 1 | vertuo-pop |
| 合計 | 13 | |

比べる16頁：

| 系統 | 頁数 | 頁 |
|---|---|---|
| ドルチェ グスト オリジナル | 3 | mini-me-2、drop、genio |
| ドルチェ グスト ネオ | 2 | neo-cafe、neo-cafe-share |
| ネスプレッソ オリジナル | 7 | inissia、essenza-mini、pixie-3、citiz-platinum、lattissima-one-plus、creatista-plus、creatista-pro |
| ネスプレッソ ヴァーチュオ | 4 | vertuo-up、vertuo-pop-plus、vertuo-creatista、vertuo-lattissima |
| 合計 | 16 | |

- genio-s-plus と genio-s-basic は title を変えていないが、PR #26 で本文に表を足したので、ほかの機種頁とは比べない
- 16頁の 12/13〜12/31 の値は 27/341（機種頁の合計 68/993 から、除く13頁の 41/652 を引いた計算値。CSV の頁ごとの足し算では未確認）

## 反映
- reflectedAt：未記入（マージ後に書く）
