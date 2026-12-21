// 機種（マシン）のASINを、Creators API の SearchItems の結果から選ぶための判定（API呼び出しはしない）。
// 採用の条件（2026-12-22 の指示）：商品名に機種名（型番がある機種は型番も）が含まれるものだけ。一致しない・見つからない機種は採用しない。
// ・商品名は判定にだけ使い、保存しない（Amazonの商品情報は24時間を超えて保持しない）。
// ・マシン単体がなくカプセルとのセット商品だけが一致した時は、セット商品を採用し kind="set" とする。
import { SYSTEMS, MACHINES } from "../data.mjs";

// 検索語：ドルチェ グストは「ネスカフェ ドルチェ グスト <機種名>」、ネスプレッソは「ネスプレッソ <機種名>」
export const queryOf = (m) => `${SYSTEMS[m.sys].brand} ${m.name}`;

// 表記ゆれの吸収：全角半角（NFKC）、英字の大小、ひらがな→カタカナ、空白・中黒・ハイフン類
export const norm = (s) => String(s || "").normalize("NFKC").toLowerCase()
  .replace(/[\u3041-\u3096]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 96))
  .replace(/[\s・･·‧\-‐‑–—_/]/g, "");

// 付属品・互換品・中古などに使われる語。商品名に含まれていたら機種本体とは扱わない
const ACC = /互換|付属|ホルダー|収納|ラック|スタンド|カバー|ケース|トレイ|フィルター|パーツ|部品|交換用|洗浄|クリーナー|除石灰|デスケ|マット|シール|保護|ステッカー|スキン|説明書|中古|ジャンク|訳あり|リフィル|詰め替え/;
// 「カプセル式コーヒーメーカー」のように、機種本体の説明として使われる「カプセル」は除いてから判定する
const CAPSULE_KIND = /カプセル(式|型)?(の)?(コーヒー|エスプレッソ)?(マシン|メーカー)|カプセル式|ポッド式/g;
const CAPSULE = /カプセル|ポッド/;
// セット商品の語（機種本体＋カプセル）
const SET = /セット|付き|付|同梱|プレゼント|おまけ|\+|＋|&|＆/;
// ブランド（byLineInfo）。ネスレ・ネスカフェ・ネスプレッソと、ネスプレッソの機種を製造するメーカー
const BRAND = /ネスレ|nestl|ネスカフェ|nescaf|ドルチェ|dolce|ネスプレッソ|nespresso|デロンギ|delonghi|クラプス|krups|ブレビル|breville/i;

// 機種名が別の機種名の一部になっている場合（例：ジェニオ と ジェニオ2）、長い方の名前を含む商品名は短い方には採用しない
const longerNames = (m) => MACHINES.filter((x) => x !== m && norm(x.name) != norm(m.name) && norm(x.name).includes(norm(m.name))).map((x) => norm(x.name));

// 1件の検索結果を判定する。{ verdict: "machine" | "set" | "reject", reason }
export function judge(m, title, brand) {
  const t = norm(title), raw = String(title || "").normalize("NFKC");
  if (!t) return { verdict: "reject", reason: "商品名なし" };
  if (!t.includes(norm(m.name))) return { verdict: "reject", reason: "機種名を含まない" };
  if (m.model && !t.includes(norm(m.model))) return { verdict: "reject", reason: "型番を含まない" };
  const longer = longerNames(m).find((n) => t.includes(n));
  if (longer) return { verdict: "reject", reason: "別の機種名を含む" };
  if (!BRAND.test(norm(brand))) return { verdict: "reject", reason: brand ? "ブランドが対象外" : "ブランドの表示なし" };
  if (ACC.test(raw)) return { verdict: "reject", reason: "付属品・互換品などの語を含む" };
  const rest = raw.replace(CAPSULE_KIND, "");
  if (CAPSULE.test(rest)) return SET.test(rest) ? { verdict: "set", reason: "カプセルとのセット" } : { verdict: "reject", reason: "カプセル単体の可能性" };
  return { verdict: "machine", reason: m.model ? "機種名・型番が一致" : "機種名が一致" };
}

// 検索結果（検索順）から1件を選ぶ。マシン単体を優先し、なければセット商品。どちらもなければ null
export function pick(m, items) {
  const judged = items.map((it) => ({ asin: it.asin, ...judge(m, it.title, it.brand) }));
  const valid = (j) => /^[A-Z0-9]{10}$/.test(j.asin || "");
  const hit = judged.find((j) => valid(j) && j.verdict == "machine") || judged.find((j) => valid(j) && j.verdict == "set") || null;
  return { hit, judged };
}
