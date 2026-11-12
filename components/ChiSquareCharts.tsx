"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useEffect, useRef, useState } from "react";
import type { VariationResult } from "@/lib/stats/test";
import { chiSquarePdf } from "@/lib/stats/chiSquare";
import { fmtNum, fmtPct } from "@/lib/format";

function Frame({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <figure className="rounded-xl border border-line bg-surface p-5 shadow-sm">
      <figcaption className="mb-3">
        <div className="text-[15px] font-semibold">{title}</div>
        {subtitle && <div className="mt-0.5 text-xs text-muted">{subtitle}</div>}
      </figcaption>
      {children}
    </figure>
  );
}

/** Width of an element, tracked with ResizeObserver (0 until measured). */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Chart A: conversion rate with 95% CI per variation, control rate as a dashed reference. */
export function RateCiChart({ variations, significantIdx }: { variations: VariationResult[]; significantIdx: Set<number> }) {
  const [box, measured] = useWidth<HTMLDivElement>();
  const W = measured || 720;
  // Narrow screens: names and values sit above each interval instead of beside it.
  const compact = W < 560;
  const left = compact ? 8 : 130;
  const right = compact ? W - 8 : W - 150;
  const rowH = compact ? 60 : 52;
  const y0 = compact ? 36 : 28;
  const H = y0 + rowH * variations.length + 30;
  const lows = variations.map((v) => v.rateCi[0]);
  const highs = variations.map((v) => v.rateCi[1]);
  let lo = Math.max(0, Math.min(...lows));
  let hi = Math.min(1, Math.max(...highs));
  const pad = (hi - lo) * 0.15 || 0.01;
  lo = Math.max(0, lo - pad);
  hi = Math.min(1, hi + pad);
  const X = (p: number) => left + ((p - lo) / (hi - lo)) * (right - left);
  const step = niceStep((hi - lo) / (compact ? 3 : 5));
  const ticks: number[] = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-12; t += step) ticks.push(t);
  const control = variations[0];
  const digits = step < 0.001 ? 2 : 1;
  const gridTop = y0 - (compact ? 28 : 16);

  return (
    <Frame title="variation별 전환율과 95% 신뢰구간" subtitle="점선은 대조군 전환율 · 판정은 χ² 검정 결과를 따릅니다.">
      <div ref={box}>
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block max-w-full" role="img" aria-label="variation별 전환율과 95% 신뢰구간">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={X(t)} x2={X(t)} y1={gridTop} y2={H - 26} stroke="var(--chart-grid)" />
              <text x={X(t)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--muted)">
                {fmtPct(t, digits)}
              </text>
            </g>
          ))}
          <line x1={X(control.rate)} x2={X(control.rate)} y1={gridTop} y2={H - 26} stroke="var(--chart-ref)" strokeDasharray="5 4" />
          {variations.map((v, i) => {
            const y = y0 + rowH * i + rowH / 2 - (compact ? 4 : 8);
            const accent = significantIdx.has(i);
            const c = accent ? "var(--accent)" : "var(--chart-muted)";
            const name = v.name.length > 16 ? `${v.name.slice(0, 15)}…` : v.name;
            const value = `${fmtPct(v.rate, 2)} [${fmtPct(v.rateCi[0], 1)}–${fmtPct(v.rateCi[1], 1)}]`;
            return (
              <g key={i}>
                {compact ? (
                  <>
                    <text x={left} y={y - 14} fontSize="12.5" fontWeight={600} fill="var(--fg)">
                      {name}
                    </text>
                    <text x={right} y={y - 14} textAnchor="end" fontSize="12" fontWeight={accent ? 600 : 400} fill="var(--fg)">
                      {value}
                    </text>
                  </>
                ) : (
                  <>
                    <text x={8} y={y + 4} fontSize="13" fontWeight={600} fill="var(--fg)">
                      {name}
                    </text>
                    <text x={X(v.rateCi[1]) + 12} y={y + 4} fontSize="12" fontWeight={accent ? 600 : 400} fill="var(--fg)">
                      {value}
                    </text>
                  </>
                )}
                <line x1={X(v.rateCi[0])} x2={X(v.rateCi[1])} y1={y} y2={y} stroke={c} strokeWidth={2} />
                <line x1={X(v.rateCi[0])} x2={X(v.rateCi[0])} y1={y - 6} y2={y + 6} stroke={c} strokeWidth={2} />
                <line x1={X(v.rateCi[1])} x2={X(v.rateCi[1])} y1={y - 6} y2={y + 6} stroke={c} strokeWidth={2} />
                <circle cx={X(v.rate)} cy={y} r={6} fill={c}>
                  <title>{`${v.name}: ${fmtPct(v.rate, 2)} (95% CI ${fmtPct(v.rateCi[0], 2)}–${fmtPct(v.rateCi[1], 2)})`}</title>
                </circle>
              </g>
            );
          })}
        </svg>
      </div>
    </Frame>
  );
}

function niceStep(raw: number): number {
  const pow = 10 ** Math.floor(Math.log10(raw));
  const f = raw / pow;
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * pow;
}

/** Chart B: χ² density with the rejection region shaded and the observed statistic marked. */
export function ChiDistributionChart({
  df,
  statistic,
  critical,
  alpha,
  pValue,
}: {
  df: number;
  statistic: number;
  critical: number;
  alpha: number;
  pValue: number;
}) {
  const rawMax = Math.max(critical * 2, statistic * 1.15, df + 4);
  const xStep = niceStep(rawMax / 5);
  const xMax = Math.ceil(rawMax / xStep) * xStep;
  const xTicks = Array.from({ length: Math.round(xMax / xStep) + 1 }, (_, i) => i * xStep);
  const start = df <= 2 ? 0.02 * xMax : 0;
  const data = [];
  for (let i = 0; i <= 200; i++) {
    const x = start + ((xMax - start) * i) / 200;
    const y = chiSquarePdf(x, df);
    data.push({ x, y, reject: x >= critical ? y : null });
  }
  const yCap = Math.max(...data.filter((d) => d.x >= Math.min(0.5, xMax / 10)).map((d) => d.y)) * 1.1;
  const sig = statistic >= critical;

  return (
    <Frame
      title={`카이제곱 분포 (자유도 ${df})`}
      subtitle={`음영은 α ${fmtNum(alpha * 100)}% 기각역 · p-value는 관측 χ² 오른쪽 꼬리 면적입니다.`}
    >
      <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
        <span className="flex items-center gap-1.5 font-semibold">
          <span className="inline-block h-3 w-0.5" style={{ background: sig ? "var(--accent)" : "var(--fg)" }} />
          관측 χ² {fmtNum(statistic, 2)} (p {pValue < 0.0001 ? `= ${pValue.toExponential(1)}` : `= ${fmtNum(pValue, 4)}`})
        </span>
        <span className="flex items-center gap-1.5 text-muted">
          <span className="inline-block h-0 w-3 border-t border-dashed" style={{ borderColor: "var(--chart-ref)" }} />
          임계값 {fmtNum(critical, 2)}
        </span>
        <span className="flex items-center gap-1.5 text-muted">
          <span className="inline-block h-2.5 w-3 rounded-sm" style={{ background: "var(--bad)", opacity: 0.25 }} />
          기각역
        </span>
      </div>
      <div style={{ height: 260 }} role="img" aria-label="카이제곱 분포와 기각역">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 24, right: 24, bottom: 20, left: 8 }}>
            <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
            <XAxis
              dataKey="x"
              type="number"
              domain={[0, xMax]}
              ticks={xTicks}
              tickFormatter={(v) => fmtNum(v, 1)}
              tick={{ fontSize: 11 }}
              stroke="var(--line)"
              label={{ value: "χ²", position: "insideBottomRight", offset: -12, fontSize: 11 }}
            />
            <YAxis
              type="number"
              domain={[0, yCap]}
              allowDataOverflow
              tickFormatter={(v) => fmtNum(v, 2)}
              tick={{ fontSize: 11 }}
              stroke="var(--line)"
              width={48}
            />
            <Tooltip
              content={({ active, payload }) =>
                active && payload?.length ? (
                  <div className="rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs shadow">
                    χ² = {fmtNum((payload[0].payload as { x: number }).x, 2)}
                  </div>
                ) : null
              }
            />
            <Area type="monotone" dataKey="y" stroke="var(--chart-muted)" strokeWidth={2} fill="none" isAnimationActive={false} />
            <Area
              type="monotone"
              dataKey="reject"
              stroke="none"
              fill="var(--bad)"
              fillOpacity={0.18}
              connectNulls={false}
              isAnimationActive={false}
            />
            <ReferenceLine
              x={critical}
              stroke="var(--chart-ref)"
              strokeDasharray="5 4"
            />
            <ReferenceLine x={Math.min(statistic, xMax)} stroke={sig ? "var(--accent)" : "var(--fg)"} strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Frame>
  );
}
