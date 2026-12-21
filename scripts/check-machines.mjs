// 機種のASINの採用結果を表示する（手動実行用。asin-candidates ワークフローの mode=machines）。
// 使い方: node scripts/check-machines.mjs [--titles]
//   --titles：判定の確認用に、検索結果の商品名とブランドもログに出す。Amazonの商品情報を含むので、確認後にその実行のログを削除する。
import { readFileSync, appendFileSync } from "node:fs";
import { hasCredentials } from "./creators-api.mjs";
import { findMachineAsins } from "./machine-asins.mjs";

const titles = process.argv.includes("--titles");
const cfg = JSON.parse(readFileSync(new URL("../site.config.json", import.meta.url)));
if (!hasCredentials()) { console.log("Creators API の認証情報がないため終了します。"); process.exit(0); }
const { machines, report } = await findMachineAsins(cfg.amazonTag, { titles });
const n = Object.keys(machines).length, sets = Object.values(machines).filter((x) => x[1] == "set").length, skip = report.filter((r) => r.skipped).length;
let md = `### 機種のASIN：採用 ${n} / ${report.length - skip}（マシン単体 ${n - sets}・セット商品 ${sets}）。生産終了 ${skip} 機種は対象外（検索しない・画像もリンクも出さない）\n\n| 機種 | slug | 採用 | 種類 | 検索結果の判定 |\n|---|---|---|---|---|\n`;
for (const r of report) {
  const tally = {}; for (const c of r.candidates) tally[c.reason] = (tally[c.reason] || 0) + 1;
  md += `| ${r.name}${r.model ? `（${r.model}）` : ""} | ${r.slug} | ${r.skipped ? "対象外" : r.adopted || "不採用"} | ${r.kind == "set" ? "セット商品" : r.kind == "machine" ? "マシン単体" : "—"} | ${r.skipped ? r.skipped : r.error ? "取得失敗 " + r.error : r.candidates.length ? `${r.candidates.length}件：` + Object.entries(tally).map(([k, v]) => `${k} ${v}`).join("、") : "0件"} |\n`;
}
console.log(md);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
if (titles) for (const r of report) { console.log(`\n## ${r.name} ${r.model} q=${r.query}`); for (const c of r.candidates) console.log(`- ${c.asin} [${c.verdict}/${c.reason}] ${c.title}（${c.brand}）`); }
