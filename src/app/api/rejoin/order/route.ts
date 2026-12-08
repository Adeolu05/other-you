import { NextResponse } from "next/server";
import { z } from "zod";
import { getOrder, SOL_MINT } from "@/lib/jupiter";

const Base58 = z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/);
const Params = z.object({
  token: Base58.refine((t) => t !== SOL_MINT, "Pick a token, not SOL"),
  taker: Base58,
  // Hard cap per swap: this is a demo of rejoining a timeline, not a trading terminal.
  sol: z.coerce.number().min(0.001).max(5),
});

export async function GET(req: Request) {
  const parsed = Params.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return NextResponse.json({ error: "Invalid swap request." }, { status: 400 });
  const { token, taker, sol } = parsed.data;
  try {
    const order = await getOrder(token, Math.round(sol * 1e9), taker);
    if (!order.transaction) {
      return NextResponse.json({ error: order.errorMessage ?? "No route for this token right now." }, { status: 422 });
    }
    return NextResponse.json({ transaction: order.transaction, requestId: order.requestId, outAmount: order.outAmount });
  } catch (err) {
    console.error("rejoin order failed:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Could not get a quote right now. Try again shortly." }, { status: 502 });
  }
}
