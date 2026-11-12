"use client";

import Link from "next/link";
import { AlphaPicker, DesignFields, PowerPicker } from "./DesignFields";
import { CurveChart } from "./CurveChart";
import { Badge, CalcLayout, Card, Checkbox, CopyButtons, NumberField, Stat } from "./ui";
import { DESIGN_DEFAULTS, parseDesign, serializeDesign, validateDesign, type DesignInputs } from "@/lib/design-inputs";
import { bonferroniAlpha, minDetectableEffect, sampleSizePerVariation, targetRate } from "@/lib/stats/design";
import { fmtInt, fmtNum } from "@/lib/format";
import { num, useUrlState, type Codec } from "@/lib/url-state";

interface State extends DesignInputs {
  k: number;
  daily: number;
  bonf: boolean;
}

const codec: Codec<State> = {
  parse: (p) => ({
    ...parseDesign(p),
    k: num(p, "k", 2),
    daily: num(p, "daily", NaN),
    bonf: p.get("bonf") !== "0",
  }),
  serialize: (s) => {
    const p = serializeDesign(s);
    p.set("k", String(s.k));
    if (Number.isFinite(s.daily)) p.set("daily", String(s.daily));
    p.set("bonf", s.bonf ? "1" : "0");
    return p;
  },
};

export default function SampleSizeCalculator() {
  const [state, setState] = useUrlState("/sample-size", codec);
  const set = (patch: Partial<State>) => setState({ ...state, ...patch });

  const v = validateDesign(state);
  const kError = !Number.isInteger(state.k) || state.k < 2 || state.k > 10 ? "2–10 사이의 정수를 입력하세요." : null;
  const dailyError = Number.isFinite(state.daily) && state.daily <= 0 ? "0보다 큰 값을 입력하세요." : null;
  const valid = Object.keys(v.errors).length === 0 && !kError;

  const alphaUsed = valid && state.bonf ? bonferroniAlpha(v.alpha, state.k) : v.alpha;
  const n = valid ? sampleSizePerVariation(v.p1, v.p2, alphaUsed, v.power, state.sides) : NaN;
  const total = n * state.k;
  const hasDaily = Number.isFinite(state.daily) && state.daily > 0;
  const days = hasDaily ? Math.ceil(total / state.daily) : NaN;

  const mdeCurve = (() => {
    if (!valid) return [];
    const pts = [];
    for (let i = 0; i <= 50; i++) {
      const m = state.mde * (0.5 + (2.5 * i) / 50);
      const p2 = targetRate(v.p1, m / 100, state.mode);
      if (p2 <= 0 || p2 >= 1) continue;
      pts.push({ x: m, y: sampleSizePerVariation(v.p1, p2, alphaUsed, v.power, state.sides) });
    }
    return pts;
  })();

  const durationCurve = (() => {
    if (!valid || !hasDaily) return [];
    const pts = [];
    for (let w = 1; w <= 8; w++) {
      const perVar = Math.floor((state.daily * 7 * w) / state.k);
      const m = minDetectableEffect(v.p1, perVar, alphaUsed, v.power, state.mode, state.sides);
      if (m !== null) pts.push({ x: w, y: m * 100 });
    }
    return pts;
  })();

  const unit = state.mode === "relative" ? "%" : "%p";
  const p1Txt = `${fmtNum(state.p1, 3)}%`;
  const p2Txt = `${fmtNum(v.p2 * 100, 3)}%`;
  const summary = valid
    ? `기본 전환율 ${p1Txt}에서 ${p2Txt}로의 변화를 검정력 ${fmtNum(state.power)}%로 감지하려면 variation당 ${fmtInt(n)}명이 필요합니다.`
    : "";
  const copyText = valid
    ? [
        summary,
        `- 유의수준 α ${fmtNum(state.alpha)}% (${state.sides === "two" ? "양측" : "단측"})${alphaUsed !== v.alpha ? `, Bonferroni 보정 후 ${fmtNum(alphaUsed * 100, 3)}%` : ""}`,
        `- variation ${state.k}개, 전체 ${fmtInt(total)}명`,
        hasDaily ? `- 일일 방문자 ${fmtInt(state.daily)}명 기준 약 ${fmtInt(days)}일` : "",
      ]
        .filter(Boolean)
        .join("\n")
    : "";

  const powerParams = serializeDesign(state);
  if (Number.isFinite(n)) powerParams.set("n", String(n));
  powerParams.set("alpha", String(Number((alphaUsed * 100).toPrecision(6))));
  const powerLink = `/power?${powerParams.toString()}`;

  return (
    <CalcLayout
      inputs={
        <Card title="입력">
          <div className="space-y-4">
            <DesignFields state={state} set={set} errors={v.errors} p2={v.p2} />
            <AlphaPicker value={state.alpha} onChange={(alpha) => set({ alpha })} error={v.errors.alpha} />
            <PowerPicker value={state.power} onChange={(power) => set({ power })} error={v.errors.power} />
            <NumberField
              label="variation 수 (대조군 포함)"
              value={state.k}
              onChange={(k) => set({ k })}
              step={1}
              min={2}
              error={kError}
            />
            <Checkbox
              label="Bonferroni 보정"
              checked={state.bonf}
              disabled={state.k <= 2}
              onChange={(bonf) => set({ bonf })}
              info="variation이 3개 이상이면 대조군과의 비교 횟수(k−1)로 α를 나눠 거짓 양성을 막습니다."
            />
            <NumberField
              label="일일 방문자 수 (선택)"
              value={state.daily}
              onChange={(daily) => set({ daily })}
              suffix="명/일"
              info="입력하면 예상 실험 기간과 기간별 감지 가능 MDE를 계산합니다."
              error={dailyError}
            />
            <button
              type="button"
              onClick={() => setState({ ...DESIGN_DEFAULTS, k: 2, daily: NaN, bonf: true })}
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
              <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
                <Stat big label="variation당 필요 표본 수" value={`${fmtInt(n)}명`} />
                <Stat label="전체 표본 수" value={`${fmtInt(total)}명`} sub={`${state.k}개 variation`} />
                {hasDaily && <Stat label="예상 실험 기간" value={`${fmtInt(days)}일`} sub={`약 ${fmtNum(days / 7, 1)}주`} />}
              </div>
              <p className="mt-4 text-sm leading-relaxed">{summary}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge tone="neutral">α {fmtNum(state.alpha)}% · {state.sides === "two" ? "양측" : "단측"}</Badge>
                {alphaUsed !== v.alpha && <Badge tone="warn">Bonferroni 보정 α = {fmtNum(alphaUsed * 100, 3)}%</Badge>}
                <Badge tone="neutral">p₁ {p1Txt} → p₂ {p2Txt}</Badge>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <CopyButtons text={copyText} />
                <Link href={powerLink} className="text-sm font-medium text-accent hover:underline">
                  이 설계로 Power 확인 →
                </Link>
              </div>
            </Card>
            <CurveChart
              title="MDE별 필요 표본 수"
              subtitle="MDE를 절반으로 줄이면 필요 표본은 약 4배가 됩니다."
              data={mdeCurve}
              xLabel={`MDE (${unit})`}
              yLabel="variation당 표본 수"
              xFormat={(x) => `${fmtNum(x, 2)}${unit}`}
              yFormat={(y) => (y >= 10000 ? `${fmtNum(y / 10000, 1)}만` : fmtInt(y))}
              tooltip={(p) => `MDE ${fmtNum(p.x, 2)}${unit}: ${fmtInt(p.y)}명`}
              markers={[{ x: state.mde, y: n, label: `현재 ${fmtInt(n)}명`, accent: true }]}
            />
            {hasDaily && durationCurve.length > 0 && (
              <CurveChart
                title="실험 기간별 감지 가능한 최소 MDE"
                subtitle={`일일 방문자 ${fmtInt(state.daily)}명을 ${state.k}개 variation에 균등 배분한다고 가정`}
                data={durationCurve}
                xLabel="실험 기간 (주)"
                yLabel={`최소 MDE (${unit})`}
                xFormat={(x) => `${x}주`}
                yFormat={(y) => `${fmtNum(y, 1)}${unit}`}
                tooltip={(p) => `${p.x}주: ${fmtNum(p.y, 2)}${unit}까지 감지`}
                refs={[{ axis: "y", value: Math.abs(state.mde), label: `목표 MDE ${fmtNum(state.mde)}${unit}` }]}
                xDomain={[1, 8]}
              />
            )}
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
