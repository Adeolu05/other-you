import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { z } from "zod";
import { fmtUsd } from "@/lib/format";
import { VERDICTS } from "@/lib/personas";
import { decodeSpark, SPARK_RE, sparkPath } from "@/lib/spark";

// Every input is validated: this route draws whatever it is given.
const Params = z.object({
  f: z.enum(["x", "ig", "story"]).default("x"),
  r: z.coerce.number().finite(),
  d: z.coerce.number().finite(),
  o: z.coerce.number().finite(),
  v: z.enum(VERDICTS),
  w: z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{4}\.\.\.[1-9A-HJ-NP-Za-km-z]{4}$/),
  s: z.string().regex(SPARK_RE).optional(),
  n: z.coerce.number().int().min(0).max(100000).default(0),
});
type P = z.infer<typeof Params>;

const SIZES = { x: [1200, 630], ig: [1080, 1350], story: [1080, 1920] } as const;
const C = { reality: "#ff5a5f", diamond: "#4cc9f0", oracle: "#f9c74f", ink: "#f2efe8", dim: "#8a877f", bg: "#0d0d0c", paper: "#f2efe8", paperInk: "#141412" };

let fonts: Promise<Array<{ name: string; data: Buffer; style: "normal" | "italic"; weight: 400 | 500 }>> | null = null;
function loadFonts() {
  const dir = join(process.cwd(), "assets", "fonts");
  fonts ??= Promise.all([
    readFile(join(dir, "InstrumentSerif-Regular.woff")).then((data) => ({ name: "Serif", data, style: "normal" as const, weight: 400 as const })),
    readFile(join(dir, "InstrumentSerif-Italic.woff")).then((data) => ({ name: "Serif", data, style: "italic" as const, weight: 400 as const })),
    readFile(join(dir, "GeistMono-Regular.ttf")).then((data) => ({ name: "Mono", data, style: "normal" as const, weight: 400 as const })),
    readFile(join(dir, "GeistMono-Medium.ttf")).then((data) => ({ name: "Mono", data, style: "normal" as const, weight: 500 as const })),
  ]);
  return fonts;
}

export async function GET(req: Request) {
  const parsed = Params.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return new Response("Bad card parameters", { status: 400 });
  const p = parsed.data;
  const [width, height] = SIZES[p.f];
  return new ImageResponse(p.f === "x" ? <XCard p={p} /> : <Receipt p={p} tall={p.f === "story"} />, {
    width,
    height,
    fonts: await loadFonts(),
    headers: { "cache-control": "public, max-age=86400, immutable" },
  });
}

function Spark({ s, w, h }: { s?: string; w: number; h: number }) {
  if (!s) return null;
  const [r, d, o] = decodeSpark(s);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <path d={sparkPath(d, w, h)} fill="none" stroke={C.diamond} strokeWidth={4} />
      <path d={sparkPath(o, w, h)} fill="none" stroke={C.oracle} strokeWidth={4} />
      <path d={sparkPath(r, w, h)} fill="none" stroke={C.reality} strokeWidth={6} />
    </svg>
  );
}

/** Landscape for X: newspaper masthead, verdict, real chart, three figures. */
function XCard({ p }: { p: P }) {
  const rows: Array<[string, string, number]> = [
    ["Reality", C.reality, p.r],
    ["Diamond", C.diamond, p.d],
    ["Oracle", C.oracle, p.o],
  ];
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: C.bg, color: C.ink, padding: "44px 56px", fontFamily: "Mono" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 18, color: C.dim, letterSpacing: 2, borderBottom: `2px solid ${C.ink}`, paddingBottom: 14 }}>
        <span>THE MULTIVERSE TIMES</span>
        <span>{p.w}</span>
      </div>
      <div style={{ display: "flex", flex: 1, marginTop: 28, gap: 40 }}>
        <div style={{ display: "flex", flexDirection: "column", width: 520 }}>
          <span style={{ fontSize: 18, color: C.dim, letterSpacing: 2 }}>VERDICT</span>
          <span style={{ fontFamily: "Serif", fontSize: 92, lineHeight: 0.95, marginTop: 10 }}>{p.v}</span>
          <span style={{ fontFamily: "Serif", fontStyle: "italic", fontSize: 30, color: C.dim, marginTop: 18 }}>
            Three of me traded the same wallet.
          </span>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", borderLeft: `1px solid #2a2926`, paddingLeft: 32 }}>
          <Spark s={p.s} w={520} h={240} />
        </div>
      </div>
      <div style={{ display: "flex", borderTop: `1px solid #2a2926`, paddingTop: 18, gap: 24 }}>
        {rows.map(([name, col, val]) => (
          <div key={name} style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <span style={{ fontSize: 16, color: col, letterSpacing: 2 }}>{name.toUpperCase()} YOU</span>
            <span style={{ fontFamily: "Serif", fontSize: 48, lineHeight: 1, marginTop: 6 }}>{fmtUsd(val)}</span>
          </div>
        ))}
        <span style={{ fontSize: 15, color: C.dim, alignSelf: "flex-end" }}>DATA: COINGECKO</span>
      </div>
    </div>
  );
}

/** Portrait for Instagram and Status: a thermal receipt from the multiverse. */
function Receipt({ p, tall }: { p: P; tall: boolean }) {
  const line = (label: string, val: string, color?: string) => (
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: tall ? 40 : 36, marginTop: 14 }}>
      <span style={{ color: color ?? C.paperInk }}>{label}</span>
      <span>{val}</span>
    </div>
  );
  const dash = <div style={{ display: "flex", fontSize: 30, color: "#9a968c", marginTop: 18, overflow: "hidden", whiteSpace: "nowrap" }}>{"- ".repeat(40)}</div>;
  const best = Math.max(p.r, p.d, p.o);
  const winner = best === p.r ? "REALITY" : best === p.d ? "DIAMOND" : "ORACLE";
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: C.bg, fontFamily: "Mono" }}>
      {tall && (
        <span style={{ display: "flex", fontFamily: "Serif", fontSize: 72, color: C.ink, marginBottom: 48, lineHeight: 1 }}>
          I met the me that <span style={{ fontStyle: "italic", color: C.diamond, marginLeft: 16 }}>never sold.</span>
        </span>
      )}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: 860,
          background: C.paper,
          color: C.paperInk,
          padding: tall ? "72px 64px" : "56px 60px",
          transform: "rotate(-1.2deg)",
          boxShadow: "0 40px 80px rgba(0,0,0,0.5)",
        }}
      >
        <span style={{ display: "flex", justifyContent: "center", fontFamily: "Serif", fontSize: tall ? 84 : 74, lineHeight: 1 }}>Other You</span>
        <span style={{ display: "flex", justifyContent: "center", fontSize: 22, letterSpacing: 4, marginTop: 10, color: "#5c5a54" }}>MULTIVERSE RECEIPT</span>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, marginTop: 24, color: "#5c5a54" }}>
          <span>WALLET {p.w}</span>
          <span>{p.n > 0 ? `${p.n} TRADES` : ""}</span>
        </div>
        {dash}
        {line("REALITY YOU", fmtUsd(p.r), C.reality)}
        {line("DIAMOND YOU", fmtUsd(p.d), "#1d8fb5")}
        {line("ORACLE YOU", fmtUsd(p.o), "#b8860b")}
        {dash}
        {line("HOLD VS ME", fmtUsd(p.d - p.r))}
        {line("TOPS VS ME", fmtUsd(p.o - p.r))}
        {line("BEST TIMELINE", winner)}
        {dash}
        {p.s && (
          <div style={{ display: "flex", justifyContent: "center", marginTop: 28 }}>
            <Spark s={p.s} w={700} h={tall ? 300 : 220} />
          </div>
        )}
        <span style={{ display: "flex", justifyContent: "center", fontFamily: "Serif", fontStyle: "italic", fontSize: tall ? 76 : 64, marginTop: 32, lineHeight: 1 }}>
          {p.v}
        </span>
        <span style={{ display: "flex", justifyContent: "center", fontSize: 22, marginTop: 26, color: "#5c5a54" }}>THANK YOU FOR TRADING IN THIS UNIVERSE</span>
        <span style={{ display: "flex", justifyContent: "center", fontSize: 20, marginTop: 8, color: "#5c5a54" }}>DATA: COINGECKO · NOT FINANCIAL ADVICE</span>
      </div>
      {tall && <span style={{ display: "flex", fontSize: 26, color: C.dim, letterSpacing: 4, marginTop: 56 }}>MEET YOURS · OTHER YOU</span>}
    </div>
  );
}
