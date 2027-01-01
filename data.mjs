// カプセル早見 データ。確認日・出典は各系統の src を参照。推測で埋めた項目はない（未取得は null / 省略）。
export const CHECKED = "2026-12-13";
const R = "https://item.rakuten.co.jp/dolce-gusto/";
const NV = "https://www.nespresso.com/jp/ja/order/capsules/vertuo/";
const NO = "https://www.nespresso.com/jp/ja/order/capsules/original/";

export const SYSTEMS = {
  "dg-o": { name: "ドルチェ グスト オリジナル", unit: "カプセル", brand: "ネスカフェ ドルチェ グスト", shape: "cap", hint: "丸いプラスチックのカプセルを入れる機種",
    src: "ネスカフェ ドルチェ グスト公式 楽天市場店", srcUrl: R + "c/0000000128/", note: "スターバックスの一覧は2026年10月17日時点の取得分。季節限定品は入れ替わっている場合があります。" },
  "dg-n": { name: "ドルチェ グスト ネオ", unit: "紙製ポッド", brand: "ネスカフェ ドルチェ グスト", shape: "pod", hint: "平たい紙製ポッドを入れる機種",
    src: "ネスカフェ ドルチェ グスト公式 楽天市場店", srcUrl: R + "c/0000000125/", note: "" },
  "ne-o": { name: "ネスプレッソ オリジナル", unit: "カプセル", brand: "ネスプレッソ", shape: "cap", hint: "同じ大きさの小さなカプセルを入れる機種。最大19気圧の高圧抽出",
    src: "ネスプレッソ公式サイト", srcUrl: "https://www.nespresso.com/jp/ja/sitemap", note: "一覧は2026年10月21日時点の取得分。数量限定品は入れ替わっている場合があります。強さ・カップサイズなどの項目は未取得です。" },
  "ne-v": { name: "ネスプレッソ ヴァーチュオ", unit: "カプセル", brand: "ネスプレッソ", shape: "dome", hint: "周囲にバーコードがある、大きさが4種類のカプセルを入れる機種。回転させて抽出",
    src: "ネスプレッソ公式サイト", srcUrl: "https://www.nespresso.com/jp/ja/sitemap", note: "一覧は2026年10月21日時点の取得分。数量限定品は入れ替わっている場合があります。強さ・カップサイズなどの項目は未取得です。" },
};

// 系統どうしの互換。ok=false の根拠と、公式文面の取得状況を明記する。
export const INCOMPAT = [
  { a: "dg-o", b: "dg-n", text: "ネオは紙製ポッド専用で、オリジナル用カプセルは使えません。ネオ用ポッドもオリジナルの機種では使えません。", basis: "ネスレ日本のカプセル一覧は、従来のカプセルを見出しで「オリジナル専用カプセル」と表記しています。ネオで従来ポッドが使えない点は家電 Watch の製品レビューによります。ネオ側の公式文面は未取得です。", url: "https://kaden.watch.impress.co.jp/docs/column_review/kaden/2075644.html" },
  { a: "ne-o", b: "ne-v", text: "ヴァーチュオとオリジナルはカプセルの形が違います。ネスプレッソ公式 楽天市場店は、それぞれのシステムに合ったカプセルを使うよう案内しています。", basis: "ネスプレッソ公式 楽天市場店「２つのコーヒーシステムとは」。", url: "https://item.rakuten.co.jp/nespresso/c/0000000182" },
  { a: "dg-o", b: "ne-o", text: "ドルチェ グストとネスプレッソは別のブランド・別規格として販売されています。", basis: "相互に使えないことを述べた公式文面は未取得。", url: "" },
];

// [slug, 系統, 名前, 補足, 状態(now/end), 方式, 型番, 出典URL]
const DGS = "https://nestle.jp/home/brands/dolce-gusto/user-support/discontinued_models";
export const MACHINES = [
  ["genio-s-share", "dg-o", "ジェニオ エス シェア", "旧名称 ジェニオ エス スター", "now", "", "EF1058", R + "c/0000000112/"],
  ["genio-s-touch", "dg-o", "ジェニオ エス タッチ", "旧名称 ジェニオ エス", "now", "", "EF1058", R + "c/0000000011/"],
  ["genio-s-plus", "dg-o", "ジェニオ エス プラス", "", "now", "", "", R + "c/0000000098/"],
  ["genio-s-basic", "dg-o", "ジェニオ エス ベーシック", "", "now", "", "MD9784", R + "c/0000000111/"],
  ["mini-me-2", "dg-o", "ミニ ミー 2", "タンク800ml・最大15気圧・約2.0kg", "now", "オートストップ", "MD9787", R + "0012599300/"],
  ["genio-i", "dg-o", "ジェニオ アイ", "", "end", "オートストップ", "MD9747S", DGS],
  ["esperta", "dg-o", "エスペルタ", "", "end", "オートストップ", "MD9779", DGS],
  ["piccolo-xs", "dg-o", "ピッコロ XS", "", "end", "マニュアル", "MD9781", DGS],
  ["lumio", "dg-o", "ルミオ", "", "end", "オートストップ", "MD9777", DGS],
  ["piccolo-premium", "dg-o", "ピッコロ プレミアム", "", "end", "マニュアル", "MD9744", DGS],
  ["drop", "dg-o", "ドロップ", "", "end", "オートストップ", "MD9774", DGS],
  ["genio2-premium", "dg-o", "ジェニオ2 プレミアム", "", "end", "オートストップ", "MD9771", DGS],
  ["genio2", "dg-o", "ジェニオ2", "", "end", "オートストップ", "MD9771", DGS],
  ["genio", "dg-o", "ジェニオ", "", "end", "オートストップ", "", DGS],
  ["piccolo", "dg-o", "ピッコロ", "", "end", "マニュアル", "MD9744", DGS],
  ["neo-cafe", "dg-n", "ネオ カフェ", "タンク1,000ml・3つの抽出方式・約3.5kg", "now", "オートストップ", "", R + "0012625519/"],
  ["neo-cafe-share", "dg-n", "ネオ カフェ シェア", "", "now", "", "", R + "c/0000000126/"],
  ["inissia", "ne-o", "イニッシア", "", "now", "", "", "https://www.nespresso.com/jp/ja/order/machines/original/inissia-black-d"],
  ["essenza-mini", "ne-o", "エッセンサ ミニ", "", "now", "", "", "https://www.nespresso.com/jp/ja/order/machines/original/essenza-mini-m-white-d"],
  ["pixie-3", "ne-o", "ピクシー スリー", "", "now", "", "", "https://www.nespresso.com/jp/ja/order/machines/original/pixie-3-titan"],
  ["citiz-platinum", "ne-o", "シティズ プラチナム", "", "now", "", "", "https://www.nespresso.com/jp/ja/order/machines/original/citiz-platinum-titan-c"],
  ["lattissima-one-plus", "ne-o", "ラティシマ・ワン プラス", "ミルク対応", "now", "", "", "https://www.nespresso.com/jp/ja/order/machines/original/lattissima-one-plus-pw"],
  ["creatista-plus", "ne-o", "クレアティスタ・プラス", "", "now", "", "", "https://www.nespresso.com/jp/ja/order/machines/original/creatista-plus-steel"],
  ["creatista-pro", "ne-o", "クレアティスタ プロ", "", "now", "", "", "https://www.nespresso.com/jp/ja/order/machines/original/creatista-pro"],
  ["vertuo-up", "ne-v", "ヴァーチュオ アップ", "", "now", "", "", "https://www.nespresso.com/jp/ja/order/machines/vertuo/vertuo-up-ink-black"],
  ["vertuo-pop-plus", "ne-v", "ヴァーチュオ ポップ プラス", "", "now", "", "", "https://www.nespresso.com/jp/ja/order/machines/vertuo/vertuo-pop-plus-white-c"],
  ["vertuo-pop", "ne-v", "ヴァーチュオ ポップ", "", "now", "", "", "https://www.nespresso.com/jp/ja/order/machines/vertuo/vertuo-pop-l-black"],
  ["vertuo-creatista", "ne-v", "ヴァーチュオ クレアティスタ", "ミルク対応", "now", "", "", "https://www.nespresso.com/jp/ja/order/machines/vertuo/vertuo-creatista"],
  ["vertuo-lattissima", "ne-v", "ヴァーチュオ ラティシマ", "", "now", "", "", "https://www.nespresso.com/jp/ja/order/machines/vertuo/vertuo-lattissima-white"],
].map(([slug, sys, name, note, status, type, model, src]) => ({ slug, sys, name, note, status, type, model, src }));

// ドルチェ グスト: [slug, 系統, ブランド, 種別, 名前, 箱[[個数,杯数|null]], 属性, 公式店ID]
// g=1個の重さ(g) beans=生豆生産国 origin=原産国 al=アレルギー表示 ext=抽出の表記
const DG = [
  ["rich-blend", "dg-o", "N", "black", "リッチブレンド", [[16, 16], [30, 30], [60, 60]], { g: "7.2", beans: "ベトナム、ラオス、パプアニューギニア", origin: "ベトナム" }, "0012433549"],
  ["regular-blend", "dg-o", "N", "black", "レギュラーブレンド（ルンゴ）", [[16, 16], [30, 30], [60, 60]], { g: "6", beans: "コロンビア、ブラジル、他", origin: "ベトナム" }, "0012423698"],
  ["regular-blend-decaf", "dg-o", "N", "black", "レギュラーブレンド カフェインレス", [[16, 16]], { g: "6.5", beans: "コロンビア、ブラジル、他", origin: "スペイン", decaf: 1 }, "0012257899"],
  ["mocha-blend", "dg-o", "N", "black", "モカブレンド", [[16, 16], [30, 30], [60, 60]], { g: "6.4", beans: "コロンビア、エチオピア、他", origin: "ベトナム" }, "0012472738"],
  ["original-blend", "dg-o", "N", "black", "オリジナルブレンド", [[16, 16]], { g: "6.7", beans: "コロンビア、ブラジル", origin: "ベトナム" }, "0012468881"],
  ["roast-blend", "dg-o", "N", "black", "ロースト ブレンド（ルンゴ インテンソ）", [[16, 16]], { g: "8.5", beans: "ベトナム、ブラジル", origin: "イギリス" }, "0012239751"],
  ["espresso-intenso", "dg-o", "N", "black", "エスプレッソ インテンソ", [[16, 16]], { g: "5.5", beans: "ベトナム", origin: "ベトナム", ext: "1杯（50ml）当たりの表記あり" }, "0012371120"],
  ["morning-blend-xl", "dg-o", "N", "black", "モーニングブレンド XL", [[16, 16], [60, 60]], { g: "9.1", beans: "ブラジル、コロンビア、ホンジュラス", origin: "ベトナム" }, "0012506067"],
  ["miami-morning-blend", "dg-o", "N", "black", "マイアミ モーニングブレンド XL", [[18, 18]], { g: "6.5", beans: "ブラジル、ホンジュラス、他", origin: "イギリス" }, "0012573159"],
  ["new-york-morning-blend", "dg-o", "N", "black", "ニューヨーク モーニングブレンド XL", [[18, 18]], { g: "7.8", beans: "ブラジル、ベトナム", origin: "イギリス" }, "0012573164"],
  ["ice-coffee-blend", "dg-o", "N", "black", "アイスコーヒーブレンド", [[16, 16], [60, 60]], { g: "5.5", beans: "コロンビア、ブラジル、他", origin: "ベトナム", ice: 1 }, "0012352831"],
  ["ice-coffee-roast-xl", "dg-o", "N", "black", "アイスコーヒーロースト XL", [[16, 16]], { g: "9.1", beans: "ブラジル、コロンビア、ホンジュラス", origin: "ベトナム", ice: 1 }, "0012549315"],
  ["cafe-au-lait", "dg-o", "N", "milk", "カフェオレ", [[16, 16], [30, 30], [60, 60]], { g: "9", origin: "ベトナム", al: "乳" }, "0012488313"],
  ["cappuccino", "dg-o", "N", "milk", "カプチーノ", [[16, 8]], { g: "コーヒー5.8＋ミルク15.5", beans: "コロンビア、ブラジル、他", origin: "ベトナム", al: "乳", ext: "目安：ミルク200ml＋コーヒー40ml" }, "0012352797"],
  ["latte-macchiato", "dg-o", "N", "milk", "ラテマキアート", [[16, 8]], { g: "コーヒー5＋ミルク16.2", beans: "ブラジル、コロンビアほか", origin: "イギリス", al: "乳" }, "0012416309"],
  ["flat-white", "dg-o", "N", "milk", "フラットホワイト", [[16, 16]], { g: "10.7", origin: "ベトナム", al: "乳" }, "0012488324"],
  ["chococino", "dg-o", "N", "other", "チョコチーノ", [[16, 8]], { origin: "ドイツ", al: "乳・大豆", ext: "ミルク110ml＋ココア100ml。オートストップ型は目盛り3つずつ" }, "0012396397"],
  ["milk-tea", "dg-o", "N", "other", "ミルクティー", [[16, 16]], { g: "10.5", origin: "ベトナム", al: "乳" }, "0012534027"],
  ["kitkat", "dg-o", "N", "other", "キットカット", [[16, 16]], { g: "15", origin: "スペイン", al: "乳" }, "0012581101"],
  ["starbucks-house-blend", "dg-o", "S", "black", "ハウスブレンド", [[12, 12], [30, 30], [60, 60]], { g: "7.8", beans: "コロンビア、グアテマラ", origin: "ベトナム" }, "0012398619"],
  ["starbucks-light-note-blend", "dg-o", "S", "black", "ライトノートブレンド", [[12, 12]], { g: "7.8", beans: "コロンビア、ブラジル", origin: "ベトナム" }, "0012398626"],
  ["starbucks-pike-place-roast", "dg-o", "S", "black", "パイクプレイス ロースト", [[12, 12]], { g: "6", beans: "コロンビア、ブラジル", origin: "ベトナム" }, "0012451425"],
  ["starbucks-colombia", "dg-o", "S", "black", "コロンビア", [[12, 12]], { g: "5.1", beans: "コロンビア", origin: "イギリス" }, "0012511369"],
  ["starbucks-decaf-house-blend", "dg-o", "S", "black", "ディカフェ ハウス ブレンド", [[12, 12]], { g: "7.3", beans: "ブラジル、コロンビア", origin: "ベトナム", decaf: 1 }, "0012618085"],
  ["starbucks-iced-americano", "dg-o", "S", "black", "アイス アメリカーノ", [[12, 12]], { g: "5.1", beans: "コロンビア、ブラジル", origin: "ベトナム", ice: 1 }, "0012483856"],
  ["starbucks-caffe-latte", "dg-o", "S", "milk", "カフェ ラテ", [[12, 12], [60, 60]], { g: "9.2", origin: "ベトナム", al: "乳" }, "0012501445"],
  ["starbucks-cappuccino", "dg-o", "S", "milk", "カプチーノ", [[12, 6]], { g: "コーヒー5.1＋ミルク13.2", beans: "コロンビア、グアテマラ", origin: "ベトナム", al: "乳" }, "0012398765"],
  ["starbucks-latte-macchiato", "dg-o", "S", "milk", "ラテ マキアート", [[12, 6]], { g: "コーヒー5.1＋ミルク14.6", beans: "コロンビア、グアテマラ", origin: "ベトナム", al: "乳" }, "0012398614"],
  ["starbucks-caramel-macchiato", "dg-o", "S", "milk", "キャラメル マキアート", [[12, 6]], { g: "コーヒー5.1＋ミルク14.4", beans: "コロンビア、ブラジル", origin: "ベトナム", al: "乳" }, "0012511380"],
  ["starbucks-white-mocha", "dg-o", "S", "milk", "ホワイト モカ", [[12, 6]], { beans: "コロンビア、ブラジル", origin: "ドイツ", al: "乳" }, "0012535586"],
  ["starbucks-hazelnut-macchiato", "dg-o", "S", "milk", "ヘーゼルナッツ マキアート", [[12, 6]], { beans: "コロンビア、ブラジル", origin: "ドイツ", al: "乳" }, "0012614049"],
  ["starbucks-matcha-latte", "dg-o", "S", "milk", "抹茶ラテ", [[12, 6]], { g: "抹茶7.8＋ミルク14.7", origin: "ベトナム", al: "乳" }, "0012497454"],
  ["starbucks-pumpkin-spice-latte", "dg-o", "S", "milk", "パンプキン スパイス ラテ", [[12, 6]], { season: "秋限定" }, "0012577140"],
  ["neo-espresso", "dg-n", "N", "black", "エスプレッソ", [[12, 12]], { g: "5.1", beans: "ブラジル、ホンジュラス、ベトナム", origin: "スペイン" }, "0012577620"],
  ["neo-espresso-signature", "dg-n", "N", "black", "エスプレッソ シグニチュア", [[12, 12]], { g: "6.9", beans: "コロンビア、ブラジル", origin: "スペイン", ext: "高圧エスプレッソ抽出" }, "0013421600"],
  ["neo-lungo", "dg-n", "N", "black", "ルンゴ", [[12, 12]], { g: "5.3", beans: "ブラジル、ホンジュラス", origin: "スペイン" }, "0012610961"],
  ["neo-lungo-decaf", "dg-n", "N", "black", "ルンゴ カフェインレス", [[12, 12]], { g: "5.3", beans: "コロンビア、ベトナム、他", origin: "スペイン", decaf: 1 }, "0013217859"],
  ["neo-drip-style-aroma-blend", "dg-n", "N", "black", "ドリップスタイル アロマ ブレンド", [[12, 12]], { g: "6.5", beans: "ブラジル、ホンジュラス、他", origin: "スペイン", ext: "ドリップスタイル" }, "0012613860"],
  ["neo-americano-rich-blend", "dg-n", "N", "black", "アメリカーノ リッチブレンド", [[12, 12]], { g: "6.4", beans: "ブラジル、ベトナム", origin: "スペイン" }, "0013303160"],
  ["neo-americano-light-blend", "dg-n", "N", "black", "アメリカーノ ライト ブレンド", [[12, 12]], { g: "5.1", beans: "ブラジル、コロンビア", origin: "スペイン" }, "0012610963"],
  ["neo-starbucks-house-blend", "dg-n", "S", "black", "ハウス ブレンド", [[12, 12]], { g: "7.2", beans: "グアテマラ、コロンビア", origin: "スペイン" }, "0012610816"],
  ["neo-starbucks-breakfast-blend", "dg-n", "S", "black", "ブレックファースト ブレンド", [[12, 12]], { g: "7.7", beans: "コロンビア、グアテマラ", origin: "スペイン" }, "0012610834"],
  ["neo-starbucks-espresso-roast", "dg-n", "S", "black", "エスプレッソ ロースト", [[12, 12]], { g: "5.1", beans: "コロンビア、ブラジル", origin: "スペイン" }, "0012610815"],
  ["neo-starbucks-pike-place-roast", "dg-n", "S", "black", "パイクプレイス ロースト", [[12, 12]], { g: "7.1", beans: "コロンビア、ブラジル", origin: "スペイン", ext: "ドリップスタイル抽出" }, "0013421521"],
  ["neo-starbucks-iced-americano", "dg-n", "S", "black", "アイス アメリカーノ", [[12, 12]], { g: "5.1", beans: "コロンビア、ブラジル", origin: "スペイン", ice: 1 }, "0012610955"],
].map(([slug, sys, brand, kind, name, packs, o, id]) => ({ slug: "dolce-gusto-" + slug, sys, brand, kind, name, packs, ...o, src: R + id + "/" }));

// ネスプレッソ: "公式URLの末尾|名前|分類|属性(d=デカフェ,i=アイス向け,f=フレーバー,l=数量限定,m=ミルクレシピ向け,S=スターバックス,B=ブルーボトル)"
const NE = (sys, base, rows) => rows.trim().split("\n").map((r) => {
  const [id, name, cat, fl = ""] = r.trim().split("|");
  return { slug: (sys == "ne-v" ? "nespresso-vertuo-" : "nespresso-original-") + id.toLowerCase(), sys, brand: fl.includes("S") ? "S" : fl.includes("B") ? "B" : "N", kind: "black", name, cat,
    decaf: fl.includes("d") ? 1 : 0, ice: fl.includes("i") ? 1 : 0, flav: fl.includes("f") ? 1 : 0, milkuse: fl.includes("m") ? 1 : 0, season: fl.includes("l") ? "数量限定" : "", packs: [], src: base + id };
});
const NEV = NE("ne-v", NV, `
costa-rica|コスタリカ|コーヒー
arondio|アロンディオ|コーヒー
ethiopia|エチオピア|コーヒー
inizio|イニツィオ|コーヒー
fortado|フォルタード|コーヒー
fortado-decaffeinato|フォルタード デカフェ|コーヒー|d
intenso|インテンソ|コーヒー
stormio|ストーミオ|コーヒー
odacio|オダーチオ|コーヒー
melozio|メロツィオ|コーヒー
melozio-decaffeinato|メロツィオ デカフェ|コーヒー|d
colombia|コロンビア|コーヒー
half-caffeinato|ハーフ カフェナート|コーヒー
solelio|ソレリオ|コーヒー
mexico|メキシコ|コーヒー
diavolitto|ディアヴォリート|エスプレッソ
voltesso|ヴォルテッソ|エスプレッソ
altissio|アルティシオ|エスプレッソ
altissio-decaffeinato|アルティシオ デカフェ|エスプレッソ|d
iI-caffe|イル カフェ|エスプレッソ
double-espresso-scuro|ダブルエスプレッソ スクーロ|エスプレッソ
double-espresso-chiaro|ダブルエスプレッソ キアロ|エスプレッソ
double-espresso-dolce|ダブルエスプレッソ ドルチェ|エスプレッソ
orafio|オラーフィオ|エスプレッソ
sweet-vanilla|スイート バニラ|バリスタ クリエーションズ|f
roasted-hazelnut|ローステッド ヘーゼルナッツ|バリスタ クリエーションズ|f
rich-chocolate|リッチ チョコレート|バリスタ クリエーションズ|f
golden-caramel|ゴールデン キャラメル|バリスタ クリエーションズ|f
bianco-doppio|ビアンコ ドッピオ フォー ミルク|バリスタ クリエーションズ|m
bianco-forte|ビアンコ フォルテ フォー ミルク|バリスタ クリエーションズ|m
carafe-pour-over-style|カラフェ プアオーバー スタイル インテンス|クラフトブリュー
stormio-go|ストーミオ ゴー|コーヒー プラス
vivida|ヴィヴィダ|コーヒー プラス
ginseng-delight|ジンセン ディライト|コーヒー プラス
starbucks-pike-place-roast|パイクプレイス ロースト|スターバックス by ネスプレッソ|S
starbucks-caffe-verona|カフェ ベロナ|スターバックス by ネスプレッソ|S
starbucks-blonde-roast|ブロンド エスプレッソ ロースト|スターバックス by ネスプレッソ|S
starbucks-espresso-roast|エスプレッソ ロースト|スターバックス by ネスプレッソ|S
starbucks-colombia|コロンビア|スターバックス by ネスプレッソ|S
starbucks-sumatra|スマトラ|スターバックス by ネスプレッソ|Sl
bb-bold-blend|ブルーボトル ボールド ブレンド|ネスプレッソ ｜ ブルーボトルコーヒー|B
nola-style-blend|ノラ スタイル ブレンド|ネスプレッソ ｜ ブルーボトルコーヒー|B
togetherness-blend|トゥギャザネス ブレンド|サムラ オリジンズ by ザ・ウィークエンド
cinnamon-apple-crisp|シナモン アップル クリスプ|数量限定|fl
maple-pecan-vertuo|メープル ピーカン|数量限定|fl`);
const NEO = NE("ne-o", NO, `
ispirazione-italiano|リストレット|イスピラツィオーネ イタリアーナ
ispirazione-italiano-de|リストレット デカフェ|イスピラツィオーネ イタリアーナ|d
ispirazione-firenze|アルペジオ|イスピラツィオーネ イタリアーナ
ispirazione-firenze-de|アルペジオ デカフェ|イスピラツィオーネ イタリアーナ|d
arpeggio-extra|アルペジオ エクストラ|イスピラツィオーネ イタリアーナ
ispirazione-genova|リヴァント|イスピラツィオーネ イタリアーナ
ispirazione-napoli|ナポリ|イスピラツィオーネ イタリアーナ
ispirazione-palermo|カザール|イスピラツィオーネ イタリアーナ
ispirazione-roma|ローマ|イスピラツィオーネ イタリアーナ
ispirazione-venezia|ヴェネツィア|イスピラツィオーネ イタリアーナ
rio-de-janeiro-espresso|リオデジャネイロ エスプレッソ|ワールド エクスプロレーションズ
istanbul-espresso|イスタンブール エスプレッソ|ワールド エクスプロレーションズ
paris-espresso|パリス エスプレッソ|ワールド エクスプロレーションズ
lisbon-bica|リスボン ビカ|ワールド エクスプロレーションズ|l
tokyo-vivalto-lungo|トウキョウ ルンゴ|ワールド エクスプロレーションズ
vienna-linizio-lungo|ヴィエナ ルンゴ|ワールド エクスプロレーションズ
vienna-lungo-decaf|ヴィエナ ルンゴ デカフェ|ワールド エクスプロレーションズ|d
cape-town-envivo-lungo|ケープタウン ルンゴ|ワールド エクスプロレーションズ
stockholm-fortissio|ストックホルム ルンゴ|ワールド エクスプロレーションズ
buenos-aires-lungo|ブエノスアイレス ルンゴ|ワールド エクスプロレーションズ
shanghai-lungo|シャンハイ ルンゴ|ワールド エクスプロレーションズ
master-origins-ethiopia|エチオピア|マスター オリジンズ
master-origins-colombia|コロンビア|マスター オリジンズ
master-origins-india|インド|マスター オリジンズ
master-origins-indonesia|インドネシア|マスター オリジンズ
master-origins-nicaragua|ニカラグア|マスター オリジンズ
cosi|コズイー|オリジナル コレクション
volluto|ヴォリュート|オリジナル コレクション
volluto-decaffeinato|ヴォリュート デカフェ|オリジナル コレクション|d
capriccio|カプリチオ|オリジナル コレクション
corto-coffee-pod|コルト|バリスタ クリエーションズ
scuro-coffee-pod|スクーロ|バリスタ クリエーションズ
nocciola|ノッチョーラ|バリスタ クリエーションズ|f
caramello|カラメロ|バリスタ クリエーションズ|f
vaniglia|ヴァニリア|バリスタ クリエーションズ|f
cioccolatino|チョコラティーノ|バリスタ クリエーションズ|f
maple-pecan-original|メープル ピーカン|数量限定|fl
pumpkin-spice-cake|パンプキンスパイスケーキ|数量限定|fl
yuzu-vanilla|ユズ バニラ オーバー アイス|数量限定|fli
coconut-vanilla|ココナッツ バニラ フレーバー オーバー アイス|数量限定|fli`);

export const CAPSULES = [...DG, ...NEO, ...NEV];
