"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  /** The final figure as shown to visitors, e.g. "100", "1,000+", "30+" or "12%". */
  value: string;
  /** Animation length in milliseconds. */
  duration?: number;
  className?: string;
};

// Splits "1,000+" into prefix "", number 1000 and suffix "+".
function parse(value: string) {
  const m = value.match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
  if (!m) return null;
  const [, prefix, num, suffix] = m;
  const decimals = num.includes(".") ? num.split(".")[1].length : 0;
  return { prefix, target: parseFloat(num.replace(/,/g, "")), suffix, decimals, grouped: num.includes(",") };
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * A number that counts up from 0 to its final value the first time it scrolls
 * into view. Screen readers and crawlers always get the final value, and
 * visitors who prefer reduced motion see the final value straight away.
 */
export default function CountUp({ value, duration = 1800, className }: Props) {
  const parsed = parse(value);
  const ref = useRef<HTMLSpanElement>(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!parsed) return;
    const el = ref.current;
    if (!el) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || typeof IntersectionObserver === "undefined") {
      setCurrent(parsed.target);
      return;
    }

    let frame = 0;
    let safety: ReturnType<typeof setTimeout> | undefined;
    const run = () => {
      // If the browser pauses animation frames (a background tab, for example),
      // still land on the real number once the animation time is up.
      safety = setTimeout(() => setCurrent(parsed.target), duration + 400);
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min((now - start) / duration, 1);
        setCurrent(parsed.target * easeOutCubic(t));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          run();
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      if (safety) clearTimeout(safety);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, duration]);

  if (!parsed) return <span className={className}>{value}</span>;

  const rounded = parsed.decimals > 0 ? current.toFixed(parsed.decimals) : String(Math.round(current));
  const shown = parsed.grouped ? Number(rounded).toLocaleString("en-US", { minimumFractionDigits: parsed.decimals, maximumFractionDigits: parsed.decimals }) : rounded;

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="tabular-nums">
        {parsed.prefix}
        {shown}
        {parsed.suffix}
      </span>
    </span>
  );
}
