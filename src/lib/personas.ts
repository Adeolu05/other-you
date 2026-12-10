import type { Multiverse } from "./types";
import { fmtUsd } from "./format";

export type Universe = "reality" | "diamond" | "oracle";

/** One line per timeline, written from that version of you, using real numbers. */
export function personaLine(u: Universe, m: Multiverse): string {
  const { reality, diamond, oracle } = m.now;
  const dGap = diamond - reality;
  const oGap = oracle - reality;
  if (u === "diamond") {
    return dGap > 0
      ? `I never sold. I'm ${fmtUsd(dGap)} ahead of you. Patience looks good on me.`
      : `I held everything. I'm ${fmtUsd(-dGap)} behind you. Your sells saved us.`;
  }
  if (u === "oracle") {
    return oGap > 1
      ? `I sold every top. ${fmtUsd(oGap)} ahead of you. Hindsight is my only skill.`
      : `Even perfect timing barely beats you. Respect.`;
  }
  if (dGap < 0 && reality < 0) return `I lost money, but my sells stopped ${fmtUsd(-dGap)} more of it.`;
  if (dGap < 0) return `I sold, and it worked. ${fmtUsd(-dGap)} better than holding.`;
  return `I sold too early, and Diamond Me won't let me forget it.`;
}

export const UNIVERSES: Array<{ key: Universe; name: string; tag: string; color: string }> = [
  { key: "reality", name: "Reality You", tag: "What actually happened", color: "#ff5a5f" },
  { key: "diamond", name: "Diamond You", tag: "Never sold a thing", color: "#4cc9f0" },
  { key: "oracle", name: "Oracle You", tag: "Sold every top, in hindsight", color: "#f9c74f" },
];

export const VERDICTS = ["Certified Paper Hands", "Accidental Genius", "Balanced Trader", "Damage Control", "No trades found"] as const;
