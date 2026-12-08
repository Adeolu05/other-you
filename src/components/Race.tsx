"use client";

import { useEffect, useState } from "react";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from "recharts";
import type { DayPoint } from "@/lib/types";
import { fmtUsd } from "@/lib/format";
import { useInView } from "./Reveal";

export const COLORS = { reality: "#ff5a5f", diamond: "#4cc9f0", oracle: "#f9c74f" };

/** The three timelines draw themselves day by day once scrolled into view. */
export default function Race({ series }: { series: DayPoint[] }) {
  const { ref, seen } = useInView<HTMLDivElement>(0.3);
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!seen) return;
    const ms = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 3200;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = ms === 0 ? 1 : Math.min(1, (now - start) / ms);
      setCount(Math.max(2, Math.round(series.length * p)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, series.length]);

  const visible = series.slice(0, count);
  const last = visible[visible.length - 1];
  const all = series.flatMap((p) => [p.reality, p.diamond, p.oracle]);
  const domain: [number, number] = [Math.min(0, ...all), Math.max(0, ...all)];

  return (
    <div ref={ref}>
      <div className="mb-3 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.15em] text-[#8a877f]">
        <span>{last ? new Date(last.ts).toDateString() : "Waiting"}</span>
        <span>
          Day {count} / {series.length}
        </span>
      </div>
      <div className="h-80 w-full sm:h-96">
        <ResponsiveContainer>
          <LineChart data={visible} margin={{ top: 8, right: 12, bottom: 4, left: 4 }}>
            <XAxis
              dataKey="ts"
              type="number"
              domain={[series[0]?.ts ?? 0, series[series.length - 1]?.ts ?? 1]}
              tickFormatter={(t) => new Date(t).toLocaleDateString(undefined, { month: "short" })}
              stroke="#5c5a54"
              fontSize={11}
              minTickGap={48}
            />
            <YAxis domain={domain} tickFormatter={(v) => fmtUsd(v)} stroke="#5c5a54" fontSize={11} width={64} />
            <ReferenceLine y={0} stroke="#3a3935" strokeDasharray="4 4" />
            <Tooltip
              contentStyle={{ background: "#0d0d0c", border: "1px solid #3a3935", borderRadius: 0, fontSize: 12, fontFamily: "var(--font-geist-mono)" }}
              labelFormatter={(t) => new Date(Number(t)).toDateString()}
              formatter={(v, name) => [fmtUsd(Number(v)), String(name)]}
            />
            <Line isAnimationActive={false} type="monotone" dataKey="diamond" name="Diamond You" stroke={COLORS.diamond} strokeWidth={2.5} dot={false} />
            <Line isAnimationActive={false} type="monotone" dataKey="oracle" name="Oracle You" stroke={COLORS.oracle} strokeWidth={2.5} dot={false} />
            <Line isAnimationActive={false} type="monotone" dataKey="reality" name="Reality You" stroke={COLORS.reality} strokeWidth={3} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
