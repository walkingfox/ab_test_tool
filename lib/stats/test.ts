/**
 * Chi-square test of independence for k variations × {converted, not converted}.
 */

import { chiSquareSurvival } from "./chiSquare";
import { normalInv } from "./normal";

export interface VariationInput {
  name: string;
  visitors: number;
  conversions: number;
}

export interface VariationResult extends VariationInput {
  rate: number;
  /** Relative lift vs control (first row); null for the control. */
  lift: number | null;
  /** Wald CI of (rate − control rate); null for the control. */
  diffCi: [number, number] | null;
  /** Wald CI of this variation's own rate. */
  rateCi: [number, number];
  expectedConversions: number;
  expectedNonConversions: number;
}

export interface ChiSquareResult {
  statistic: number;
  df: number;
  pValue: number;
  significant: boolean;
  yates: boolean;
  variations: VariationResult[];
  /** Cells with expected count < 5. */
  lowExpectedCells: number;
  srm: { statistic: number; pValue: number; mismatch: boolean };
}

export function chiSquareTest(
  rows: VariationInput[],
  alpha: number,
  useYates = false,
  ciLevel = 0.95,
): ChiSquareResult {
  const k = rows.length;
  const total = rows.reduce((s, r) => s + r.visitors, 0);
  const totalConv = rows.reduce((s, r) => s + r.conversions, 0);
  const totalNon = total - totalConv;
  const yates = useYates && k === 2;
  const z = normalInv(1 - (1 - ciLevel) / 2);

  let statistic = 0;
  let lowExpectedCells = 0;
  const control = rows[0];
  const pc = control.conversions / control.visitors;

  const variations: VariationResult[] = rows.map((r, i) => {
    const eConv = (r.visitors * totalConv) / total;
    const eNon = (r.visitors * totalNon) / total;
    const obs: [number, number][] = [
      [r.conversions, eConv],
      [r.visitors - r.conversions, eNon],
    ];
    for (const [o, e] of obs) {
      if (e < 5) lowExpectedCells++;
      if (e > 0) {
        const d = yates ? Math.max(0, Math.abs(o - e) - 0.5) : o - e;
        statistic += (d * d) / e;
      }
    }
    const rate = r.conversions / r.visitors;
    const seOwn = Math.sqrt((rate * (1 - rate)) / r.visitors);
    let lift: number | null = null;
    let diffCi: [number, number] | null = null;
    if (i > 0) {
      lift = pc > 0 ? rate / pc - 1 : null;
      const se = Math.sqrt((pc * (1 - pc)) / control.visitors + seOwn * seOwn);
      const d = rate - pc;
      diffCi = [d - z * se, d + z * se];
    }
    return {
      ...r,
      rate,
      lift,
      diffCi,
      rateCi: [rate - z * seOwn, rate + z * seOwn],
      expectedConversions: eConv,
      expectedNonConversions: eNon,
    };
  });

  const df = k - 1;
  const pValue = chiSquareSurvival(statistic, df);

  // Sample ratio mismatch: goodness of fit against an equal split.
  const expected = total / k;
  const srmStat = rows.reduce((s, r) => s + (r.visitors - expected) ** 2 / expected, 0);
  const srmP = chiSquareSurvival(srmStat, df);

  return {
    statistic,
    df,
    pValue,
    significant: pValue < alpha,
    yates,
    variations,
    lowExpectedCells,
    srm: { statistic: srmStat, pValue: srmP, mismatch: srmP < 0.001 },
  };
}
