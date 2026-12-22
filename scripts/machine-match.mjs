// 機種（マシン）のASINを、Creators API の SearchItems の結果から選ぶための判定（API呼び出しはしない）。
// 採用の条件（2026-12-22 の指示）：商品名に機種名（型番含む）が一致するものだけ。一致しない・見つからない機種は採用しない。
// ・商品名は判定にだけ使い、保存しない（Amazonの商品情報は24時間を超えて保持しない）。
// ・マシン単体がなくカプセルとのセット商品だけが一致した時は、セット商品を採用し kind="set" とする。
// 一致の考え方（data.mjs の値だけを使う。英語名などの別名は data.mjs にないので使わない）
// ・機種名：現在の名前と、note の「旧名称 ◯◯」。名前の直後にカタカナ・英字が続く場合は一致としない
//   （「ジェニオ エス スター」と「スターバックス」、「ピッコロ」と「ピッコロドルチェ」を区別するため）
// ・型番：他の機種と共有していない型番だけを一致の根拠にする（EF1058・MD9771・MD9744 は2機種で共有のため根拠にしない）
// ・商品名に別の機種の名前（旧名称を含む）があれば採用しない（例：ジェニオ に ジェニオ エス、ピッコロ に ピッコロ プレミアム）
import { SYSTEMS, MACHINES } from "../data.mjs";

// 購入リンク（Amazonの商品ページ）を付ける機種は販売中（status="now"）だけ。
// 生産終了機（status="end"）は検索もせず、画像・リンクとも出さない（2026-12-22 の検証条件）
export const linkable = (m) => !!m && m.status == "now";
export const searchTargets = () => MACHINES.filter(linkable);
// 一時ファイル（.cache/amazon.json）の machines を、ページに使える形にする。生産終了機・未知のslug・形式が不正なものは除く
export function usableMachines(map) {
  const out = {};
  for (const [slug, v] of Object.entries(map || {})) {
    const m = MACHINES.find((x) => x.slug == slug);
    if (linkable(m) && Array.isArray(v) && /^[A-Z0-9]{10}$/.test(v[0] || "") && (v[1] == "machine" || v[1] == "set")) out[slug] = { asin: v[0], kind: v[1] };
  }
  return out;
}

// 検索語：ドルチェ グストは「ネスカフェ ドルチェ グスト <機種名>」、ネスプレッソは「ネスプレッソ <機種名>」
export const queryOf = (m) => `${SYSTEMS[m.sys].brand} ${m.name}`;

// 表記ゆれの吸収：全角半角（NFKC）、英字の大小、ひらがな→カタカナ。記号・括弧・中黒は区切り（空白）にする
const spaced = (s) => " " + String(s || "").normalize("NFKC").toLowerCase()
  .replace(/[\u3041-\u3096]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 96))
  .replace(/[・･·‧\-‐‑–—_/()（）「」『』【】〈〉《》<>\[\]{}|,、。:;!?"'`~*#@^=％%]/g, " ")
  .replace(/\s+/g, " ") + " ";
export const norm = (s) => spaced(s).replace(/\s/g, "");
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// 名前 → 正規表現。語の間の空白はあってもなくてもよい。直後にカタカナ・英字が続かないこと
const nameRe = (name) => new RegExp(spaced(name).trim().split(" ").map(reEsc).join("\\s*") + "(?![ァ-ヴーa-z])");
// 旧名称はさらに厳しく、空白をはさんで英単語が続く場合も一致としない（「ジェニオ エス Basic」「ジェニオ エス Plus」は別の機種のため）
const oldRe = (name) => new RegExp(nameRe(name).source + "(?!\\s[a-z])");
const namesOf = (m) => { const o = (m.note || "").match(/旧名称\s*(.+)/); return [m.name, ...(o ? [o[1].trim()] : [])]; };
const sharedModel = (m) => MACHINES.some((x) => x !== m && x.model && m.model && norm(x.model) == norm(m.model));

// 付属品・互換品・中古などに使われる語。商品名に含まれていたら機種本体とは扱わない
// （「ラック」「マット」は色名「ピアノブラック」「マットブラック」に含まれるため使わない）
const ACC = /互換|付属|ホルダー|収納|スタンド|カバー|ケース|トレイ|フィルター|パーツ|部品|交換用|洗浄|クリーナー|除石灰|デスケ|シール|保護|ステッカー|スキン|説明書|中古|ジャンク|訳あり|リフィル|詰め替え/;
// 「カプセル式コーヒーメーカー」のように、機種本体の説明として使われる「カプセル」は除いてから判定する
const CAPSULE_KIND = /カプセル(式|型)?(の)?(コーヒー|エスプレッソ)?(マシン|メーカー)|カプセル式|ポッド式/g;
const CAPSULE = /カプセル|ポッド/;
// セット商品の語（機種本体＋カプセル）
const SET = /セット|付き|付|同梱|プレゼント|おまけ|\+|＋|&|＆/;
// カプセル以外の商品との組み合わせ（例：【セット買い】マシン & ミルク泡立て器）
const BUNDLE = /セット買い|\+|＋|&|＆/;
// ブランド（byLineInfo）。ネスレ・ネスカフェ・ネスプレッソと、ネスプレッソの機種を製造するメーカー
const BRAND = /ネスレ|nestl|ネスカフェ|nescaf|ドルチェ|dolce|ネスプレッソ|nespresso|デロンギ|delonghi|クラプス|krups|ブレビル|breville/i;

// 1件の検索結果を判定する。{ verdict: "machine" | "set" | "reject", reason, by: "name" | "oldname" | "model" }
export function judge(m, title, brand) {
  const sp = spaced(title), t = norm(title), raw = String(title || "").normalize("NFKC");
  if (!t) return { verdict: "reject", reason: "商品名なし" };
  const [cur, ...old] = namesOf(m);
  const by = nameRe(cur).test(sp) ? "name" : old.some((n) => oldRe(n).test(sp)) ? "oldname" : m.model && !sharedModel(m) && t.includes(norm(m.model)) ? "model" : "";
  if (!by) return { verdict: "reject", reason: "機種名を含まない" };
  // 別の機種の名前。ただし対象の機種名の一部になっている名前（例：ジェニオ エス タッチ の中の ジェニオ）は数えない
  const mine = namesOf(m).map(norm);
  const other = MACHINES.filter((x) => x !== m).flatMap(namesOf).find((n) => !mine.some((x) => x.includes(norm(n))) && nameRe(n).test(sp));
  if (other) return { verdict: "reject", reason: "別の機種名を含む" };
  if (!BRAND.test(norm(brand))) return { verdict: "reject", reason: brand ? "ブランドが対象外" : "ブランドの表示なし" };
  const acc = raw.match(ACC);
  if (acc) return { verdict: "reject", reason: `付属品・互換品などの語（${acc[0]}）` };
  const rest = raw.replace(CAPSULE_KIND, "");
  const how = by == "name" ? (m.model && t.includes(norm(m.model)) ? "機種名・型番が一致" : "機種名が一致") : by == "oldname" ? "旧名称が一致" : "型番が一致";
  if (CAPSULE.test(rest)) return SET.test(rest) ? { verdict: "set", reason: `${how}・カプセルとのセット`, by } : { verdict: "reject", reason: "カプセル単体の可能性" };
  if (BUNDLE.test(rest)) return { verdict: "reject", reason: "他の商品との組み合わせ" };
  return { verdict: "machine", reason: how, by };
}

// 検索結果（検索順）から1件を選ぶ。マシン単体を優先し、なければセット商品。
// 同じ種類の中では、現在の機種名で一致したもの → 型番 → 旧名称 の順。同順位は検索順。どれもなければ null
export function pick(m, items) {
  const judged = items.map((it) => ({ asin: it.asin, ...judge(m, it.title, it.brand) }));
  const ok = judged.filter((j) => /^[A-Z0-9]{10}$/.test(j.asin || "") && j.verdict != "reject");
  const rank = (j) => (j.verdict == "machine" ? 0 : 10) + { name: 0, model: 1, oldname: 2 }[j.by];
  const hit = ok.length ? ok.reduce((a, b) => (rank(b) < rank(a) ? b : a)) : null;
  return { hit, judged };
}
