"use client";

import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import type { DayPoint } from "@/lib/types";
import { fmtUsd } from "@/lib/format";

export const COLORS = { reality: "#f43f5e", diamond: "#38bdf8", oracle: "#facc15" };

export default function Race({ series }: { series: DayPoint[] }) {
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer>
        <LineChart data={series} margin={{ top: 8, right: 16, bottom: 8, left: 8 }}>
          <XAxis
            dataKey="ts"
            tickFormatter={(t) => new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
            stroke="#71717a"
            fontSize={12}
            minTickGap={40}
          />
          <YAxis tickFormatter={(v) => fmtUsd(v)} stroke="#71717a" fontSize={12} width={70} />
          <Tooltip
            contentStyle={{ background: "#18181b", border: "1px solid #3f3f46", borderRadius: 12 }}
            labelFormatter={(t) => new Date(Number(t)).toDateString()}
            formatter={(v) => fmtUsd(Number(v))}
          />
          <Legend />
          <Line type="monotone" dataKey="reality" name="Reality You" stroke={COLORS.reality} strokeWidth={2.5} dot={false} />
          <Line type="monotone" dataKey="diamond" name="Diamond You" stroke={COLORS.diamond} strokeWidth={2.5} dot={false} />
          <Line type="monotone" dataKey="oracle" name="Oracle You" stroke={COLORS.oracle} strokeWidth={2.5} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
