// Shared types for the Other You engine.

/** A wallet swap, normalised to one token leg against USD. */
export interface Leg {
  tx: string;
  ts: number; // unix ms
  side: "buy" | "sell";
  token: string; // token mint address
  amount: number; // token units (human, not raw)
  usd: number; // USD value at trade time
}

/** Daily close prices for one token: [unix ms, close usd], ascending. */
export type PriceSeries = Array<[number, number]>;

export interface DayPoint {
  ts: number;
  reality: number;
  diamond: number;
  oracle: number;
}

export interface SellVerdict {
  tx: string;
  token: string;
  ts: number;
  amount: number;
  soldForUsd: number;
  worthNowUsd: number;
  /** Positive = regret (would be worth more now). Negative = a save. */
  deltaUsd: number;
}

export interface HabitInsight {
  id: string;
  title: string;
  detail: string;
}

export interface TokenMeta {
  symbol: string;
  name: string;
}

export interface Multiverse {
  wallet: string;
  series: DayPoint[];
  now: { reality: number; diamond: number; oracle: number };
  biggestRegret: SellVerdict | null;
  biggestSave: SellVerdict | null;
  /** Up to 5 sells that would be worth the most more today, for Rejoin. */
  topRegrets: SellVerdict[];
  habits: HabitInsight[];
  verdict: string;
  tradeCount: number;
  /** Names and symbols from CoinGecko, keyed by mint. Missing for unknown tokens. */
  tokens?: Record<string, TokenMeta>;
  /** Set when this result is a saved demo snapshot, not a live fetch (ISO time it was saved). */
  snapshotAt?: string;
}
