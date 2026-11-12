import { describe, expect, it } from "vitest";
import ref from "./reference.json";
import { normalCdf, normalInv } from "../normal";
import { chiSquareCritical, chiSquareSurvival } from "../chiSquare";
import {
  minAlphaFor,
  minDetectableEffect,
  powerAt,
  sampleSizePerVariation,
  targetRate,
  type Sides,
} from "../design";
import { chiSquareTest } from "../test";

const rel = (a: number, b: number) => Math.abs(a - b) / Math.max(Math.abs(b), 1e-300);

describe("normal distribution", () => {
  it.each(ref.normalCdf)("Φ(%f)", (x, expected) => {
    expect(rel(normalCdf(x), expected)).toBeLessThan(1e-9);
  });
  it.each(ref.normalInv)("Φ⁻¹(%f)", (p, expected) => {
    expect(rel(normalInv(p), expected)).toBeLessThan(1e-9);
  });
});

describe("chi-square distribution", () => {
  it.each(ref.chiSquareSf)("sf(%f, df=%i)", (x, df, expected) => {
    expect(rel(chiSquareSurvival(x, df), expected)).toBeLessThan(1e-9);
  });
  it("critical value at α = 5%, df = 1 is 3.8415", () => {
    expect(chiSquareCritical(0.05, 1)).toBeCloseTo(3.841459, 5);
  });
});

describe("sample size", () => {
  it.each(ref.sampleSize)("$p1 → $p2, α=$alpha, power=$power, $sides", (c) => {
    expect(sampleSizePerVariation(c.p1, c.p2, c.alpha, c.power, c.sides as Sides)).toBe(c.n);
  });
  it("PRD verification case: 5% baseline, 10% relative MDE → 31,234", () => {
    const p2 = targetRate(0.05, 0.1, "relative");
    expect(sampleSizePerVariation(0.05, p2, 0.05, 0.8)).toBe(31234);
  });
});

describe("power and minimum alpha", () => {
  it.each(ref.power)("power: n=$n, α=$alpha", (c) => {
    expect(rel(powerAt(c.p1, c.p2, c.n, c.alpha, c.sides as Sides), c.power)).toBeLessThan(1e-6);
  });
  it.each(ref.minAlpha)("min α: n=$n", (c) => {
    expect(rel(minAlphaFor(c.p1, c.p2, c.n, c.power, c.sides as Sides), c.alpha)).toBeLessThan(1e-6);
  });
  it("round trip: the tab-1 n gives back 80% power", () => {
    expect(powerAt(0.05, 0.055, 31234, 0.05)).toBeCloseTo(0.8, 3);
  });
  it("minimum MDE inverts power", () => {
    const mde = minDetectableEffect(0.05, 20000, 0.05, 0.8, "relative")!;
    expect(powerAt(0.05, 0.05 * (1 + mde), 20000, 0.05)).toBeCloseTo(0.8, 6);
  });
});

describe("chi-square test", () => {
  it.each(ref.chiSquareTest)("case %#", (c) => {
    const rows = c.rows.map((r, i) => ({ name: `V${i}`, ...r }));
    const res = chiSquareTest(rows, 0.05, c.yates);
    expect(res.df).toBe(c.df);
    expect(rel(res.statistic, c.statistic)).toBeLessThan(1e-9);
    expect(rel(res.pValue, c.pValue)).toBeLessThan(1e-8);
    expect(rel(res.srm.statistic + 1e-300, c.srmStatistic + 1e-300)).toBeLessThan(1e-9);
  });
  it("PRD verification case: lift and CI", () => {
    const res = chiSquareTest(
      [
        { name: "A", visitors: 10000, conversions: 500 },
        { name: "B", visitors: 10000, conversions: 580 },
      ],
      0.05,
    );
    const b = res.variations[1];
    expect(b.lift).toBeCloseTo(0.16, 10);
    expect(b.diffCi![0]).toBeCloseTo(0.001736, 5);
    expect(b.diffCi![1]).toBeCloseTo(0.014264, 5);
    expect(res.significant).toBe(true);
  });
});
