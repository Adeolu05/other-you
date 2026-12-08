"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import type { Multiverse } from "@/lib/types";
import { fmtUsd, shortAddr } from "@/lib/format";
import { COLORS } from "@/components/Race";

const Race = dynamic(() => import("@/components/Race"), { ssr: false });

// Public wallets for demo mode. Filled in after they are checked against live data.
const DEMO_WALLETS: Array<{ label: string; address: string }> = [];

export default function Home() {
  const [wallet, setWallet] = useState("");
  const [data, setData] = useState<Multiverse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function load(address: string) {
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const res = await fetch(`/api/multiverse?wallet=${encodeURIComponent(address.trim())}`);
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Something went wrong.");
      setData(body as Multiverse);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-5 py-12 text-zinc-100">
      <header className="mb-10 text-center">
        <p className="text-sm uppercase tracking-[0.3em] text-zinc-500">Other You</p>
        <h1 className="mt-3 text-4xl font-bold sm:text-5xl">Meet the you that never sold.</h1>
        <p className="mx-auto mt-4 max-w-xl text-zinc-400">
          Paste a Solana wallet. Three versions of you race through your real trade history:
          the one you are, the one who held everything, and the one who sold every top.
        </p>
      </header>

      <form
        className="mx-auto flex max-w-2xl flex-col gap-3 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (wallet.trim()) load(wallet);
        }}
      >
        <input
          value={wallet}
          onChange={(e) => setWallet(e.target.value)}
          placeholder="Solana wallet address"
          spellCheck={false}
          className="flex-1 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 font-mono text-sm outline-none backdrop-blur focus:border-sky-400"
        />
        <button
          disabled={loading}
          className="rounded-2xl bg-sky-500 px-6 py-3 font-semibold text-zinc-950 transition hover:bg-sky-400 disabled:opacity-50"
        >
          {loading ? "Splitting timelines..." : "Open the multiverse"}
        </button>
      </form>

      {DEMO_WALLETS.length > 0 && (
        <div className="mt-4 flex flex-wrap justify-center gap-2 text-sm">
          <span className="text-zinc-500">No wallet? Try:</span>
          {DEMO_WALLETS.map((d) => (
            <button
              key={d.address}
              onClick={() => {
                setWallet(d.address);
                load(d.address);
              }}
              className="rounded-full border border-white/10 px-3 py-1 text-zinc-300 hover:border-sky-400"
            >
              {d.label}
            </button>
          ))}
        </div>
      )}

      {error && <p className="mt-6 text-center text-rose-400">{error}</p>}

      {data && (
        <section className="mt-12 space-y-8">
          <div className="text-center">
            <p className="text-sm text-zinc-500">
              {shortAddr(data.wallet)} · {data.tradeCount} trade legs
            </p>
            <h2 className="mt-2 text-3xl font-bold">{data.verdict}</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {(
              [
                ["reality", "Reality You", "What actually happened"],
                ["diamond", "Diamond You", "Never sold a thing"],
                ["oracle", "Oracle You", "Sold every top"],
              ] as const
            ).map(([k, name, sub]) => (
              <div key={k} className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur">
                <p className="text-sm font-medium" style={{ color: COLORS[k] }}>{name}</p>
                <p className="mt-2 text-3xl font-bold">{fmtUsd(data.now[k])}</p>
                <p className="mt-1 text-xs text-zinc-500">{sub} · net profit</p>
              </div>
            ))}
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur">
            <Race series={data.series} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {data.biggestRegret && (
              <div className="rounded-3xl border border-rose-500/30 bg-rose-500/5 p-5">
                <p className="text-sm text-rose-300">Biggest regret</p>
                <p className="mt-2 text-lg">
                  Sold for {fmtUsd(data.biggestRegret.soldForUsd)}. Worth{" "}
                  <b>{fmtUsd(data.biggestRegret.worthNowUsd)}</b> today.
                </p>
                <p className="mt-1 font-mono text-xs text-zinc-500">{shortAddr(data.biggestRegret.token)}</p>
              </div>
            )}
            {data.biggestSave && (
              <div className="rounded-3xl border border-emerald-500/30 bg-emerald-500/5 p-5">
                <p className="text-sm text-emerald-300">Best escape</p>
                <p className="mt-2 text-lg">
                  Sold for {fmtUsd(data.biggestSave.soldForUsd)}. Worth only{" "}
                  <b>{fmtUsd(data.biggestSave.worthNowUsd)}</b> today.
                </p>
                <p className="mt-1 font-mono text-xs text-zinc-500">{shortAddr(data.biggestSave.token)}</p>
              </div>
            )}
          </div>

          {data.habits.length > 0 && (
            <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
              <h3 className="text-xl font-semibold">Habit Coach</h3>
              <ul className="mt-4 space-y-4">
                {data.habits.map((h) => (
                  <li key={h.id}>
                    <p className="font-medium">{h.title}</p>
                    <p className="text-sm text-zinc-400">{h.detail}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <footer className="mt-16 text-center text-xs text-zinc-500">
        Price and trade data by{" "}
        <a href="https://www.coingecko.com/en/api" target="_blank" rel="noopener noreferrer" className="underline">
          CoinGecko
        </a>
        . Not financial advice.
      </footer>
    </main>
  );
}
