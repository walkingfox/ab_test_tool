"use client";

import { useMemo } from "react";
import { AlphaPicker } from "./DesignFields";
import { ChiDistributionChart, RateCiChart } from "./ChiSquareCharts";
import { Badge, CalcLayout, Card, Checkbox, CopyButtons, Notice } from "./ui";
import { chiSquareTest, type VariationInput } from "@/lib/stats/test";
import { chiSquareCritical } from "@/lib/stats/chiSquare";
import { fmtInt, fmtNum, fmtP, fmtPct, fmtPp, fmtSignedPct } from "@/lib/format";
import { num, useUrlState, type Codec } from "@/lib/url-state";

interface Row {
  name: string;
  visitors: number;
  conversions: number;
}

interface State {
  rows: Row[];
  alpha: number;
  yates: boolean;
}

const DEFAULT_ROWS: Row[] = [
  { name: "A (대조군)", visitors: 10000, conversions: 500 },
  { name: "B", visitors: 10000, conversions: 580 },
];

const codec: Codec<State> = {
  parse: (p) => {
    const raw = p.get("v");
    let rows = DEFAULT_ROWS;
    if (raw) {
      const parsed = raw.split("|").map((chunk) => {
        const [name, visitors, conversions] = chunk.split("~");
        return { name: name ?? "", visitors: Number(visitors), conversions: Number(conversions) };
      });
      if (parsed.length >= 2 && parsed.length <= 10) rows = parsed;
    }
    return { rows, alpha: num(p, "alpha", 5), yates: p.get("yates") === "1" };
  },
  serialize: (s) => {
    const p = new URLSearchParams();
    p.set(
      "v",
      s.rows
        .map((r) => [r.name.replace(/[|~]/g, " "), Number.isFinite(r.visitors) ? r.visitors : "", Number.isFinite(r.conversions) ? r.conversions : ""].join("~"))
        .join("|"),
    );
    p.set("alpha", String(s.alpha));
    p.set("yates", s.yates ? "1" : "0");
    return p;
  },
};

function rowError(r: Row): string | null {
  const intOk = (v: number) => Number.isInteger(v) && v >= 0;
  if (!intOk(r.visitors) || !intOk(r.conversions)) return "0 이상의 정수를 입력하세요.";
  if (r.visitors === 0) return "방문자 수는 1 이상이어야 합니다.";
  if (r.conversions > r.visitors) return "전환 수가 방문자 수보다 클 수 없습니다.";
  return null;
}

const nextName = (i: number) => String.fromCharCode(65 + i);

export default function ChiSquareCalculator() {
  const [state, setState] = useUrlState("/chi-square", codec);
  const set = (patch: Partial<State>) => setState({ ...state, ...patch });
  const setRow = (i: number, patch: Partial<Row>) =>
    set({ rows: state.rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) });

  const errors = state.rows.map(rowError);
  const alphaError = !Number.isFinite(state.alpha) || state.alpha < 0.1 || state.alpha > 20 ? "0.1–20% 사이로 입력하세요." : null;
  const totalConv = state.rows.reduce((s, r) => s + r.conversions, 0);
  const totalNon = state.rows.reduce((s, r) => s + r.visitors - r.conversions, 0);
  const degenerate = errors.every((e) => !e) && (totalConv === 0 || totalNon === 0);
  const valid = errors.every((e) => !e) && !alphaError && !degenerate;
  const alpha = state.alpha / 100;

  const result = useMemo(
    () =>
      valid
        ? chiSquareTest(
            state.rows.map((r, i): VariationInput => ({ ...r, name: r.name.trim() || nextName(i) })),
            alpha,
            state.yates,
          )
        : null,
    [valid, state.rows, alpha, state.yates],
  );
  const critical = result ? chiSquareCritical(alpha, result.df) : NaN;
  const k = state.rows.length;

  // Accent the variations whose CI of the difference excludes 0 when the overall test is significant.
  const sigIdx = useMemo(() => {
    const s = new Set<number>();
    if (result?.significant) {
      result.variations.forEach((v, i) => {
        if (v.diffCi && (v.diffCi[0] > 0 || v.diffCi[1] < 0)) s.add(i);
      });
    }
    return s;
  }, [result]);

  const copyText = result
    ? [
        `카이제곱 검정: χ² = ${result.statistic.toFixed(3)}, 자유도 ${result.df}, p = ${fmtP(result.pValue)} → ${
          result.significant ? `α ${fmtNum(state.alpha)}%에서 유의한 차이` : "유의한 차이 없음"
        }`,
        ...result.variations.map(
          (v, i) =>
            `- ${v.name}: ${fmtInt(v.conversions)} / ${fmtInt(v.visitors)} = ${fmtPct(v.rate, 2)}${
              i > 0 && v.lift !== null ? ` (lift ${fmtSignedPct(v.lift)}, 차이 95% CI ${fmtPp(v.diffCi![0])} ~ ${fmtPp(v.diffCi![1])})` : ""
            }`,
        ),
      ].join("\n")
    : "";

  const cell = "rounded-md border border-line bg-bg px-2 py-1.5 text-sm tabular-nums outline-none focus:ring-2 focus:ring-accent/40 w-full min-w-0";

  return (
    <CalcLayout
      inputs={
        <Card title="입력">
          <div className="space-y-4">
            <div>
              <div className="mb-2 grid grid-cols-[1fr_1fr_1fr_24px] gap-2 text-xs font-medium text-muted">
                <span>이름</span>
                <span>방문자 수</span>
                <span>전환 수</span>
                <span />
              </div>
              <div className="space-y-2">
                {state.rows.map((r, i) => (
                  <div key={i}>
                    <div className="grid grid-cols-[1fr_1fr_1fr_24px] items-center gap-2">
                      <input
                        aria-label={`${i + 1}번째 variation 이름`}
                        className={cell}
                        value={r.name}
                        onChange={(e) => setRow(i, { name: e.target.value })}
                      />
                      <input
                        aria-label={`${r.name || nextName(i)} 방문자 수`}
                        type="number"
                        inputMode="numeric"
                        className={cell}
                        value={Number.isFinite(r.visitors) ? r.visitors : ""}
                        onChange={(e) => setRow(i, { visitors: e.target.value === "" ? NaN : Number(e.target.value) })}
                      />
                      <input
                        aria-label={`${r.name || nextName(i)} 전환 수`}
                        type="number"
                        inputMode="numeric"
                        className={cell}
                        value={Number.isFinite(r.conversions) ? r.conversions : ""}
                        onChange={(e) => setRow(i, { conversions: e.target.value === "" ? NaN : Number(e.target.value) })}
                      />
                      <button
                        type="button"
                        aria-label={`${r.name || nextName(i)} 삭제`}
                        disabled={k <= 2}
                        onClick={() => set({ rows: state.rows.filter((_, j) => j !== i) })}
                        className="text-muted hover:text-bad disabled:opacity-30"
                      >
                        ×
                      </button>
                    </div>
                    {errors[i] && <p className="mt-1 text-xs text-bad">{errors[i]}</p>}
                  </div>
                ))}
              </div>
              <button
                type="button"
                disabled={k >= 10}
                onClick={() => set({ rows: [...state.rows, { name: nextName(k), visitors: NaN, conversions: NaN }] })}
                className="mt-3 rounded-lg border border-dashed border-line px-3 py-1.5 text-sm text-muted hover:text-fg disabled:opacity-40"
              >
                + variation 추가
              </button>
              <p className="mt-2 text-xs text-muted">첫 번째 행을 대조군으로 사용합니다.</p>
            </div>
            <AlphaPicker value={state.alpha} onChange={(a) => set({ alpha: a })} error={alphaError ?? undefined} />
            <Checkbox
              label="Yates 연속성 보정"
              checked={state.yates && k === 2}
              disabled={k !== 2}
              onChange={(yates) => set({ yates })}
              info="2×2 표에서 작은 표본일 때 χ²가 과대평가되는 것을 보정합니다. 보수적인 결과를 냅니다."
            />
            <button
              type="button"
              onClick={() => setState({ rows: DEFAULT_ROWS, alpha: 5, yates: false })}
              className="text-xs text-muted underline-offset-2 hover:text-fg hover:underline"
            >
              기본값으로 초기화
            </button>
          </div>
        </Card>
      }
      results={
        result ? (
          <>
            <Card>
              <div
                className={`rounded-lg px-4 py-3 text-base font-semibold ${
                  result.significant ? "bg-good/12 text-good" : "bg-line/50 text-fg"
                }`}
              >
                {result.significant
                  ? `통계적으로 유의한 차이가 있습니다 (p < ${fmtNum(state.alpha)}%)`
                  : `유의한 차이가 없습니다 (p ≥ ${fmtNum(state.alpha)}%)`}
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-4 text-sm">
                <div>
                  <dt className="text-xs text-muted">χ² 통계량</dt>
                  <dd className="text-xl font-semibold tabular-nums">{result.statistic.toFixed(3)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">자유도</dt>
                  <dd className="text-xl font-semibold tabular-nums">{result.df}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">p-value</dt>
                  <dd className="text-xl font-semibold tabular-nums">{fmtP(result.pValue)}</dd>
                </div>
              </dl>
              {result.yates && <p className="mt-2 text-xs text-muted">Yates 연속성 보정 적용</p>}

              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[520px] text-sm tabular-nums">
                  <thead>
                    <tr className="border-b border-line text-left text-xs text-muted">
                      <th className="py-1.5 font-medium">variation</th>
                      <th className="py-1.5 text-right font-medium">전환율</th>
                      <th className="py-1.5 text-right font-medium">상대 lift</th>
                      <th className="py-1.5 text-right font-medium">차이 95% CI</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.variations.map((v, i) => (
                      <tr key={i} className="border-b border-line/60 last:border-0">
                        <td className="py-1.5 font-medium">
                          {v.name} {i === 0 && <Badge tone="neutral">대조군</Badge>}
                        </td>
                        <td className="py-1.5 text-right">{fmtPct(v.rate, 2)}</td>
                        <td className="py-1.5 text-right">{v.lift === null ? "—" : fmtSignedPct(v.lift)}</td>
                        <td className="py-1.5 text-right">
                          {v.diffCi ? `${fmtPp(v.diffCi[0])} ~ ${fmtPp(v.diffCi[1])}` : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 space-y-2">
                {result.lowExpectedCells > 0 && (
                  <Notice tone="warn">
                    기대 빈도가 5 미만인 셀이 {result.lowExpectedCells}개 있습니다. 카이제곱 근사가 부정확할 수 있으니 Fisher 정확 검정을 권장합니다.
                  </Notice>
                )}
                {k >= 3 && result.significant && (
                  <Notice tone="info">
                    3개 이상 variation에서 유의하다는 것은 “적어도 하나가 다르다”는 뜻입니다. 어느 쌍이 다른지는 사후 비교가 필요합니다.
                  </Notice>
                )}
                {result.srm.mismatch && (
                  <Notice tone="bad">
                    SRM 경고: 방문자 수가 균등 배분에서 벗어났습니다 (χ² = {result.srm.statistic.toFixed(2)}, p {result.srm.pValue < 1e-12 ? "" : "= "}{fmtP(result.srm.pValue)}). 트래픽 분배나
                    로깅에 문제가 있을 수 있어 결과 해석에 주의하세요.
                  </Notice>
                )}
              </div>

              <details className="mt-4 text-sm">
                <summary className="cursor-pointer text-muted hover:text-fg">관측 / 기대 빈도 보기</summary>
                <div className="mt-2 overflow-x-auto">
                  <table className="w-full min-w-[480px] tabular-nums">
                    <thead>
                      <tr className="border-b border-line text-left text-xs text-muted">
                        <th className="py-1.5 font-medium">variation</th>
                        <th className="py-1.5 text-right font-medium">전환 (관측 / 기대)</th>
                        <th className="py-1.5 text-right font-medium">미전환 (관측 / 기대)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.variations.map((v, i) => (
                        <tr key={i}>
                          <td className="py-1">{v.name}</td>
                          <td className="py-1 text-right">
                            {fmtInt(v.conversions)} / {fmtNum(v.expectedConversions, 1)}
                          </td>
                          <td className="py-1 text-right">
                            {fmtInt(v.visitors - v.conversions)} / {fmtNum(v.expectedNonConversions, 1)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>

              <div className="mt-4 border-t border-line pt-4">
                <CopyButtons text={copyText} />
              </div>
            </Card>
            <RateCiChart variations={result.variations} significantIdx={sigIdx} />
            <ChiDistributionChart
              df={result.df}
              statistic={result.statistic}
              critical={critical}
              alpha={alpha}
              pValue={result.pValue}
            />
          </>
        ) : (
          <Card>
            <p className="text-sm text-muted">
              {degenerate
                ? "모든 variation의 전환 수가 0이거나 모두 전환되어 검정할 수 없습니다."
                : "입력값을 확인하세요. 빨간색으로 표시된 항목을 고치면 결과가 바로 계산됩니다."}
            </p>
          </Card>
        )
      }
    />
  );
}
