"use client";

import { useEffect, useState } from "react";

interface Item {
  symbol: string;
  price: number;
  change: number;
}

const fmtPrice = (p: number) =>
  p >= 1 ? `$${p.toLocaleString(undefined, { maximumFractionDigits: 2 })}` : `$${p.toPrecision(3)}`;

/** Live strip of trending Solana tokens from CoinGecko. */
export default function Ticker() {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/trending")
        .then((r) => r.json())
        .then((d) => alive && Array.isArray(d.items) && setItems(d.items))
        .catch(() => {});
    load();
    const id = setInterval(load, 120_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  if (items.length === 0) return <div className="h-11 border-y border-[#f2efe8]/10" />;

  const row = (copy: number) =>
    items.map((t) => (
      <span key={`${copy}-${t.symbol}`} className="flex shrink-0 items-center gap-2 px-6 font-mono text-xs">
        <span className="text-[#f2efe8]">${t.symbol}</span>
        <span className="text-[#b3afa5]">{fmtPrice(t.price)}</span>
        <span className={t.change >= 0 ? "text-[#7bd88f]" : "text-[#ff5a5f]"}>
          {t.change >= 0 ? "+" : ""}
          {t.change.toFixed(1)}%
        </span>
      </span>
    ));

  return (
    <div className="relative flex h-11 items-center overflow-hidden border-y border-[#f2efe8]/10 bg-[#0d0d0c]/60 backdrop-blur">
      <span className="z-10 flex h-full shrink-0 items-center gap-2 border-r border-[#f2efe8]/10 bg-[#0d0d0c] px-4 font-mono text-[10px] uppercase tracking-[0.2em] text-[#8a877f]">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#7bd88f]" />
        Trending on CoinGecko
      </span>
      <div className="ticker-track flex w-max">
        {row(0)}
        {row(1)}
      </div>
    </div>
  );
}
