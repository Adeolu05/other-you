export function fmtUsd(n: number): string {
  const sign = n < 0 ? "-" : "";
  const a = Math.abs(n);
  if (a >= 1_000_000) return `${sign}$${(a / 1_000_000).toFixed(2)}M`;
  if (a >= 1_000) return `${sign}$${(a / 1_000).toFixed(1)}k`;
  return `${sign}$${a.toFixed(2)}`;
}

/** Token symbol when CoinGecko knows it, else a shortened address. */
export function tokenLabel(mint: string, tokens?: Record<string, { symbol: string }>): string {
  const sym = tokens?.[mint]?.symbol;
  return sym ? `$${sym}` : `${mint.slice(0, 4)}...${mint.slice(-4)}`;
}

export const shortAddr = (a: string) => `${a.slice(0, 4)}...${a.slice(-4)}`;
