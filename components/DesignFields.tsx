"use client";

import type { DesignErrors, DesignInputs } from "@/lib/design-inputs";
import { NumberField, PercentPicker, Segmented } from "./ui";

/** Baseline rate, MDE (with mode toggle) and test direction — shared by tabs 1 and 2. */
export function DesignFields({
  state,
  set,
  errors,
  p2,
}: {
  state: DesignInputs;
  set: (patch: Partial<DesignInputs>) => void;
  errors: DesignErrors;
  p2: number;
}) {
  return (
    <>
      <NumberField
        label="기본 전환율 (p₁)"
        value={state.p1}
        onChange={(v) => set({ p1: v })}
        suffix="%"
        info="대조군(현재 버전)의 전환율입니다."
        error={errors.p1}
      />
      <div className="space-y-2">
        <NumberField
          label="MDE (최소 감지 효과)"
          value={state.mde}
          onChange={(v) => set({ mde: v })}
          suffix={state.mode === "relative" ? "%" : "%p"}
          info="실험으로 감지하고 싶은 최소 변화량입니다. 상대: 기본 전환율 대비 비율, 절대: 퍼센트포인트 차이."
          error={errors.mde}
        />
        <Segmented
          label="MDE 기준"
          value={state.mode}
          onChange={(mode) => set({ mode })}
          options={[
            { value: "relative", label: "상대 (%)" },
            { value: "absolute", label: "절대 (%p)" },
          ]}
        />
        {!errors.p1 && !errors.mde && (
          <p className="text-xs text-muted">
            목표 전환율 p₂ = <span className="font-medium text-fg tabular-nums">{(p2 * 100).toFixed(3).replace(/\.?0+$/, "")}%</span>
          </p>
        )}
      </div>
      <Segmented
        label="검정 방향"
        value={state.sides}
        onChange={(sides) => set({ sides })}
        info="양측: 개선·악화 모두 감지. 단측: 한 방향만 검정해 표본이 적게 들지만, 반대 방향 효과는 놓칩니다."
        options={[
          { value: "two", label: "양측" },
          { value: "one", label: "단측" },
        ]}
      />
    </>
  );
}

export function AlphaPicker({ value, onChange, error, label = "유의수준 (α)" }: { value: number; onChange: (v: number) => void; error?: string; label?: string }) {
  return (
    <PercentPicker
      label={label}
      value={value}
      presets={[1, 5, 10]}
      onChange={onChange}
      error={error}
      info="효과가 없는데 있다고 잘못 판정할 확률(1종 오류)의 허용치입니다."
    />
  );
}

export function PowerPicker({ value, onChange, error, label = "검정력 (1−β)" }: { value: number; onChange: (v: number) => void; error?: string; label?: string }) {
  return (
    <PercentPicker
      label={label}
      value={value}
      presets={[80, 90, 95]}
      onChange={onChange}
      error={error}
      info="실제 효과가 MDE만큼 있을 때 그것을 감지할 확률입니다."
    />
  );
}
