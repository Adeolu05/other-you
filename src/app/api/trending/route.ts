import { connection, NextResponse } from "next/server";
import { fetchTrending } from "@/lib/coingecko";

// One shared result per server instance for 2 minutes keeps API use tiny.
const TTL = 2 * 60 * 1000;
let cached: { at: number; data: unknown } | null = null;

export async function GET() {
  await connection(); // always run at request time, never frozen at build
  if (cached && Date.now() - cached.at < TTL) return NextResponse.json(cached.data);
  try {
    const items = await fetchTrending();
    cached = { at: Date.now(), data: { items } };
    return NextResponse.json(cached.data);
  } catch (err) {
    console.error("trending failed:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ items: [] });
  }
}
