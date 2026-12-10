import type {
  DayPoint,
  HabitInsight,
  Leg,
  Multiverse,
  PriceSeries,
  SellVerdict,
} from "./types";
import { fmtUsd } from "./format";

const DAY = 86_400_000;

/** Last known close at or before ts. Falls back to the earliest close. */
export function priceAt(series: PriceSeries | undefined, ts: number): number | null {
  if (!series || series.length === 0) return null;
  let lo = 0;
  let hi = series.length - 1;
  if (ts < series[0][0]) return series[0][1];
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (series[mid][0] <= ts) lo = mid;
    else hi = mid - 1;
  }
  return series[lo][1];
}

/** Highest close in [from, to]. Null if no data in range. */
export function peakBetween(series: PriceSeries | undefined, from: number, to: number): number | null {
  if (!series) return null;
  let peak: number | null = null;
  for (const [t, c] of series) {
    if (t < from) continue;
    if (t > to) break;
    if (peak === null || c > peak) peak = c;
  }
  return peak;
}

function startOfDay(ts: number): number {
  return Math.floor(ts / DAY) * DAY;
}

/**
 * Build the three timelines.
 *
 * All three share the same cash outlay (every buy happened in every
 * universe). They differ only in what each sell became:
 * - Reality: the sell happened at its real price.
 * - Diamond: every sell undone, so the sold tokens are still held. This also
 *   covers tokens that arrived by transfer and were sold (no recorded buy).
 * - Oracle: the sell happened at the highest close between the sell and t.
 */
export function buildMultiverse(
  wallet: string,
  legs: Leg[],
  prices: Record<string, PriceSeries>,
  now: number = Date.now(),
): Multiverse {
  const sorted = [...legs].sort((a, b) => a.ts - b.ts);
  if (sorted.length === 0) {
    return {
      wallet,
      series: [],
      now: { reality: 0, diamond: 0, oracle: 0 },
      biggestRegret: null,
      biggestSave: null,
      topRegrets: [],
      habits: [],
      verdict: "No trades found",
      tradeCount: 0,
    };
  }

  const firstDay = startOfDay(sorted[0].ts);
  const lastDay = startOfDay(now);
  const series: DayPoint[] = [];

  // Fall back to the trade's own price when CoinGecko has no series.
  const tradePrice = (l: Leg) => (l.amount > 0 ? l.usd / l.amount : 0);
  const px = (token: string, ts: number, fallback: number) =>
    priceAt(prices[token], ts) ?? fallback;

  for (let day = firstDay; day <= lastDay; day += DAY) {
    const t = Math.min(day + DAY - 1, now);
    const held: Record<string, number> = {};
    const lastPx: Record<string, number> = {};
    let cash = 0; // net USD: sells in, buys out
    let spent = 0;
    let oracleSells = 0;
    let undoneSells = 0; // value at t of every sold token, minus what the sells paid

    for (const l of sorted) {
      if (l.ts > t) break;
      lastPx[l.token] = tradePrice(l);
      if (l.side === "buy") {
        held[l.token] = (held[l.token] ?? 0) + l.amount;
        cash -= l.usd;
        spent += l.usd;
      } else {
        held[l.token] = (held[l.token] ?? 0) - l.amount;
        cash += l.usd;
        const peak = peakBetween(prices[l.token], l.ts, t);
        oracleSells += Math.max(l.usd, peak !== null ? peak * l.amount : l.usd);
        undoneSells += px(l.token, t, tradePrice(l)) * l.amount - l.usd;
      }
    }

    let heldValue = 0;
    for (const token of Object.keys(held)) {
      heldValue += Math.max(0, held[token]) * px(token, t, lastPx[token] ?? 0);
    }
    const reality = heldValue + cash;

    series.push({
      ts: day,
      reality,
      diamond: reality + undoneSells,
      oracle: heldValue - spent + oracleSells,
    });
  }

  const verdicts = sellVerdicts(sorted, prices, now);
  const regret = verdicts.reduce<SellVerdict | null>(
    (best, v) => (v.deltaUsd > 0 && (!best || v.deltaUsd > best.deltaUsd) ? v : best),
    null,
  );
  const save = verdicts.reduce<SellVerdict | null>(
    (best, v) => (v.deltaUsd < 0 && (!best || v.deltaUsd < best.deltaUsd) ? v : best),
    null,
  );

  const last = series[series.length - 1];
  return {
    wallet,
    series,
    now: { reality: last.reality, diamond: last.diamond, oracle: last.oracle },
    biggestRegret: regret,
    biggestSave: save,
    topRegrets: topRegrets(verdicts),
    habits: habitCoach(sorted, prices, verdicts),
    verdict: verdictFor(last),
    tradeCount: sorted.length,
  };
}

/** Best sells to undo: one per token, biggest regret first. */
export function topRegrets(verdicts: SellVerdict[], n = 5): SellVerdict[] {
  const byToken = new Map<string, SellVerdict>();
  for (const v of verdicts) {
    if (v.deltaUsd <= 0) continue;
    const cur = byToken.get(v.token);
    if (!cur || v.deltaUsd > cur.deltaUsd) byToken.set(v.token, v);
  }
  return [...byToken.values()].sort((a, b) => b.deltaUsd - a.deltaUsd).slice(0, n);
}

export function sellVerdicts(
  legs: Leg[],
  prices: Record<string, PriceSeries>,
  now: number,
): SellVerdict[] {
  return legs
    .filter((l) => l.side === "sell")
    .map((l) => {
      const p = priceAt(prices[l.token], now) ?? (l.amount > 0 ? l.usd / l.amount : 0);
      const worthNow = p * l.amount;
      return {
        tx: l.tx,
        token: l.token,
        ts: l.ts,
        amount: l.amount,
        soldForUsd: l.usd,
        worthNowUsd: worthNow,
        deltaUsd: worthNow - l.usd,
      };
    });
}

/** Plain rules from real trades. Each returns only when there is enough data. */
export function habitCoach(
  legs: Leg[],
  prices: Record<string, PriceSeries>,
  verdicts: SellVerdict[],
): HabitInsight[] {
  const out: HabitInsight[] = [];
  const sells = legs.filter((l) => l.side === "sell");

  // 1. Selling right before pumps: price 7 days after the sell was 20%+ higher.
  const checkable = sells.filter((s) => priceAt(prices[s.token], s.ts + 7 * DAY) !== null);
  if (checkable.length >= 3) {
    const pumped = checkable.filter((s) => {
      const after = priceAt(prices[s.token], s.ts + 7 * DAY)!;
      const at = s.amount > 0 ? s.usd / s.amount : 0;
      return at > 0 && after >= at * 1.2;
    });
    const pct = Math.round((pumped.length / checkable.length) * 100);
    out.push({
      id: "early-exit",
      title: `${pct}% of your sells came before a 20%+ pump`,
      detail: `${pumped.length} of ${checkable.length} sells rose at least 20% within a week of you selling.`,
    });
  }

  // 2. Patience pays or not: hold time vs return, per sell.
  const firstBuy: Record<string, number> = {};
  const cost: Record<string, { qty: number; usd: number }> = {};
  const outcomes: Array<{ days: number; ret: number }> = [];
  for (const l of legs) {
    if (l.side === "buy") {
      firstBuy[l.token] ??= l.ts;
      const c = (cost[l.token] ??= { qty: 0, usd: 0 });
      c.qty += l.amount;
      c.usd += l.usd;
    } else {
      const c = cost[l.token];
      if (!c || c.qty <= 0 || firstBuy[l.token] === undefined) continue;
      const avg = c.usd / c.qty;
      const basis = avg * l.amount;
      if (basis > 0) {
        outcomes.push({ days: (l.ts - firstBuy[l.token]) / DAY, ret: l.usd / basis - 1 });
      }
      c.usd -= Math.min(c.usd, basis);
      c.qty -= Math.min(c.qty, l.amount);
    }
  }
  const flips = outcomes.filter((o) => o.days < 7);
  const holds = outcomes.filter((o) => o.days >= 30);
  if (flips.length >= 2 && holds.length >= 2) {
    const avg = (xs: typeof outcomes) => xs.reduce((s, o) => s + o.ret, 0) / xs.length;
    const f = avg(flips) * 100;
    const h = avg(holds) * 100;
    out.push({
      id: "patience",
      title: Math.abs(h - f) < 1 ? "Holding and flipping paid the same" : h > f ? "Your patience pays" : "Your quick flips beat your long holds",
      detail: `Holds over 30 days returned ${h.toFixed(0)}% on average; flips under 7 days returned ${f.toFixed(0)}%.`,
    });
  }

  // 3. Net effect of all selling decisions.
  if (verdicts.length > 0) {
    const net = verdicts.reduce((s, v) => s + v.deltaUsd, 0);
    out.push({
      id: "net-selling",
      title: net > 0 ? "Selling has cost you money" : "Selling has saved you money",
      detail: `Across ${verdicts.length} sells, holding instead would have left you ${net > 0 ? "up" : "down"} ${fmtUsd(Math.abs(net))} versus today.`,
    });
  }

  return out;
}

export function verdictFor(p: DayPoint): string {
  const gap = p.diamond - p.reality;
  const base = Math.max(Math.abs(p.reality), 1);
  if (gap > base * 0.5) return "Certified Paper Hands";
  // Selling beat holding. Whether that made money decides which story it is.
  if (gap < -base * 0.2) return p.reality >= 0 ? "Accidental Genius" : "Damage Control";
  return "Balanced Trader";
}

export { fmtUsd };
