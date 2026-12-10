import "server-only";
import type { Multiverse } from "./types";
import paperHands from "@/data/demo/8nvyDXqeMmfM5jJyjoy4CYgBbsXNDHtBBf7NaSPccx7M.json";
import luckyEscape from "@/data/demo/D3oJwm9BLXeC6SaSZuA6xiMrkTgyNX96Mg2NmJQstVwF.json";
import bigSwing from "@/data/demo/HcoB2qowJdPhtVFsqvngD6tMHMYEgMSikV3civGfevav.json";

// Saved results for the three demo wallets, so the demo keeps working if
// CoinGecko is slow or the API key expires. Refresh with scripts/snapshot-demos.ps1.
const SNAPSHOTS: Record<string, Multiverse> = {
  "8nvyDXqeMmfM5jJyjoy4CYgBbsXNDHtBBf7NaSPccx7M": paperHands as unknown as Multiverse,
  D3oJwm9BLXeC6SaSZuA6xiMrkTgyNX96Mg2NmJQstVwF: luckyEscape as unknown as Multiverse,
  HcoB2qowJdPhtVFsqvngD6tMHMYEgMSikV3civGfevav: bigSwing as unknown as Multiverse,
};

export function demoSnapshot(wallet: string): Multiverse | undefined {
  return SNAPSHOTS[wallet];
}
