import "server-only";
import type { Leg, PriceSeries, TokenMeta } from "./types";

// Docs: https://docs.coingecko.com/reference/wallet-trades
//       https://docs.coingecko.com/reference/token-ohlcv-token-address
const BASE = "https://pro-api.coingecko.com/api/v3";
const NETWORK = "solana";
const DAY = 86_400_000;

/** SOL and stablecoins count as cash: a swap into them is a sell. */
export const CASH_MINTS = new Set([
  "So11111111111111111111111111111111111111112", // wSOL
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", // USDC
  "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", // USDT
]);

function apiKey(): string {
  const key = process.env.COINGECKO_API_KEY;
  if (!key) throw new Error("COINGECKO_API_KEY is not set");
  return key;
}

async function cg<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  const res = await fetch(url, {
    headers: { "x-cg-pro-api-key": apiKey(), accept: "application/json" },
    next: { revalidate: 3600 },
  });
  if (!res.ok) {
    // Never echo the URL: it can carry params we do not want in logs.
    const body = (await res.text().catch(() => "")).slice(0, 200);
    throw new Error(`CoinGecko ${res.status} on ${path.split("?")[0]}: ${body}`);
  }
  return res.json() as Promise<T>;
}

interface TradeAttrs {
  tx_hash: string;
  block_timestamp: string;
  from_token_address: string;
  to_token_address: string;
  from_token_amount: string;
  to_token_amount: string;
  price_from_in_usd: string | null;
  price_to_in_usd: string | null;
  volume_in_usd: string | null;
  is_anomalous?: boolean;
}

interface TradesResponse {
  data: Array<{ attributes: TradeAttrs }>;
  meta?: { next_cursor: string | null };
}

const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/**
 * All trades for a wallet over about a year, in 30-day windows (the API
 * caps each window at 30 days), following cursors within each window.
 * Every window is scanned: quiet months do not mean there is no history.
 */
export async function fetchWalletTrades(
  wallet: string,
  opts: { maxWindows?: number; concurrency?: number; now?: number; maxPagesPerWindow?: number; maxTrades?: number } = {},
): Promise<TradeAttrs[]> {
  const maxWindows = opts.maxWindows ?? 13; // about one year
  // Caps keep bot wallets (thousands of trades a day) from paging forever.
  const maxPages = opts.maxPagesPerWindow ?? 3; // 900 trades a month
  const maxTrades = opts.maxTrades ?? 3000;
  const concurrency = opts.concurrency ?? 4;
  const now = opts.now ?? Date.now();

  // Windows are independent, so fetch them in parallel (bounded).
  const windows = Array.from({ length: maxWindows }, (_, w) => {
    const to = now - w * 30 * DAY;
    return { from: to - 29 * DAY, to };
  });

  let truncated = false;
  async function fetchWindow(from: number, to: number): Promise<TradeAttrs[]> {
    const out: TradeAttrs[] = [];
    let cursor: string | null = null;
    let pages = 0;
    do {
      const params: Record<string, string | number> = { from: isoDay(from), to: isoDay(to), per_page: 300 };
      if (cursor) params.cursor = cursor;
      const page = await cg<TradesResponse>(`/onchain/networks/${NETWORK}/wallets/${wallet}/trades`, params);
      for (const t of page.data) if (!t.attributes.is_anomalous) out.push(t.attributes);
      cursor = page.meta?.next_cursor ?? null;
      pages++;
    } while (cursor && pages < maxPages);
    if (cursor) truncated = true; // a month we could not read in full
    return out;
  }

  const results: TradeAttrs[][] = new Array(windows.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(concurrency, windows.length) }, async () => {
      while (next < windows.length) {
        const i = next++;
        results[i] = await fetchWindow(windows[i].from, windows[i].to);
      }
    }),
  );
  const all = results.flat();
  // Never replay a partial history: the numbers would be wrong.
  if (truncated || all.length > maxTrades) {
    throw new TooManyTradesError();
  }
  return all;
}

/** Thrown for wallets that trade like bots: too many trades to replay well. */
export class TooManyTradesError extends Error {
  constructor() {
    super("This wallet trades like a bot. Other You works best on human wallets.");
  }
}

const num = (s: string | null | undefined) => (s ? Number(s) : 0);

/** Turn raw swaps into buy/sell legs of non-cash tokens. */
export function toLegs(trades: TradeAttrs[]): Leg[] {
  const legs: Leg[] = [];
  const seen = new Set<string>();
  for (const t of trades) {
    const key = `${t.tx_hash}:${t.from_token_address}:${t.to_token_address}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const ts = Date.parse(t.block_timestamp);
    const fromCash = CASH_MINTS.has(t.from_token_address);
    const toCash = CASH_MINTS.has(t.to_token_address);
    const fromAmt = num(t.from_token_amount);
    const toAmt = num(t.to_token_amount);
    const usd =
      num(t.volume_in_usd) || num(t.price_from_in_usd) * fromAmt || num(t.price_to_in_usd) * toAmt;
    if (!Number.isFinite(ts) || usd <= 0) continue;
    if (!fromCash) legs.push({ tx: t.tx_hash, ts, side: "sell", token: t.from_token_address, amount: fromAmt, usd });
    if (!toCash) legs.push({ tx: t.tx_hash, ts, side: "buy", token: t.to_token_address, amount: toAmt, usd });
  }
  return legs;
}

interface MultiTokenResponse {
  data: Array<{ attributes: { address: string; name: string | null; symbol: string | null } }>;
}

/** Names and symbols for up to 50 mints in one call. */
export async function fetchTokenMeta(mints: string[]): Promise<Record<string, TokenMeta>> {
  const out: Record<string, TokenMeta> = {};
  if (mints.length === 0) return out;
  const res = await cg<MultiTokenResponse>(`/onchain/networks/${NETWORK}/tokens/multi/${mints.slice(0, 50).join(",")}`);
  for (const t of res.data ?? []) {
    const a = t.attributes;
    // Labels come from token creators: keep them short and plain text.
    const clean = (s: string | null) => (s ?? "").replace(/[^\p{L}\p{N} ._$-]/gu, "").trim().slice(0, 24);
    const symbol = clean(a.symbol);
    if (a.address && symbol) out[a.address] = { symbol, name: clean(a.name) || symbol };
  }
  return out;
}

interface TrendingResponse {
  data: Array<{
    attributes: {
      name: string;
      base_token_price_usd: string | null;
      price_change_percentage?: { h24?: string | null };
    };
  }>;
}

/** Trending Solana pools from CoinGecko, as a short ticker list. */
export async function fetchTrending(): Promise<Array<{ symbol: string; price: number; change: number }>> {
  const res = await cg<TrendingResponse>(`/onchain/networks/${NETWORK}/trending_pools`);
  const seen = new Set<string>();
  const out: Array<{ symbol: string; price: number; change: number }> = [];
  for (const p of res.data ?? []) {
    const a = p.attributes;
    // Pool names look like "BONK / SOL". Labels come from token creators, so clean them.
    const symbol = (a.name.split("/")[0] ?? "").replace(/[^\p{L}\p{N}._-]/gu, "").slice(0, 12);
    const price = Number(a.base_token_price_usd);
    const change = Number(a.price_change_percentage?.h24 ?? 0);
    if (!symbol || seen.has(symbol) || !Number.isFinite(price) || price <= 0 || !Number.isFinite(change)) continue;
    seen.add(symbol);
    out.push({ symbol, price, change });
    if (out.length === 14) break;
  }
  return out;
}

interface OhlcvResponse {
  data: { attributes: { ohlcv_list: Array<[number, number, number, number, number, number]> } };
}

/** Daily closes, ascending, from `since` to now (pages back 6 months a call). */
export async function fetchDailyCloses(token: string, since: number): Promise<PriceSeries> {
  const out = new Map<number, number>();
  let before = Math.floor(Date.now() / 1000);
  for (let i = 0; i < 6; i++) {
    const res = await cg<OhlcvResponse>(
      `/onchain/networks/${NETWORK}/tokens/${token}/ohlcv/day`,
      { before_timestamp: before, limit: 1000, currency: "usd" },
    );
    const list = res.data?.attributes?.ohlcv_list ?? [];
    if (list.length === 0) break;
    let oldest = before;
    for (const [tsSec, , , , close] of list) {
      out.set(tsSec * 1000, close);
      oldest = Math.min(oldest, tsSec);
    }
    if (oldest * 1000 <= since || oldest >= before) break;
    before = oldest;
  }
  return [...out.entries()].sort((a, b) => a[0] - b[0]);
}
