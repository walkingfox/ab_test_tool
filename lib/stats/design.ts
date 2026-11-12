/**
 * Two-proportion z-test design calculations (normal approximation).
 * All rates are fractions in (0, 1); alpha and power are fractions too.
 */

import { normalCdf, normalInv } from "./normal";

export type Sides = "two" | "one";
export type MdeMode = "relative" | "absolute";

/** Target rate p2 from baseline p1 and an MDE (fraction, e.g. 0.1 = 10%). */
export function targetRate(p1: number, mde: number, mode: MdeMode): number {
  return mode === "relative" ? p1 * (1 + mde) : p1 + mde;
}

function zAlpha(alpha: number, sides: Sides): number {
  return normalInv(1 - (sides === "two" ? alpha / 2 : alpha));
}

function pooledSd(p1: number, p2: number): number {
  const pb = (p1 + p2) / 2;
  return Math.sqrt(2 * pb * (1 - pb));
}

function unpooledSd(p1: number, p2: number): number {
  return Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2));
}

/** Required sample size per variation (rounded up). */
export function sampleSizePerVariation(
  p1: number,
  p2: number,
  alpha: number,
  power: number,
  sides: Sides = "two",
): number {
  const delta = Math.abs(p2 - p1);
  if (delta === 0) return Infinity;
  const num = zAlpha(alpha, sides) * pooledSd(p1, p2) + normalInv(power) * unpooledSd(p1, p2);
  return Math.ceil((num * num) / (delta * delta));
}

/** Power achieved with n per variation at significance level alpha. */
export function powerAt(
  p1: number,
  p2: number,
  n: number,
  alpha: number,
  sides: Sides = "two",
): number {
  const delta = Math.abs(p2 - p1);
  const z = (delta * Math.sqrt(n) - zAlpha(alpha, sides) * pooledSd(p1, p2)) / unpooledSd(p1, p2);
  return normalCdf(z);
}

/** Smallest alpha at which n per variation reaches the target power. */
export function minAlphaFor(
  p1: number,
  p2: number,
  n: number,
  power: number,
  sides: Sides = "two",
): number {
  const delta = Math.abs(p2 - p1);
  const z = (delta * Math.sqrt(n) - normalInv(power) * unpooledSd(p1, p2)) / pooledSd(p1, p2);
  const tail = 1 - normalCdf(z);
  return sides === "two" ? 2 * tail : tail;
}

/**
 * Smallest upward MDE detectable with n per variation at (alpha, power).
 * Returned in the requested mode (relative fraction or absolute difference).
 * Returns null when even p2 → 1 does not reach the target power.
 */
export function minDetectableEffect(
  p1: number,
  n: number,
  alpha: number,
  power: number,
  mode: MdeMode,
  sides: Sides = "two",
): number | null {
  let lo = p1;
  let hi = 1 - 1e-9;
  if (powerAt(p1, hi, n, alpha, sides) < power) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (powerAt(p1, mid, n, alpha, sides) < power) lo = mid;
    else hi = mid;
    if (hi - lo < 1e-12) break;
  }
  const p2 = hi;
  return mode === "relative" ? p2 / p1 - 1 : p2 - p1;
}

/** Alpha adjusted for k variations compared against one control (Bonferroni). */
export function bonferroniAlpha(alpha: number, variations: number): number {
  return variations > 2 ? alpha / (variations - 1) : alpha;
}
