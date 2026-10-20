"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  children: React.ReactNode;
  className?: string;
  /**
   * "blur": fades in while a 6px blur clears (text), the way the sample's text blocks appear.
   * "wipe": opens from the bottom edge upward (icons).
   */
  variant?: "blur" | "wipe";
  /** Seconds to wait before starting, to stagger neighbours. */
  delay?: number;
};

const FADE_EASE = "cubic-bezier(0.47, 0, 0.745, 0.715)";
const WIPE_EASE = "cubic-bezier(0.645, 0.045, 0.355, 1)";
const WIPE_CLOSED = "polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)";
const WIPE_OPEN = "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)";

/**
 * Plays an entrance animation the first time the content scrolls into view.
 * Content that is already on screen when the page loads is left alone, content
 * is fully visible without JavaScript, and visitors who prefer reduced motion
 * never see it hidden.
 */
export default function Reveal({ children, className, variant = "blur", delay = 0 }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"visible" | "hidden" | "shown">("visible");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof IntersectionObserver === "undefined") return;

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.9 && rect.bottom > 0) return; // already in view

    setState("hidden");
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setState("shown");
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const style: React.CSSProperties =
    variant === "blur"
      ? state === "hidden"
        ? { opacity: 0, filter: "blur(6px)" }
        : state === "shown"
          ? {
              opacity: 1,
              filter: "blur(0px)",
              transition: `opacity 0.7s ${FADE_EASE} ${delay}s, filter 1s ${FADE_EASE} ${delay}s`,
            }
          : {}
      : state === "hidden"
        ? { clipPath: WIPE_CLOSED }
        : state === "shown"
          ? { clipPath: WIPE_OPEN, transition: `clip-path 1.2s ${WIPE_EASE} ${delay}s` }
          : {};

  return (
    <div ref={ref} className={className} style={style}>
      {children}
    </div>
  );
}
