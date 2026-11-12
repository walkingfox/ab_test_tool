"use client";

import { useMemo } from "react";
import { AlphaPicker, DesignFields, PowerPicker } from "./DesignFields";
import { CurveChart } from "./CurveChart";
import { Badge, CalcLayout, Card, CopyButtons, Notice, NumberField, Stat } from "./ui";
import { DESIGN_DEFAULTS, parseDesign, serializeDesign, validateDesign, type DesignInputs } from "@/lib/design-inputs";
import { minAlphaFor, minDetectableEffect, powerAt, sampleSizePerVariation } from "@/lib/stats/design";
import { fmtInt, fmtNum } from "@/lib/format";
import { num, useUrlState, type Codec } from "@/lib/url-state";

interface State extends DesignInputs {
  n: number;
}

const codec: Codec<State> = {
  parse: (p) => ({ ...parseDesign(p), n: num(p, "n", 20000) }),
  serialize: (s) => {
    const p = serializeDesign(s);
    p.set("n", String(s.n));
    return p;
  },
};

const ALPHA_GRID = [0.5, 1, 1.5, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

export default function PowerCalculator() {
  const [state, setState] = useUrlState("/power", codec);
  const set = (patch: Partial<State>) => setState({ ...state, ...patch });

  const v = validateDesign(state);
  const nError = !Number.isFinite(state.n) || state.n < 2 ? "2 이상의 값을 입력하세요." : null;
  const valid = Object.keys(v.errors).length === 0 && !nError;

  const achieved = valid ? powerAt(v.p1, v.p2, state.n, v.alpha, state.sides) : NaN;
  const needAlpha = valid ? minAlphaFor(v.p1, v.p2, state.n, v.power, state.sides) : NaN;
  const needN = valid ? sampleSizePerVariation(v.p1, v.p2, v.alpha, v.power, state.sides) : NaN;
  const mdeMin = valid ? minDetectableEffect(v.p1, state.n, v.alpha, v.power, state.mode, state.sides) : null;
  const powerOk = achieved >= v.power;
  const unit = state.mode === "relative" ? "%" : "%p";

  const alphaCurve = useMemo(() => {
    if (!valid) return [];
    const xs = new Set(ALPHA_GRID);
    xs.add(state.alpha);
    return [...xs]
      .sort((a, b) => a - b)
      .map((a) => ({ x: a, y: powerAt(v.p1, v.p2, state.n, a / 100, state.sides) * 100 }));
  }, [valid, v.p1, v.p2, state.n, state.alpha, state.sides]);

  const nCurve = useMemo(() => {
    if (!valid) return [];
    const hi = Math.max(state.n * 4, needN * 1.2);
    const lo = Math.min(state.n / 4, needN / 2);
    const pts = [];
    for (let i = 0; i <= 60; i++) {
      const n = lo + ((hi - lo) * i) / 60;
      pts.push({ x: n, y: powerAt(v.p1, v.p2, n, v.alpha, state.sides) * 100 });
    }
    return pts;
  }, [valid, v.p1, v.p2, v.alpha, state.n, state.sides, needN]);

  const tooLoose = needAlpha > 0.2;
  const copyText = valid
    ? [
        `p₁ ${fmtNum(state.p1, 3)}% → p₂ ${fmtNum(v.p2 * 100, 3)}%, variation당 ${fmtInt(state.n)}명 (${state.sides === "two" ? "양측" : "단측"})`,
        `① 목표 유의수준 ${fmtNum(state.alpha)}%에서 보장되는 최소 검정력: ${fmtNum(achieved * 100, 1)}%`,
        `② 목표 검정력 ${fmtNum(state.power)}%를 보장하는 최소 유의수준: ${fmtNum(needAlpha * 100, 2)}%`,
        `목표를 모두 맞추려면 variation당 ${fmtInt(needN)}명이 필요합니다.`,
      ].join("\n")
    : "";

  return (
    <CalcLayout
      inputs={
        <Card title="입력">
          <div className="space-y-4">
            <DesignFields state={state} set={set} errors={v.errors} p2={v.p2} />
            <NumberField
              label="variation당 표본 수 (n)"
              value={state.n}
              onChange={(n) => set({ n })}
              suffix="명"
              step={1}
              error={nError}
            />
            <AlphaPicker label="목표 유의수준 (α)" value={state.alpha} onChange={(alpha) => set({ alpha })} error={v.errors.alpha} />
            <PowerPicker label="목표 검정력" value={state.power} onChange={(power) => set({ power })} error={v.errors.power} />
            <button
              type="button"
              onClick={() => setState({ ...DESIGN_DEFAULTS, n: 20000 })}
              className="text-xs text-muted underline-offset-2 hover:text-fg hover:underline"
            >
              기본값으로 초기화
            </button>
          </div>
        </Card>
      }
      results={
        valid ? (
          <>
            <Card>
              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <Stat
                    big
                    label={`① α ${fmtNum(state.alpha)}%에서 보장되는 최소 검정력`}
                    value={`${fmtNum(achieved * 100, 1)}%`}
                    tone={powerOk ? "good" : "warn"}
                  />
                  <div className="mt-2">
                    {powerOk ? (
                      <Badge tone="good">목표 검정력 {fmtNum(state.power)}% 충족</Badge>
                    ) : (
                      <Badge tone="warn">목표 검정력 {fmtNum(state.power)}% 미달</Badge>
                    )}
                  </div>
                </div>
                <div>
                  <Stat
                    big
                    label={`② 검정력 ${fmtNum(state.power)}%를 보장하는 최소 α`}
                    value={`${fmtNum(needAlpha * 100, 2)}%`}
                    tone={tooLoose ? "bad" : needAlpha <= v.alpha ? "good" : "warn"}
                  />
                  <div className="mt-2">
                    {needAlpha <= v.alpha ? (
                      <Badge tone="good">목표 α {fmtNum(state.alpha)}% 이내</Badge>
                    ) : (
                      <Badge tone="warn">목표 α {fmtNum(state.alpha)}% 초과</Badge>
                    )}
                  </div>
                </div>
              </div>
              {tooLoose && (
                <div className="mt-4">
                  <Notice tone="bad">
                    목표 검정력을 맞추려면 α가 20%를 넘어야 합니다. 이 표본으로는 신뢰할 만한 실험이 어렵습니다.
                  </Notice>
                </div>
              )}
              <div className="mt-5 overflow-x-auto">
                <table className="w-full text-sm tabular-nums">
                  <caption className="mb-2 text-left text-xs text-muted">유의수준별 검정력</caption>
                  <thead>
                    <tr className="border-b border-line text-left text-xs text-muted">
                      <th className="py-1.5 font-medium">α</th>
                      <th className="py-1.5 font-medium">1%</th>
                      <th className="py-1.5 font-medium">5%</th>
                      <th className="py-1.5 font-medium">10%</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="py-1.5 text-muted">검정력</td>
                      {[0.01, 0.05, 0.1].map((a) => (
                        <td key={a} className="py-1.5">
                          {fmtNum(powerAt(v.p1, v.p2, state.n, a, state.sides) * 100, 1)}%
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
              <ul className="mt-4 space-y-1 text-sm">
                <li>
                  목표 α·검정력을 모두 맞추려면 variation당 <b className="tabular-nums">{fmtInt(needN)}명</b>
                  {needN > state.n ? ` (현재보다 ${fmtInt(needN - state.n)}명 더)` : " (현재 표본으로 충분)"}이 필요합니다.
                </li>
                <li>
                  이 표본으로 목표 α·검정력에서 감지할 수 있는 최소 MDE:{" "}
                  <b className="tabular-nums">{mdeMin === null ? "감지 불가" : `${fmtNum(mdeMin * 100, 2)}${unit}`}</b>
                </li>
              </ul>
              <div className="mt-4 border-t border-line pt-4">
                <CopyButtons text={copyText} />
              </div>
            </Card>
            <CurveChart
              title="유의수준(α)과 검정력의 트레이드오프"
              subtitle={`variation당 ${fmtInt(state.n)}명 고정 · α를 느슨하게 할수록 검정력이 오릅니다.`}
              data={alphaCurve}
              xLabel="유의수준 α"
              yLabel="검정력"
              xFormat={(x) => `${fmtNum(x, 1)}%`}
              yFormat={(y) => `${fmtNum(y, 0)}%`}
              tooltip={(p) => `α ${fmtNum(p.x, 2)}%: 검정력 ${fmtNum(p.y, 1)}%`}
              yDomain={[0, 100]}
              xDomain={[0, 20]}
              refs={[
                { axis: "y", value: state.power, label: `목표 검정력 ${fmtNum(state.power)}%` },
                { axis: "x", value: state.alpha, label: `목표 α ${fmtNum(state.alpha)}%` },
              ]}
              markers={[
                { x: state.alpha, y: achieved * 100, label: `① ${fmtNum(achieved * 100, 1)}%`, accent: true },
                ...(needAlpha * 100 <= 20
                  ? [{ x: needAlpha * 100, y: state.power, label: `② α ${fmtNum(needAlpha * 100, 1)}%` }]
                  : []),
              ]}
            />
            <CurveChart
              title="표본 수별 검정력"
              subtitle={`α ${fmtNum(state.alpha)}% 고정 · 목표 검정력에 도달하는 n = ${fmtInt(needN)}명`}
              data={nCurve}
              xLabel="variation당 표본 수"
              yLabel="검정력"
              xFormat={(x) => (x >= 10000 ? `${fmtNum(x / 10000, 1)}만` : fmtInt(x))}
              yFormat={(y) => `${fmtNum(y, 0)}%`}
              tooltip={(p) => `${fmtInt(p.x)}명: 검정력 ${fmtNum(p.y, 1)}%`}
              yDomain={[0, 100]}
              refs={[{ axis: "y", value: state.power, label: `목표 ${fmtNum(state.power)}%` }]}
              markers={[
                { x: state.n, y: achieved * 100, label: `현재 n`, accent: true },
                { x: needN, y: powerAt(v.p1, v.p2, needN, v.alpha, state.sides) * 100, label: `필요 n ${fmtInt(needN)}` },
              ]}
            />
          </>
        ) : (
          <Card>
            <p className="text-sm text-muted">입력값을 확인하세요. 빨간색으로 표시된 항목을 고치면 결과가 바로 계산됩니다.</p>
          </Card>
        )
      }
    />
  );
}
