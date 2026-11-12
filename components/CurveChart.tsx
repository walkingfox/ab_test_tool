"use client";

import type { ReactNode } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface Point {
  x: number;
  y: number;
}

export interface Marker {
  x: number;
  y: number;
  label: string;
  accent?: boolean;
}

export interface RefLine {
  axis: "x" | "y";
  value: number;
  label: string;
}

/**
 * A single grey curve with highlighted markers and dashed reference lines.
 * Follows the "grey first, one accent" convention from the PRD charts.
 */
export function CurveChart({
  title,
  subtitle,
  data,
  markers = [],
  refs = [],
  xLabel,
  yLabel,
  xFormat,
  yFormat,
  tooltip,
  yDomain,
  xDomain,
  height = 280,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  data: Point[];
  markers?: Marker[];
  refs?: RefLine[];
  xLabel: string;
  yLabel: string;
  xFormat: (v: number) => string;
  yFormat: (v: number) => string;
  tooltip: (p: Point) => string;
  yDomain?: [number | "auto", number | "auto"];
  xDomain?: [number | "auto", number | "auto"];
  height?: number;
}) {
  return (
    <figure className="rounded-xl border border-line bg-surface p-5 shadow-sm">
      <figcaption className="mb-3">
        <div className="text-[15px] font-semibold">{title}</div>
        {subtitle && <div className="mt-0.5 text-xs text-muted">{subtitle}</div>}
      </figcaption>
      <div style={{ height }} role="img" aria-label={typeof title === "string" ? title : yLabel}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 16, right: 24, bottom: 24, left: 8 }}>
            <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
            <XAxis
              dataKey="x"
              type="number"
              domain={xDomain ?? ["dataMin", "dataMax"]}
              tickFormatter={xFormat}
              tick={{ fontSize: 11 }}
              stroke="var(--line)"
              label={{ value: xLabel, position: "insideBottomRight", offset: -16, fontSize: 11 }}
            />
            <YAxis
              type="number"
              domain={yDomain ?? [0, "auto"]}
              tickFormatter={yFormat}
              tick={{ fontSize: 11 }}
              stroke="var(--line)"
              width={64}
              label={{ value: yLabel, angle: -90, position: "insideLeft", offset: 4, fontSize: 11, style: { textAnchor: "middle" } }}
            />
            <Tooltip
              cursor={{ stroke: "var(--chart-ref)", strokeDasharray: "3 3" }}
              content={({ active, payload }) =>
                active && payload?.length ? (
                  <div className="rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs shadow">
                    {tooltip(payload[0].payload as Point)}
                  </div>
                ) : null
              }
            />
            {refs.map((r) =>
              r.axis === "x" ? (
                <ReferenceLine
                  key={`x-${r.label}`}
                  x={r.value}
                  stroke="var(--chart-ref)"
                  strokeDasharray="5 4"
                  label={{ value: r.label, position: "insideTopRight", fontSize: 11 }}
                />
              ) : (
                <ReferenceLine
                  key={`y-${r.label}`}
                  y={r.value}
                  stroke="var(--chart-ref)"
                  strokeDasharray="5 4"
                  label={{ value: r.label, position: "insideTopLeft", fontSize: 11 }}
                />
              ),
            )}
            <Line
              type="monotone"
              dataKey="y"
              stroke="var(--chart-muted)"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
            {markers.map((m) => (
              <ReferenceDot
                key={m.label}
                x={m.x}
                y={m.y}
                r={m.accent ? 6 : 4.5}
                fill={m.accent ? "var(--accent)" : "var(--chart-muted)"}
                stroke="var(--surface)"
                strokeWidth={1.5}
                label={{
                  value: m.label,
                  position: m.accent ? "right" : "bottom",
                  offset: 10,
                  fontSize: 12,
                  fontWeight: m.accent ? 600 : 400,
                  fill: "var(--fg)",
                }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
