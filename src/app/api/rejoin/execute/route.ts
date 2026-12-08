import { NextResponse } from "next/server";
import { z } from "zod";
import { execute } from "@/lib/jupiter";

const Body = z.object({
  signedTransaction: z.string().regex(/^[A-Za-z0-9+/=]+$/).max(4000),
  requestId: z.string().min(1).max(200),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid transaction." }, { status: 400 });
  try {
    const r = await execute(parsed.data.signedTransaction, parsed.data.requestId);
    if (r.status !== "Success" || !r.signature) {
      return NextResponse.json({ error: r.error ?? "The swap did not go through. Nothing was spent." }, { status: 422 });
    }
    return NextResponse.json({ signature: r.signature });
  } catch (err) {
    console.error("rejoin execute failed:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Could not submit the swap. Check your wallet before retrying." }, { status: 502 });
  }
}
