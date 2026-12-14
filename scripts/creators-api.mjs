// Amazon Creators API の最小クライアント。依存パッケージなし（Node 18+ の fetch を使う）。
// 仕様の出典（2026-12-14 確認）:
//   https://affiliate-program.amazon.com/creatorsapi/docs/en-us/get-started/using-curl
//   https://affiliate-program.amazon.com/creatorsapi/docs/en-us/api-reference/operations/get-items
//   https://affiliate-program.amazon.com/creatorsapi/docs/en-us/api-reference/operations/search-items
// 未確認: marketplace の値 "www.amazon.co.jp"（ドキュメントに日本の例がないための推定）、
//         searchItems のURL（getItems と同じ形と推定）、リクエスト上限。
// 認証情報は環境変数からのみ読む。値をログに出さない。
const TOKEN_URL = process.env.CREATORS_API_TOKEN_URL || "https://api.amazon.co.jp/auth/o2/token"; // FEリージョン（JP）
const API_BASE = process.env.CREATORS_API_BASE || "https://creatorsapi.amazon/catalog/v1";
export const MARKETPLACE = process.env.CREATORS_API_MARKETPLACE || "www.amazon.co.jp";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function hasCredentials() {
  return Boolean(process.env.CREATORS_API_CLIENT_ID && process.env.CREATORS_API_CLIENT_SECRET);
}

let token = null;
async function getToken() {
  if (token && token.exp > Date.now() + 60_000) return token.value;
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      grant_type: "client_credentials",
      client_id: process.env.CREATORS_API_CLIENT_ID,
      client_secret: process.env.CREATORS_API_CLIENT_SECRET,
      scope: "creatorsapi::default",
    }),
  });
  if (!res.ok) throw new Error(`token取得に失敗: HTTP ${res.status}`); // 本文は認証情報の手がかりを含み得るので出さない
  const j = await res.json();
  if (!j.access_token) throw new Error("token取得に失敗: access_token がありません");
  token = { value: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return token.value;
}

async function call(op, body) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${API_BASE}/${op}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${await getToken()}`, "Content-Type": "application/json", "x-marketplace": MARKETPLACE },
      body: JSON.stringify({ marketplace: MARKETPLACE, ...body }),
    });
    if (res.ok) return res.json();
    if ((res.status === 429 || res.status >= 500) && attempt < 3) { await sleep(2000 * 2 ** attempt); continue; }
    const text = (await res.text()).slice(0, 300);
    throw new Error(`${op} に失敗: HTTP ${res.status} ${text}`);
  }
}

// ASINの配列 → { asin: item }。10件ずつ。見つからないASINは結果に含まれない。
export async function getItems(asins, partnerTag, resources) {
  const out = {};
  for (let i = 0; i < asins.length; i += 10) {
    const j = await call("getItems", { itemIds: asins.slice(i, i + 10), itemIdType: "ASIN", partnerTag, resources });
    const items = (j.itemsResult || j.itemResults || {}).items || []; // ドキュメント内で綴りが2通りあるため両方読む
    for (const it of items) if (it && it.asin) out[it.asin] = it;
    for (const e of j.errors || []) console.warn(`getItems: ${e.code || "error"}`);
    await sleep(1100);
  }
  return out;
}

export async function searchItems(keywords, partnerTag, resources, itemCount = 5) {
  const j = await call("searchItems", { keywords, partnerTag, resources, itemCount });
  await sleep(1100);
  return (j.searchResult || {}).items || [];
}
