"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { Multiverse } from "@/lib/types";
import { fmtUsd, shortAddr, tokenLabel } from "@/lib/format";
import { personaLine, UNIVERSES } from "@/lib/personas";
import { encodeSpark } from "@/lib/spark";
import { CountUp, Hud, Reveal } from "@/components/Reveal";
import Timelines, { MiniFork } from "@/components/Timelines";
import Ticker from "@/components/Ticker";
import GhostCards from "@/components/GhostCards";

const Race = dynamic(() => import("@/components/Race"), { ssr: false });
const Rejoin = dynamic(() => import("@/components/Rejoin"), { ssr: false });
const WalletProviders = dynamic(() => import("@/components/WalletProviders"), {
  ssr: false,
});

// Public wallets for demo mode. Each is checked against live data before it is listed.
// Real, anonymous wallets picked for three different stories (checked against live data on 8 Dec 2026).
const DEMO_WALLETS: Array<{ label: string; address: string }> = [
  {
    label: "The Paper Hands",
    address: "8nvyDXqeMmfM5jJyjoy4CYgBbsXNDHtBBf7NaSPccx7M",
  },
  {
    label: "The Lucky Escape",
    address: "D3oJwm9BLXeC6SaSZuA6xiMrkTgyNX96Mg2NmJQstVwF",
  },
  {
    label: "The Big Swing",
    address: "HcoB2qowJdPhtVFsqvngD6tMHMYEgMSikV3civGfevav",
  },
];

const FORMATS = [
  { id: "x", label: "X post", size: "1200 × 630", w: 1200, h: 630 },
  { id: "ig", label: "Instagram", size: "1080 × 1350", w: 1080, h: 1350 },
  {
    id: "story",
    label: "Status / Story",
    size: "1080 × 1920",
    w: 1080,
    h: 1920,
  },
] as const;
type FormatId = (typeof FORMATS)[number]["id"];

const LOADING_LINES = [
  "Reading your trades",
  "Pulling price history from CoinGecko",
  "Splitting the timeline",
  "Waking up Diamond You",
  "Asking Oracle You for the tops",
];

export default function Home() {
  const [wallet, setWallet] = useState("");
  const [data, setData] = useState<Multiverse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [format, setFormat] = useState<FormatId>("x");
  const results = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading) return;
    const id = setInterval(
      () => setStep((s) => (s + 1) % LOADING_LINES.length),
      1800,
    );
    return () => clearInterval(id);
  }, [loading]);

  useEffect(() => {
    if (data) results.current?.scrollIntoView({ behavior: "smooth" });
  }, [data]);

  async function load(address: string) {
    setLoading(true);
    setStep(0);
    setError(null);
    setData(null);
    try {
      const res = await fetch(
        `/api/multiverse?wallet=${encodeURIComponent(address.trim())}`,
      );
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Something went wrong.");
      setData(body as Multiverse);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  const cardUrl = (f: FormatId) =>
    data
      ? `/api/card?${new URLSearchParams({
          f,
          r: data.now.reality.toFixed(2),
          d: data.now.diamond.toFixed(2),
          o: data.now.oracle.toFixed(2),
          v: data.verdict,
          w: shortAddr(data.wallet),
          n: String(data.tradeCount),
          s: encodeSpark(data.series),
        })}`
      : "";
  const fmt = FORMATS.find((f) => f.id === format)!;

  return (
    <main className="relative text-[#f2efe8]">
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(rgba(242,239,232,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(242,239,232,0.035)_1px,transparent_1px)] bg-[size:48px_48px]" />

      {/* Chapter 0: the door */}
      <div className="relative overflow-hidden">
        <Timelines />
        <section className="relative z-10 mx-auto flex min-h-[86vh] max-w-6xl flex-col justify-center px-5 py-16">
          <div className="flex items-center justify-between">
            <Hud>Other You · Multiverse console</Hud>
            <span className="hidden sm:block">
              <Hud>Solana · data by CoinGecko</Hud>
            </span>
          </div>
          <div className="mt-16 flex items-center justify-between gap-10">
            <div className="max-w-2xl">
              <h1 className="text-5xl font-bold leading-[0.95] tracking-tight sm:text-7xl">
                Somewhere, a version of you
                <br />
                <em className="font-serif font-normal text-[#4cc9f0]">
                  never sold.
                </em>
              </h1>
              <p className="mt-6 max-w-xl text-lg text-[#b3afa5]">
                Paste a Solana wallet. Your real trades split into three
                timelines: the you that happened, the you that held everything,
                and the you that sold every top.
              </p>

              <form
                className="mt-10 flex max-w-2xl flex-col gap-3 sm:flex-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (wallet.trim() && !loading) load(wallet);
                }}
              >
                <label htmlFor="wallet" className="sr-only">
                  Solana wallet address
                </label>
                <input
                  id="wallet"
                  value={wallet}
                  onChange={(e) => setWallet(e.target.value)}
                  placeholder="Solana wallet address"
                  spellCheck={false}
                  autoComplete="off"
                  className="flex-1 rounded-2xl border border-[#f2efe8]/10 bg-[#f2efe8]/[0.04] px-4 py-3.5 font-mono text-sm outline-none backdrop-blur transition focus:border-[#4cc9f0] focus:bg-[#f2efe8]/[0.07]"
                />
                <button
                  disabled={loading}
                  className="rounded-2xl bg-[#f2efe8] px-6 py-3.5 font-semibold text-[#0d0d0c] transition hover:bg-[#4cc9f0] disabled:opacity-50"
                >
                  {loading ? "Splitting..." : "Open the multiverse"}
                </button>
              </form>

              {DEMO_WALLETS.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                  <Hud>No wallet? Try</Hud>
                  {DEMO_WALLETS.map((d) => (
                    <button
                      key={d.address}
                      onClick={() => {
                        setWallet(d.address);
                        load(d.address);
                      }}
                      className="rounded-full border border-[#f2efe8]/10 px-3 py-1 text-[#d6d2c8] transition hover:border-[#4cc9f0]"
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              )}

              <MiniFork />
        <div className="mt-8 h-6" aria-live="polite">
                {loading && (
                  <p className="font-mono text-sm text-[#4cc9f0]">
                    <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-[#4cc9f0]" />
                    {LOADING_LINES[step]}...
                  </p>
                )}
                {error && <p className="text-[#ff5a5f]">{error}</p>}
              </div>
            </div>
            <GhostCards />
          </div>
        </section>
        <Ticker />
      </div>

      {data && (
        <div
          ref={results}
          className="relative mx-auto max-w-5xl space-y-32 px-5 pb-32"
        >
          {/* Chapter 1: verdict */}
          <section className="pt-8 text-center">
            <Reveal>
              <Hud>
                Chapter 01 · {shortAddr(data.wallet)} · {data.tradeCount} trades
                · {data.series.length} days
              </Hud>
              {data.snapshotAt && (
                <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[#8a867d]">
                  Saved demo result from{" "}
                  {new Date(data.snapshotAt).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    timeZone: "UTC",
                  })}
                </p>
              )}
              <h2 className="mt-6 font-serif text-6xl tracking-tight sm:text-8xl">
                {data.verdict}
              </h2>
            </Reveal>
          </section>

          {/* Chapter 2: the three of you */}
          <section>
            <Reveal>
              <Hud>Chapter 02 · Meet the three of you</Hud>
            </Reveal>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {UNIVERSES.map((u, i) => (
                <Reveal key={u.key} delay={i * 150}>
                  <article className="h-full rounded-3xl border border-[#f2efe8]/10 bg-[#f2efe8]/[0.03] p-6 backdrop-blur">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ background: u.color }}
                      />
                      <p className="font-medium" style={{ color: u.color }}>
                        {u.name}
                      </p>
                    </div>
                    <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-[#8a877f]">
                      {u.tag}
                    </p>
                    <p className="mt-6 text-4xl font-bold tabular-nums">
                      <CountUp value={data.now[u.key]} format={fmtUsd} />
                    </p>
                    <p className="mt-1 text-xs text-[#8a877f]">
                      {data.now[u.key] < 0 ? "net loss today" : "net profit today"}
                    </p>
                    <p className="mt-6 border-t border-[#f2efe8]/10 pt-4 font-serif text-lg italic leading-snug text-[#d6d2c8]">
                      &ldquo;{personaLine(u.key, data)}&rdquo;
                    </p>
                  </article>
                </Reveal>
              ))}
            </div>
            <p className="mt-6 text-center text-sm text-[#8a877f]">
              Oracle You is a what-if: it uses prices that came after each sell,
              which nobody can know in the moment. It shows what your sells left
              on the table, not a strategy.
            </p>
          </section>

          {/* Chapter 3: the race */}
          <section>
            <Reveal>
              <Hud>Chapter 03 · The race</Hud>
              <p className="mt-4 max-w-xl text-[#b3afa5]">
                Every day of your trading life, replayed three ways.
              </p>
            </Reveal>
            <div className="mt-8 rounded-3xl border border-[#f2efe8]/10 bg-[#080807]/60 p-4 sm:p-6">
              <Race series={data.series} />
            </div>
          </section>

          {/* Chapter 4: the fork */}
          {(data.biggestRegret || data.biggestSave) && (
            <section>
              <Reveal>
                <Hud>Chapter 04 · The forks in the road</Hud>
              </Reveal>
              <div className="mt-8 grid gap-4 md:grid-cols-2">
                {data.biggestRegret && (
                  <Reveal>
                    <div className="rounded-3xl border border-[#ff5a5f]/30 bg-[#ff5a5f]/[0.06] p-6">
                      <Hud>
                        Biggest regret ·{" "}
                        {new Date(data.biggestRegret.ts).toDateString()}
                      </Hud>
                      <p className="mt-4 text-2xl font-semibold">
                        You sold for {fmtUsd(data.biggestRegret.soldForUsd)}.
                        <br />
                        Today it&apos;s worth{" "}
                        <span className="text-[#ff8a8d]">
                          {fmtUsd(data.biggestRegret.worthNowUsd)}
                        </span>
                        .
                      </p>
                      <p className="mt-3 font-mono text-xs text-[#8a877f]">
                        {tokenLabel(data.biggestRegret.token, data.tokens)}
                      </p>
                    </div>
                  </Reveal>
                )}
                {data.biggestSave && (
                  <Reveal delay={150}>
                    <div className="rounded-3xl border border-[#7bd88f]/30 bg-[#7bd88f]/[0.06] p-6">
                      <Hud>
                        Best escape ·{" "}
                        {new Date(data.biggestSave.ts).toDateString()}
                      </Hud>
                      <p className="mt-4 text-2xl font-semibold">
                        You sold for {fmtUsd(data.biggestSave.soldForUsd)}.
                        <br />
                        Today it&apos;s worth only{" "}
                        <span className="text-[#7bd88f]">
                          {fmtUsd(data.biggestSave.worthNowUsd)}
                        </span>
                        .
                      </p>
                      <p className="mt-3 font-mono text-xs text-[#8a877f]">
                        {tokenLabel(data.biggestSave.token, data.tokens)}
                      </p>
                    </div>
                  </Reveal>
                )}
              </div>
            </section>
          )}

          {/* Chapter 5: rejoin */}
          <section>
            <Reveal>
              <Hud>Chapter 05 · Rejoin a timeline</Hud>
              <p className="mt-4 max-w-2xl font-serif text-3xl leading-tight">
                Diamond You kept these. Buy the bag back and step into their
                timeline.
              </p>
            </Reveal>
            <div className="mt-8">
              <WalletProviders>
                <Rejoin regrets={data.topRegrets ?? []} tokens={data.tokens} />
              </WalletProviders>
            </div>
          </section>

          {/* Chapter 5: habit coach */}
          {data.habits.length > 0 && (
            <section>
              <Reveal>
                <Hud>Chapter 06 · What your trades say about you</Hud>
              </Reveal>
              <ol className="mt-8 space-y-4">
                {data.habits.map((h, i) => (
                  <Reveal key={h.id} delay={i * 120}>
                    <li className="flex gap-5 rounded-3xl border border-[#f2efe8]/10 bg-[#f2efe8]/[0.03] p-6">
                      <span className="font-mono text-sm text-[#8a877f]">
                        0{i + 1}
                      </span>
                      <div>
                        <p className="text-lg font-semibold">{h.title}</p>
                        <p className="mt-1 text-[#b3afa5]">{h.detail}</p>
                      </div>
                    </li>
                  </Reveal>
                ))}
              </ol>
            </section>
          )}

          {/* Chapter 6: share */}
          <section>
            <Reveal>
              <Hud>Chapter 07 · Take your multiverse with you</Hud>
            </Reveal>
            <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_17rem]">
              <div className="flex items-center justify-center rounded-3xl border border-[#f2efe8]/10 bg-[#080807]/60 p-4 sm:p-8">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={format}
                  src={cardUrl(format)}
                  alt={`Other You ${fmt.label} card: ${data.verdict}`}
                  width={fmt.w}
                  height={fmt.h}
                  className={`rounded-xl ${format === "x" ? "w-full" : "max-h-[70vh] w-auto"}`}
                />
              </div>
              <div className="flex flex-col gap-3">
                <Hud>Format</Hud>
                <div
                  className="flex flex-col gap-2"
                  role="radiogroup"
                  aria-label="Card format"
                >
                  {FORMATS.map((f) => (
                    <button
                      key={f.id}
                      role="radio"
                      aria-checked={format === f.id}
                      onClick={() => setFormat(f.id)}
                      className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                        format === f.id
                          ? "border-[#4cc9f0] bg-[#4cc9f0]/10 text-[#f2efe8]"
                          : "border-[#f2efe8]/10 text-[#b3afa5] hover:border-[#f2efe8]/30"
                      }`}
                    >
                      <span className="font-medium">{f.label}</span>
                      <span className="font-mono text-[10px] text-[#8a877f]">
                        {f.size}
                      </span>
                    </button>
                  ))}
                </div>
                <a
                  href={cardUrl(format)}
                  download={`other-you-${format}.png`}
                  className="mt-3 rounded-2xl bg-[#f2efe8] px-6 py-3 text-center font-semibold text-[#0d0d0c] transition hover:bg-[#4cc9f0]"
                >
                  Download card
                </a>
                <a
                  href={`https://x.com/intent/post?${new URLSearchParams({
                    text: `Verdict: ${data.verdict}.\nDiamond Me: ${fmtUsd(data.now.diamond)}\nOracle Me: ${fmtUsd(data.now.oracle)}\nReal Me: ${fmtUsd(data.now.reality)}\n\nMeet yours:`,
                  })}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-2xl border border-[#f2efe8]/15 px-6 py-3 text-center font-semibold transition hover:border-[#4cc9f0]"
                >
                  Post on X
                </a>
              </div>
            </div>
          </section>
        </div>
      )}

      <section
        id="how-it-works"
        className="relative mx-auto max-w-5xl px-5 pb-24"
        aria-labelledby="how-title"
      >
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#8a867d]">
          How it works
        </p>
        <h2 id="how-title" className="mt-3 font-serif text-4xl tracking-tight sm:text-5xl">
          Real trades, three timelines.
        </h2>
        <ol className="mt-10 grid gap-4 sm:grid-cols-3">
          {[
            {
              n: "01",
              t: "Read your trades",
              d: "Your last year of Solana swaps comes from the CoinGecko onchain wallet trades API. No wallet connection, nothing to sign.",
            },
            {
              n: "02",
              t: "Price every day",
              d: "Daily prices for your top tokens come from CoinGecko OHLCV. Names and symbols come from the multi-token endpoint.",
            },
            {
              n: "03",
              t: "Split the timeline",
              d: "Reality is what you hold now. Diamond undoes every sell. Oracle sells each one at its later peak. Rejoin a timeline with a real Jupiter swap.",
            },
          ].map((s) => (
            <li key={s.n} className="rounded-2xl border border-white/10 bg-[#151513] p-6">
              <span className="font-mono text-xs text-[#f9c74f]">{s.n}</span>
              <h3 className="mt-3 text-lg font-medium text-[#f3eee3]">{s.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#b3afa5]">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <footer className="relative pb-10 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-[#6f6c65]">
        Price and trade data by{" "}
        <a
          href="https://www.coingecko.com/en/api"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#b3afa5] underline"
        >
          CoinGecko
        </a>{" "}
        ·{" "}
        <a
          href="https://github.com/Adeolu05/other-you"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#b3afa5] underline"
        >
          Source on GitHub
        </a>{" "}
        · Not financial advice
      </footer>
    </main>
  );
}
