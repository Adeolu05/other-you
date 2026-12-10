import { NextResponse } from "next/server";
import { z } from "zod";
import { fetchDailyCloses, fetchTokenMeta, fetchWalletTrades, toLegs, TooManyTradesError } from "@/lib/coingecko";
import { buildMultiverse } from "@/lib/engine";
import { demoSnapshot } from "@/lib/demo-snapshots";
import type { Multiverse, PriceSeries } from "@/lib/types";

export const maxDuration = 60;

// Solana addresses are base58, 32 to 44 chars.
const Wallet = z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/);

const MAX_TOKENS = 25;
const TTL = 60 * 60 * 1000;
const cache = new Map<string, { at: number; data: Multiverse }>();
// Demo wallets fall back to their saved snapshot if live data takes longer than this.
const DEMO_TIMEOUT = 12_000;

class NoSwapsError extends Error {}

async function computeLive(wallet: string): Promise<Multiverse> {
  const legs = toLegs(await fetchWalletTrades(wallet));
  if (legs.length === 0) throw new NoSwapsError("No swaps found for this wallet in the last year.");

  // Price only the tokens that matter most, by traded volume.
  const volume = new Map<string, number>();
  for (const l of legs) volume.set(l.token, (volume.get(l.token) ?? 0) + l.usd);
  const top = [...volume.entries()].sort((a, b) => b[1] - a[1]).slice(0, MAX_TOKENS).map(([t]) => t);
  const topSet = new Set(top);
  const kept = legs.filter((l) => topSet.has(l.token));
  const since = Math.min(...kept.map((l) => l.ts));

  const prices: Record<string, PriceSeries> = {};
  await Promise.all(
    top.map(async (token) => {
      try {
        prices[token] = await fetchDailyCloses(token, since);
      } catch {
        // No price history: the engine falls back to trade prices.
      }
    }),
  );

  const data = buildMultiverse(wallet, kept, prices);
  data.tokens = await fetchTokenMeta(top).catch(() => ({}));
  return data;
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const id = setTimeout(() => reject(new Error("timeout")), ms);
    p.then(
      (v) => { clearTimeout(id); resolve(v); },
      (e) => { clearTimeout(id); reject(e); },
    );
  });
}

export async function GET(req: Request) {
  const parsed = Wallet.safeParse(new URL(req.url).searchParams.get("wallet"));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid Solana wallet address." }, { status: 400 });
  }
  const wallet = parsed.data;

  const hit = cache.get(wallet);
  if (hit && Date.now() - hit.at < TTL) return NextResponse.json(hit.data);

  const snapshot = demoSnapshot(wallet);
  try {
    const live = computeLive(wallet);
    const data = snapshot ? await withTimeout(live, DEMO_TIMEOUT) : await live;
    cache.set(wallet, { at: Date.now(), data });
    return NextResponse.json(data);
  } catch (err) {
    if (snapshot) return NextResponse.json(snapshot);
    if (err instanceof NoSwapsError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof TooManyTradesError) {
      return NextResponse.json({ error: err.message }, { status: 422 });
    }
    const msg = err instanceof Error ? err.message : "unknown";
    console.error("multiverse failed:", msg);
    const dev = process.env.NODE_ENV !== "production";
    return NextResponse.json(
      { error: "Could not load this wallet right now. Try again shortly.", ...(dev ? { detail: msg } : {}) },
      { status: 502 },
    );
  }
}
