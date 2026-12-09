"use client";

import { useState } from "react";
import { VersionedTransaction } from "@solana/web3.js";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import type { SellVerdict, TokenMeta } from "@/lib/types";
import { fmtUsd, tokenLabel } from "@/lib/format";

type Phase = "idle" | "quoting" | "signing" | "sending" | "done" | "error";

const toB64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export default function Rejoin({ regrets, tokens }: { regrets: SellVerdict[]; tokens?: Record<string, TokenMeta> }) {
  const { publicKey, signTransaction, connected } = useWallet();
  const { setVisible } = useWalletModal();
  const [token, setToken] = useState(regrets[0]?.token ?? "");
  const [sol, setSol] = useState("0.01");
  const [phase, setPhase] = useState<Phase>("idle");
  const [msg, setMsg] = useState("");
  const [sig, setSig] = useState("");

  const picked = regrets.find((r) => r.token === token);
  const busy = phase === "quoting" || phase === "signing" || phase === "sending";

  async function rejoin() {
    if (!publicKey || !signTransaction || !picked) return;
    const amount = Number(sol);
    if (!(amount >= 0.001 && amount <= 5)) {
      setPhase("error");
      setMsg("Pick an amount between 0.001 and 5 SOL.");
      return;
    }
    setSig("");
    try {
      setPhase("quoting");
      setMsg("Finding the best route on Jupiter");
      const q = new URLSearchParams({ token: picked.token, taker: publicKey.toBase58(), sol: String(amount) });
      const oRes = await fetch(`/api/rejoin/order?${q}`);
      const order = await oRes.json();
      if (!oRes.ok) throw new Error(order.error);

      setPhase("signing");
      setMsg("Approve the swap in your wallet");
      const tx = VersionedTransaction.deserialize(fromB64(order.transaction));
      const signed = await signTransaction(tx);

      setPhase("sending");
      setMsg("Rejoining the timeline");
      const eRes = await fetch("/api/rejoin/execute", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ signedTransaction: toB64(signed.serialize()), requestId: order.requestId }),
      });
      const ex = await eRes.json();
      if (!eRes.ok) throw new Error(ex.error);
      setSig(ex.signature);
      setPhase("done");
      setMsg("You're back in the timeline.");
    } catch (e) {
      setPhase("error");
      const text = e instanceof Error ? e.message : "";
      setMsg(/reject|cancel|denied/i.test(text) ? "Cancelled in your wallet. Nothing was spent." : text || "Something went wrong.");
    }
  }

  if (regrets.length === 0) {
    return (
      <p className="font-serif text-2xl italic text-[#d6d2c8]">
        No regrets to undo. Every token you sold is worth less today. Stay in this timeline.
      </p>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="flex flex-col gap-2" role="radiogroup" aria-label="Token to buy back">
        {regrets.map((r) => (
          <button
            key={r.token}
            role="radio"
            aria-checked={token === r.token}
            onClick={() => setToken(r.token)}
            disabled={busy}
            className={`flex items-center justify-between gap-4 rounded-2xl border px-5 py-4 text-left transition ${
              token === r.token ? "border-[#4cc9f0] bg-[#4cc9f0]/10" : "border-[#f2efe8]/10 hover:border-[#f2efe8]/30"
            }`}
          >
            <span>
              <span className="block font-semibold">{tokenLabel(r.token, tokens)}</span>
              {tokens?.[r.token]?.name && <span className="block text-xs text-[#8a877f]">{tokens[r.token].name}</span>}
              <span className="text-sm text-[#8a877f]">
                Sold {new Date(r.ts).toLocaleDateString()} for {fmtUsd(r.soldForUsd)}
              </span>
            </span>
            <span className="text-right">
              <span className="block font-serif text-2xl text-[#4cc9f0]">{fmtUsd(r.worthNowUsd)}</span>
              <span className="text-xs text-[#8a877f]">worth today</span>
            </span>
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3 rounded-3xl border border-[#f2efe8]/10 bg-[#f2efe8]/[0.03] p-5">
        <label htmlFor="sol" className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#8a877f]">
          Buy back with (SOL)
        </label>
        <input
          id="sol"
          inputMode="decimal"
          value={sol}
          onChange={(e) => setSol(e.target.value.replace(/[^0-9.]/g, ""))}
          disabled={busy}
          className="rounded-2xl border border-[#f2efe8]/10 bg-transparent px-4 py-3 font-mono text-lg outline-none focus:border-[#4cc9f0]"
        />
        <div className="flex gap-2">
          {["0.01", "0.05", "0.1"].map((v) => (
            <button key={v} onClick={() => setSol(v)} disabled={busy} className="flex-1 rounded-xl border border-[#f2efe8]/10 py-1.5 font-mono text-xs hover:border-[#4cc9f0]">
              {v}
            </button>
          ))}
        </div>
        {connected ? (
          <button
            onClick={rejoin}
            disabled={busy || !picked}
            className="mt-2 rounded-2xl bg-[#f2efe8] px-6 py-3 font-semibold text-[#0d0d0c] transition hover:bg-[#4cc9f0] disabled:opacity-50"
          >
            {busy ? "Working..." : "Rejoin this timeline"}
          </button>
        ) : (
          <button
            onClick={() => setVisible(true)}
            className="mt-2 rounded-2xl bg-[#f2efe8] px-6 py-3 font-semibold text-[#0d0d0c] transition hover:bg-[#4cc9f0]"
          >
            Connect wallet
          </button>
        )}
        <p className="text-xs leading-relaxed text-[#8a877f]">
          Swaps SOL for this token through Jupiter. You approve every swap in your wallet. Prices move: you may get a different amount than when you sold. Not financial advice.
        </p>
        <div aria-live="polite" className="min-h-5 text-sm">
          {msg && <p className={phase === "error" ? "text-[#ff5a5f]" : phase === "done" ? "text-[#7bd88f]" : "text-[#4cc9f0]"}>{msg}</p>}
          {sig && (
            <a href={`https://solscan.io/tx/${sig}`} target="_blank" rel="noopener noreferrer" className="font-mono text-xs underline">
              View on Solscan
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
