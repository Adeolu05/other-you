import type { DayPoint } from "./types";

export const SPARK_POINTS = 32;
const KEYS = ["reality", "diamond", "oracle"] as const;

/**
 * Downsample the three timelines to SPARK_POINTS each and scale them to
 * 0..99 on one shared axis, so a share card can draw the real shape from
 * a short URL. Format: "r,r,r|d,d,d|o,o,o".
 */
export function encodeSpark(series: DayPoint[]): string {
  if (series.length === 0) return "";
  const idx = Array.from({ length: SPARK_POINTS }, (_, i) =>
    Math.round((i * (series.length - 1)) / (SPARK_POINTS - 1)),
  );
  const pts = idx.map((i) => series[i]);
  const all = pts.flatMap((p) => KEYS.map((k) => p[k]));
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const span = hi - lo || 1;
  return KEYS.map((k) => pts.map((p) => Math.round(((p[k] - lo) / span) * 99)).join(",")).join("|");
}

const LINE = `\\d{1,2}(?:,\\d{1,2}){${SPARK_POINTS - 1}}`;
export const SPARK_RE = new RegExp(`^${LINE}\\|${LINE}\\|${LINE}$`);

export function decodeSpark(s: string): number[][] {
  return s.split("|").map((line) => line.split(",").map(Number));
}

/** SVG path for one line in a w x h box (0 at the bottom). */
export function sparkPath(values: number[], w: number, h: number): string {
  const step = w / (values.length - 1);
  return values
    .map((v, i) => `${i === 0 ? "M" : "L"}${(i * step).toFixed(1)},${(h - (v / 99) * h).toFixed(1)}`)
    .join(" ");
}
