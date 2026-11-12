import { targetRate, type MdeMode, type Sides } from "./stats/design";
import { num, pick } from "./url-state";

/** Inputs shared by the Sample Size and Power tabs. Percent values are 0–100. */
export interface DesignInputs {
  p1: number;
  mde: number;
  mode: MdeMode;
  alpha: number;
  power: number;
  sides: Sides;
}

export const DESIGN_DEFAULTS: DesignInputs = {
  p1: 5,
  mde: 10,
  mode: "relative",
  alpha: 5,
  power: 80,
  sides: "two",
};

export function parseDesign(params: URLSearchParams, d: DesignInputs = DESIGN_DEFAULTS): DesignInputs {
  return {
    p1: num(params, "p1", d.p1),
    mde: num(params, "mde", d.mde),
    mode: pick(params, "mode", ["relative", "absolute"] as const, d.mode),
    alpha: num(params, "alpha", d.alpha),
    power: num(params, "power", d.power),
    sides: pick(params, "sides", ["two", "one"] as const, d.sides),
  };
}

export function serializeDesign(s: DesignInputs, params = new URLSearchParams()): URLSearchParams {
  params.set("p1", String(s.p1));
  params.set("mde", String(s.mde));
  params.set("mode", s.mode);
  params.set("alpha", String(s.alpha));
  params.set("power", String(s.power));
  params.set("sides", s.sides);
  return params;
}

export type DesignErrors = Partial<Record<"p1" | "mde" | "alpha" | "power", string>>;

/** Validate and convert to fractions. `fields` limits which of alpha/power are checked. */
export function validateDesign(
  s: DesignInputs,
  fields: { alpha?: boolean; power?: boolean } = { alpha: true, power: true },
): { errors: DesignErrors; p1: number; p2: number; alpha: number; power: number } {
  const errors: DesignErrors = {};
  const p1 = s.p1 / 100;
  const mde = s.mde / 100;
  const p2 = targetRate(p1, mde, s.mode);
  if (!Number.isFinite(s.p1) || s.p1 <= 0 || s.p1 >= 100) errors.p1 = "0보다 크고 100보다 작은 값을 입력하세요.";
  if (!Number.isFinite(s.mde) || s.mde === 0) errors.mde = "0이 아닌 값을 입력하세요.";
  else if (!errors.p1 && (p2 <= 0 || p2 >= 1)) errors.mde = `목표 전환율이 ${(p2 * 100).toFixed(2)}%가 되어 0–100% 범위를 벗어납니다.`;
  if (fields.alpha && (!Number.isFinite(s.alpha) || s.alpha < 0.1 || s.alpha > 20)) errors.alpha = "0.1–20% 사이로 입력하세요.";
  if (fields.power && (!Number.isFinite(s.power) || s.power < 50 || s.power > 99)) errors.power = "50–99% 사이로 입력하세요.";
  return { errors, p1, p2, alpha: s.alpha / 100, power: s.power / 100 };
}
