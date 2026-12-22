// 機種（マシン）ごとに Creators API の SearchItems で検索し、machine-match.mjs の条件に合うASINを選ぶ。
// 戻り値：{ machines: { slug: [asin, "machine"|"set"] }, report: [...] }。report に商品名は入れない（titles=true の時だけ入れる。ログ確認用）。
import { MACHINES } from "../data.mjs";
import { searchItems } from "./creators-api.mjs";
import { queryOf, pick, linkable } from "./machine-match.mjs";

export async function findMachineAsins(partnerTag, { titles = false } = {}) {
  const machines = {}, report = [];
  for (const m of MACHINES) {
    const q = queryOf(m), row = { slug: m.slug, name: m.name, model: m.model || "", query: q, adopted: "", kind: "", candidates: [], error: "", skipped: "" };
    // 生産終了機は対象外（検索しない）
    if (!linkable(m)) { row.skipped = "生産終了のため対象外"; report.push(row); continue; }
    try {
      const items = await searchItems(q, partnerTag, ["itemInfo.title", "itemInfo.byLineInfo"], 10);
      const flat = items.map((it) => ({ asin: it.asin, title: it.itemInfo?.title?.displayValue || "", brand: it.itemInfo?.byLineInfo?.brand?.displayValue || it.itemInfo?.byLineInfo?.manufacturer?.displayValue || "" }));
      const { hit, judged } = pick(m, flat);
      row.candidates = judged.map((j, i) => ({ asin: j.asin, verdict: j.verdict, reason: j.reason, ...(titles ? { title: flat[i].title, brand: flat[i].brand } : {}) }));
      if (hit) { machines[m.slug] = [hit.asin, hit.verdict]; row.adopted = hit.asin; row.kind = hit.verdict; }
    } catch (e) {
      row.error = String(e.message || e).replace(/\s+/g, " ").slice(0, 120);
    }
    report.push(row);
  }
  return { machines, report };
}
