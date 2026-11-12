"use client";

import { useId, useState, type ReactNode } from "react";

export function Card({ title, children, className = "" }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-line bg-surface p-5 shadow-sm ${className}`}>
      {title && <h2 className="mb-4 text-sm font-semibold text-muted">{title}</h2>}
      {children}
    </section>
  );
}

export function Info({ text }: { text: string }) {
  return (
    <span className="group relative ml-1 inline-flex align-middle">
      <button
        type="button"
        aria-label={text}
        className="flex h-4 w-4 items-center justify-center rounded-full border border-line text-[10px] text-muted hover:text-fg focus:text-fg"
      >
        i
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-6 left-1/2 z-20 hidden w-60 -translate-x-1/2 rounded-md bg-fg px-3 py-2 text-xs font-normal leading-relaxed text-bg shadow-lg group-hover:block group-focus-within:block"
      >
        {text}
      </span>
    </span>
  );
}

/**
 * Numeric input that keeps the user's raw text while typing and reports
 * a parsed number (or NaN) upward. Shows the error under the field.
 */
export function NumberField({
  label,
  value,
  onChange,
  suffix,
  info,
  error,
  step,
  min,
  hideLabel,
}: {
  hideLabel?: boolean;
  label: string;
  value: number;
  onChange: (v: number) => void;
  suffix?: string;
  info?: string;
  error?: string | null;
  step?: number;
  min?: number;
}) {
  const id = useId();
  const [text, setText] = useState(Number.isFinite(value) ? String(value) : "");
  const [prevValue, setPrevValue] = useState(value);
  // Sync when the value changes from outside (e.g. presets), not while typing the same number.
  if (!Object.is(prevValue, value)) {
    setPrevValue(value);
    const typed = text.trim() === "" ? NaN : Number(text);
    if (!Object.is(typed, value)) setText(Number.isFinite(value) ? String(value) : "");
  }
  return (
    <div>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "mb-1 block text-sm font-medium"}>
        {label}
        {info && <Info text={info} />}
      </label>
      <div
        className={`flex items-center rounded-lg border bg-bg focus-within:ring-2 focus-within:ring-accent/40 ${
          error ? "border-bad" : "border-line"
        }`}
      >
        <input
          id={id}
          type="number"
          inputMode="decimal"
          step={step ?? "any"}
          min={min}
          value={text}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : undefined}
          onChange={(e) => {
            setText(e.target.value);
            onChange(e.target.value.trim() === "" ? NaN : Number(e.target.value));
          }}
          className="w-full min-w-0 bg-transparent px-3 py-2 text-sm tabular-nums outline-none"
        />
        {suffix && <span className="pr-3 text-sm text-muted">{suffix}</span>}
      </div>
      {error && (
        <p id={`${id}-err`} className="mt-1 text-xs text-bad">
          {error}
        </p>
      )}
    </div>
  );
}

export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
  info,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  info?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label}>
      <div className="mb-1 text-sm font-medium">
        {label}
        {info && <Info text={info} />}
      </div>
      <div className="flex flex-wrap gap-1 rounded-lg border border-line bg-bg p-1">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={o.value === value}
            onClick={() => onChange(o.value)}
            className={`flex-1 rounded-md px-2 py-1.5 text-sm transition-colors ${
              o.value === value ? "bg-accent text-white" : "text-muted hover:bg-line/50 hover:text-fg"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Preset buttons + a free numeric input for percentages such as α or power. */
export function PercentPicker({
  label,
  value,
  presets,
  onChange,
  info,
  error,
}: {
  label: string;
  value: number;
  presets: number[];
  onChange: (v: number) => void;
  info?: string;
  error?: string | null;
}) {
  return (
    <div>
      <div className="mb-1 text-sm font-medium">
        {label}
        {info && <Info text={info} />}
      </div>
      <div className="flex gap-2">
        <div className="flex gap-1 rounded-lg border border-line bg-bg p-1" role="group" aria-label={`${label} 프리셋`}>
          {presets.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={p === value}
              onClick={() => onChange(p)}
              className={`rounded-md px-2.5 py-1.5 text-sm tabular-nums ${
                p === value ? "bg-accent text-white" : "text-muted hover:bg-line/50 hover:text-fg"
              }`}
            >
              {p}%
            </button>
          ))}
        </div>
        <div className="w-24">
          <NumberField label={`${label} 직접 입력`} hideLabel value={value} onChange={onChange} suffix="%" />
        </div>
      </div>
      {error && <p className="mt-1 text-xs text-bad">{error}</p>}
    </div>
  );
}

export function Checkbox({ label, checked, onChange, disabled, info }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; info?: string }) {
  return (
    <label className={`flex items-center gap-2 text-sm ${disabled ? "opacity-50" : ""}`}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-[var(--accent)]"
      />
      {label}
      {info && <Info text={info} />}
    </label>
  );
}

export function Stat({ label, value, sub, big, tone }: { label: string; value: ReactNode; sub?: ReactNode; big?: boolean; tone?: "good" | "bad" | "warn" }) {
  const color = tone === "good" ? "text-good" : tone === "bad" ? "text-bad" : tone === "warn" ? "text-warn" : "";
  return (
    <div>
      <div className="text-xs text-muted">{label}</div>
      <div className={`${big ? "text-4xl" : "text-2xl"} font-semibold tabular-nums tracking-tight ${color}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-muted">{sub}</div>}
    </div>
  );
}

export function Badge({ tone, children }: { tone: "good" | "bad" | "warn" | "neutral"; children: ReactNode }) {
  const cls = {
    good: "bg-good/15 text-good",
    bad: "bg-bad/15 text-bad",
    warn: "bg-warn/15 text-warn",
    neutral: "bg-line/60 text-muted",
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>{children}</span>;
}

export function Notice({ tone, children }: { tone: "warn" | "bad" | "info"; children: ReactNode }) {
  const cls = {
    warn: "border-warn/40 bg-warn/10",
    bad: "border-bad/40 bg-bad/10",
    info: "border-line bg-bg",
  }[tone];
  return <div className={`rounded-lg border px-3 py-2 text-sm ${cls}`}>{children}</div>;
}

export function CopyButtons({ text }: { text: string }) {
  const [copied, setCopied] = useState<"" | "link" | "text">("");
  const copy = async (kind: "link" | "text") => {
    try {
      await navigator.clipboard.writeText(kind === "link" ? window.location.href : text);
      setCopied(kind);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      setCopied("");
    }
  };
  const btn = "rounded-lg border border-line px-3 py-1.5 text-sm hover:bg-line/40";
  return (
    <div className="flex gap-2">
      <button type="button" className={btn} onClick={() => copy("link")}>
        {copied === "link" ? "복사됨 ✓" : "링크 복사"}
      </button>
      <button type="button" className={btn} onClick={() => copy("text")}>
        {copied === "text" ? "복사됨 ✓" : "결과 텍스트 복사"}
      </button>
    </div>
  );
}

/** Two-column calculator layout: inputs left, results right (stacked on mobile). */
export function CalcLayout({ inputs, results }: { inputs: ReactNode; results: ReactNode }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      <div className="space-y-4">{inputs}</div>
      <div className="min-w-0 space-y-4">{results}</div>
    </div>
  );
}
