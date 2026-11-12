export const fmtInt = (n: number) =>
  Number.isFinite(n) ? Math.round(n).toLocaleString("ko-KR") : "—";

/** Format a fraction as a percentage. */
export function fmtPct(fraction: number, digits = 1): string {
  if (!Number.isFinite(fraction)) return "—";
  return `${(fraction * 100).toFixed(digits)}%`;
}

/** Format a fraction difference as percentage points. */
export function fmtPp(fraction: number, digits = 2): string {
  if (!Number.isFinite(fraction)) return "—";
  const v = fraction * 100;
  return `${v > 0 ? "+" : ""}${v.toFixed(digits)}%p`;
}

export function fmtSignedPct(fraction: number, digits = 1): string {
  if (!Number.isFinite(fraction)) return "—";
  const v = fraction * 100;
  return `${v > 0 ? "+" : ""}${v.toFixed(digits)}%`;
}

export function fmtP(p: number): string {
  if (!Number.isFinite(p)) return "—";
  if (p < 1e-12) return "< 1e-12";
  if (p < 0.0001) return p.toExponential(2);
  return p.toFixed(4);
}

/** Trim a percent value for compact display (e.g. 5 → "5", 16.143 → "16.14"). */
export function fmtNum(v: number, maxDigits = 2): string {
  if (!Number.isFinite(v)) return "—";
  return Number(v.toFixed(maxDigits)).toLocaleString("ko-KR", { maximumFractionDigits: maxDigits });
}
