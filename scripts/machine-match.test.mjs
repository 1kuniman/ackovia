// machine-match.mjs の判定テスト（node scripts/machine-match.test.mjs）。
// 商品名は実在の出品を写したものではなく、判定の境界を確かめるために作った文字列。
import { judge, pick, queryOf, searchTargets, usableMachines } from "./machine-match.mjs";
import { MACHINES } from "../data.mjs";
const M = (s) => MACHINES.find((m) => m.slug == s);
const N = "ネスレ";
const cases = [
  // [機種, 商品名, ブランド, 期待する判定]
  ["genio-s-basic", "ネスカフェ ドルチェ グスト ジェニオ エス ベーシック ホワイト", N, "machine"],
  ["genio-s-basic", "ドルチェ グスト ジェニオ エス ベーシック カプセル式コーヒーメーカー MD9784", "Nestlé", "machine"],
  ["genio-s-basic", "ドルチェグスト MD9784 本体", N, "machine"], // 共有していない型番だけでも一致
  ["genio-s-touch", "ドルチェグスト EF1058 本体", N, "reject"], // EF1058 は シェア と共有のため型番だけでは一致にしない
  ["genio-s-touch", "ドルチェ グスト ジェニオ エス タッチ グレー カプセル付き スターターセット", N, "set"],
  ["genio-s-touch", "ドルチェ グスト 「ジェニオ エス」 800ml グレー", N, "machine"], // 旧名称
  ["genio-s-touch", "ドルチェ グスト ジェニオ エス Basic ホワイト カプセル付き", N, "reject"], // 旧名称の直後に英単語
  ["genio-s-share", "ドルチェ グスト ジェニオ エス スターバックス 体験セット カプセル付き", N, "reject"], // 旧名称「ジェニオ エス スター」と「スターバックス」
  ["genio-s-share", "【セット買い】ジェニオ エス シェア ＋ ジェニオ エス プラス カプセル付き", N, "reject"], // 2機種
  ["genio", "ドルチェ グスト 「ジェニオ エス」 800ml", N, "reject"], // 別の機種の旧名称を含む
  ["genio", "ドルチェ グスト ジェニオ2 プレミアム MD9771", N, "reject"],
  ["piccolo", "ドルチェグスト 本体 Piccolo(ピッコロ)プレミアム レッド MD9744-PR", N, "reject"], // 括弧をはさんでも別機種名
  ["piccolo-premium", "ドルチェグスト 本体 Piccolo(ピッコロ)プレミアム レッド MD9744-PR", N, "machine"],
  ["piccolo", "ピッコロドルチェ 洋菓子 10個", "菓子店", "reject"], // 名前の直後にカタカナ
  ["mini-me-2", "ドルチェグスト ミニミー2 マットブラック バラエティセット カプセル付き", N, "set"], // 「マット」「ブラック」は色名
  ["lattissima-one-plus", "ネスプレッソ カプセル式コーヒーメーカー ラティシマ・ワン プラス シャドーブラック", "Nespresso", "machine"],
  ["vertuo-pop", "ネスプレッソ ヴァーチュオ ポップ プラス シルバー", "Nespresso", "reject"],
  ["vertuo-pop", "【セット買い】ネスプレッソ ヴァーチュオ ポップ ライラック & ミルク泡立て器", "Nespresso", "reject"], // カプセル以外との組み合わせ
  ["vertuo-pop", "ネスプレッソ ヴァーチュオ ポップ ライラック", "Nespresso", "machine"],
  ["neo-cafe", "ドルチェグスト ネオ カフェ シェア 体験セット カプセル付き", N, "reject"],
  ["genio-s-plus", "ジェニオ エス プラス 互換カプセルホルダー", "互換品メーカー", "reject"],
  ["genio-s-plus", "ジェニオ エス プラス 対応 カプセルホルダー", N, "reject"],
  ["genio-s-plus", "ジェニオ エス プラス ブラック", "", "reject"], // ブランドの表示なし
  ["genio-s-plus", "ドルチェ グスト ジェニオ エス プラス カプセル 16個", N, "reject"], // カプセル単体の可能性
];
let ng = 0;
for (const [s, t, b, want] of cases) { const r = judge(M(s), t, b); if (r.verdict != want) { ng++; console.log(`NG ${s} | ${t} → ${r.verdict}（${r.reason}）期待 ${want}`); } }
const p = pick(M("genio-s-touch"), [
  { asin: "B0SETAAAAA", title: "ジェニオ エス タッチ カプセル付き セット", brand: N },
  { asin: "B0OLDAAAAA", title: "「ジェニオ エス」 800ml", brand: N },
]);
if (p.hit.asin != "B0OLDAAAAA") { ng++; console.log("NG セット商品より、旧名称で一致したマシン単体を優先 → " + p.hit.asin); }
const q = pick(M("vertuo-pop"), [{ asin: "B0AAAAAAAA", title: "ヴァーチュオ ポップ カプセル付き セット", brand: "Nespresso" }]);
if (!q.hit || q.hit.verdict != "set") { ng++; console.log("NG マシン単体がない時はセット商品"); }
if (queryOf(M("genio-s-touch")) != "ネスカフェ ドルチェ グスト ジェニオ エス タッチ" || queryOf(M("vertuo-up")) != "ネスプレッソ ヴァーチュオ アップ") { ng++; console.log("NG 検索語"); }
// 生産終了機（status="end"）には購入リンクを付けない：検索の対象から外し、一時ファイルに入っていても使わない
const END = MACHINES.filter((m) => m.status == "end").map((m) => m.slug);
if (END.length != 10 || searchTargets().some((m) => END.includes(m.slug)) || searchTargets().length != MACHINES.length - END.length) { ng++; console.log("NG 生産終了機が検索の対象に入っている"); }
const all = Object.fromEntries(MACHINES.map((m) => [m.slug, ["B0TEST0000", "machine"]]));
const use = usableMachines(all);
if (END.some((s) => use[s]) || Object.keys(use).length != MACHINES.length - END.length) { ng++; console.log("NG 生産終了機のASINがページで使われる: " + END.filter((s) => use[s]).join(",")); }
if (usableMachines({ "genio-s-basic": ["bad", "machine"], "unknown-slug": ["B0TEST0000", "machine"], "inissia": ["B0TEST0000", "other"] })["genio-s-basic"] || Object.keys(usableMachines({ "unknown-slug": ["B0TEST0000", "machine"] })).length) { ng++; console.log("NG 形式不正・未知のslugを除いていない"); }
console.log(ng ? `NG ${ng} 件` : `全 ${cases.length + 6} 件 OK`);
process.exit(ng ? 1 : 0);
