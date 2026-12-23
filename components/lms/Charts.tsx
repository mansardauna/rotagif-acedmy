"use client";
import { useState } from "react";

// Small charts for the academy dashboards. One measure per chart, in the academy pink, with a light track behind
// each bar for "out of". Values and labels stay in text colours; hovering a bar shows its exact figure, and every
// chart carries a plain-text summary for screen readers.

export type Bar = { label: string; value: number; of?: number; note?: string };

export function BarChart({ title, bars, unit = "", empty = "Nothing to show yet." }: { title: string; bars: Bar[]; unit?: string; empty?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...bars.map((b) => b.of ?? b.value));
  const describe = (b: Bar) => `${b.label}: ${b.value}${b.of != null ? ` of ${b.of}` : ""}${unit}`;
  return (
    <figure className="grid content-start gap-4 rounded-xl border border-line bg-white p-5">
      <figcaption className="text-[0.82rem] font-semibold text-plum">{title}</figcaption>
      {!bars.length ? <p className="text-[0.82rem] text-ink/70">{empty}</p> : (
        <ul className="grid gap-3" aria-label={title}>
          {bars.map((b, i) => {
            // The pale track is the whole ("of"), the pink fill is the part. Without a whole, the bar is the value itself.
            const track = ((b.of ?? b.value) / max) * 100;
            const fill = b.of != null ? (b.of ? (b.value / b.of) * 100 : 0) : 100;
            return (
              <li key={b.label} className="relative grid gap-1.5" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0} aria-label={describe(b)}>
                <span className="flex items-baseline justify-between gap-3 text-[0.8rem]" aria-hidden="true">
                  <span className="truncate text-ink">{b.label}</span>
                  <b className="shrink-0 font-semibold tabular-nums text-plum">{b.value}{b.of != null && <span className="font-normal text-ink/60"> / {b.of}</span>}{unit}</b>
                </span>
                <span className="block h-2.5 rounded-full bg-mist" aria-hidden="true">
                  <span className="block h-full rounded-full bg-pale" style={{ width: `${track}%` }}>
                    <span className="block h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${fill}%` }} />
                  </span>
                </span>
                {hover === i && (
                  <span role="tooltip" className="pointer-events-none absolute -top-9 right-0 z-10 whitespace-nowrap rounded-lg bg-plum px-2.5 py-1 text-[0.75rem] text-white shadow-lg">
                    {describe(b)}{b.note ? ` · ${b.note}` : ""}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </figure>
  );
}

// A step-down funnel: each stage as a share of the first. Used for the programme figures.
export function Funnel({ title, steps }: { title: string; steps: { label: string; value: number }[] }) {
  const top = Math.max(1, steps[0]?.value ?? 1);
  return (
    <BarChart
      title={title}
      bars={steps.map((s) => ({ label: s.label, value: s.value, note: `${Math.round((s.value / top) * 100)}% of ${steps[0].label.toLowerCase()}` }))}
    />
  );
}

// Part-to-whole ring: done out of a total, with the figure in the middle.
export function Donut({ title, done, total, label }: { title: string; done: number; total: number; label: string }) {
  const r = 52, c = 2 * Math.PI * r;
  const share = total ? done / total : 0;
  return (
    <figure className="grid place-items-center gap-3 rounded-xl border border-line bg-white p-5">
      <figcaption className="justify-self-start text-[0.82rem] font-semibold text-plum">{title}</figcaption>
      <svg viewBox="0 0 128 128" className="size-36" role="img" aria-label={`${done} of ${total} ${label}`}>
        <circle cx="64" cy="64" r={r} fill="none" stroke="var(--color-pale)" strokeWidth="14" />
        <circle cx="64" cy="64" r={r} fill="none" stroke="var(--color-brand)" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${share * c} ${c}`} transform="rotate(-90 64 64)" className="transition-[stroke-dasharray] duration-700">
          <title>{`${done} of ${total} ${label}`}</title>
        </circle>
        <text x="64" y="62" textAnchor="middle" className="fill-plum font-display text-[26px]">{Math.round(share * 100)}%</text>
        <text x="64" y="82" textAnchor="middle" className="fill-ink text-[10px]">{done} of {total}</text>
      </svg>
      <p className="text-[0.8rem] text-ink/80">{label[0].toUpperCase() + label.slice(1)}</p>
    </figure>
  );
}
