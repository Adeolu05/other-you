import "server-only";

// Docs: https://developers.jup.ag/docs/swap/order-and-execute
const BASE = "https://api.jup.ag/swap/v2";
export const SOL_MINT = "So11111111111111111111111111111111111111112";

function headers(): Record<string, string> {
  const h: Record<string, string> = { accept: "application/json" };
  // Optional: keyless works at a low rate limit. Add a free key for more.
  if (process.env.JUPITER_API_KEY) h["x-api-key"] = process.env.JUPITER_API_KEY;
  return h;
}

export interface JupOrder {
  transaction: string | null;
  requestId: string;
  outAmount?: string;
  errorCode?: number;
  errorMessage?: string;
}

export async function getOrder(outputMint: string, lamports: number, taker: string): Promise<JupOrder> {
  const url = new URL(BASE + "/order");
  url.searchParams.set("inputMint", SOL_MINT);
  url.searchParams.set("outputMint", outputMint);
  url.searchParams.set("amount", String(lamports));
  url.searchParams.set("taker", taker);
  const res = await fetch(url, { headers: headers(), cache: "no-store" });
  if (!res.ok) throw new Error(`Jupiter order ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json() as Promise<JupOrder>;
}

export interface JupExecute {
  status: "Success" | "Failed";
  signature?: string;
  code?: number;
  error?: string;
}

export async function execute(signedTransaction: string, requestId: string): Promise<JupExecute> {
  const res = await fetch(BASE + "/execute", {
    method: "POST",
    headers: { ...headers(), "content-type": "application/json" },
    body: JSON.stringify({ signedTransaction, requestId }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Jupiter execute ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json() as Promise<JupExecute>;
}
