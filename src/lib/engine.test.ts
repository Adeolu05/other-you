import { describe, expect, it } from "vitest";
import { buildMultiverse, peakBetween, priceAt, sellVerdicts, verdictFor } from "./engine";
import type { Leg, PriceSeries } from "./types";

const DAY = 86_400_000;
const T0 = Date.UTC(2026, 0, 1);

// Token X: $1 on day 0, $0.50 on day 5, $4 on day 10, $2 on day 20.
const X: PriceSeries = [
  [T0, 1],
  [T0 + 5 * DAY, 0.5],
  [T0 + 10 * DAY, 4],
  [T0 + 20 * DAY, 2],
];

const legs: Leg[] = [
  { tx: "a", ts: T0, side: "buy", token: "X", amount: 100, usd: 100 },
  { tx: "b", ts: T0 + 5 * DAY, side: "sell", token: "X", amount: 100, usd: 50 },
];

describe("price helpers", () => {
  it("returns last close at or before ts", () => {
    expect(priceAt(X, T0 + 7 * DAY)).toBe(0.5);
    expect(priceAt(X, T0 + 30 * DAY)).toBe(2);
  });
  it("finds peak in range", () => {
    expect(peakBetween(X, T0 + 5 * DAY, T0 + 30 * DAY)).toBe(4);
    expect(peakBetween(X, T0 + 21 * DAY, T0 + 30 * DAY)).toBeNull();
  });
});

describe("buildMultiverse", () => {
  const now = T0 + 25 * DAY;
  const m = buildMultiverse("w", legs, { X }, now);

  it("Reality is the real loss", () => {
    expect(m.now.reality).toBeCloseTo(-50);
  });
  it("Diamond still holds 100 X at $2", () => {
    expect(m.now.diamond).toBeCloseTo(100 * 2 - 100);
  });
  it("Oracle sold at the $4 peak", () => {
    expect(m.now.oracle).toBeCloseTo(100 * 4 - 100);
  });
  it("ordering Reality <= Diamond <= Oracle here", () => {
    expect(m.now.reality).toBeLessThanOrEqual(m.now.diamond);
    expect(m.now.diamond).toBeLessThanOrEqual(m.now.oracle);
  });
  it("flags the sell as the biggest regret", () => {
    expect(m.biggestRegret?.tx).toBe("b");
    expect(m.biggestRegret?.deltaUsd).toBeCloseTo(150);
    expect(m.biggestSave).toBeNull();
  });
  it("one point per day", () => {
    expect(m.series.length).toBe(26);
  });
});

describe("sellVerdicts", () => {
  it("negative delta when selling saved money", () => {
    const down: PriceSeries = [[T0, 1], [T0 + 10 * DAY, 0.1]];
    const v = sellVerdicts(
      [{ tx: "s", ts: T0, side: "sell", token: "Y", amount: 10, usd: 10 }],
      { Y: down },
      T0 + 20 * DAY,
    );
    expect(v[0].deltaUsd).toBeCloseTo(-9);
  });
});

describe("empty wallet", () => {
  it("handles no trades", () => {
    const m = buildMultiverse("w", [], {}, T0);
    expect(m.tradeCount).toBe(0);
    expect(m.series).toEqual([]);
  });
});

describe("tokens received by transfer, then sold", () => {
  // Z arrived by transfer (no buy), sold for $10, now worth $1 each x 50 = $50.
  const Z: PriceSeries = [[T0, 0.2], [T0 + 10 * DAY, 1]];
  const now = T0 + 12 * DAY;
  const m = buildMultiverse("w", [{ tx: "z", ts: T0, side: "sell", token: "Z", amount: 50, usd: 10 }], { Z }, now);

  it("Diamond counts the undone sell", () => {
    expect(m.now.reality).toBeCloseTo(10);
    expect(m.now.diamond).toBeCloseTo(50);
  });
  it("Diamond minus Reality equals the net sell verdicts", () => {
    const net = sellVerdicts([{ tx: "z", ts: T0, side: "sell", token: "Z", amount: 50, usd: 10 }], { Z }, now)
      .reduce((s, v) => s + v.deltaUsd, 0);
    expect(m.now.diamond - m.now.reality).toBeCloseTo(net);
  });
});

describe("verdictFor", () => {
  const pt = (reality: number, diamond: number) => ({ ts: 0, reality, diamond, oracle: 0 });
  it("calls a big Diamond lead paper hands", () => {
    expect(verdictFor(pt(100, 400))).toBe("Certified Paper Hands");
  });
  it("calls a profitable escape accidental genius", () => {
    expect(verdictFor(pt(1000, 200))).toBe("Accidental Genius");
  });
  it("calls a losing wallet saved by selling damage control", () => {
    expect(verdictFor(pt(-5700, -41800))).toBe("Damage Control");
  });
  it("calls a small gap balanced", () => {
    expect(verdictFor(pt(1000, 1050))).toBe("Balanced Trader");
  });
});
