"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { Photo } from "@/lib/programPages";

// Colors for the bubbles, taken from the ROTAGI palette plus a few supporting tones.
const COLORS = ["#41122B", "#D62D88", "#7A1D4F", "#EB3F2B", "#2F6DB5", "#5B2A86", "#1E8A7A", "#B0245F"];

// Where each bubble comes to rest on wide screens (percent of the band), spread
// across the whole picture the way the sample does. Anything past the last spot wraps below.
const SPOTS: { left: number; top: number }[] = [
  { left: 52, top: 8 },
  { left: 73, top: 6 },
  { left: 76, top: 31 },
  { left: 12, top: 46 },
  { left: 36, top: 36 },
  { left: 62, top: 54 },
  { left: 6, top: 74 },
  { left: 72, top: 80 },
];

// On wide screens each bubble starts off to the lower left and slides to its spot as the band scrolls into view.
const FROM_X = -200;
const FROM_Y = 346;

type Props = {
  heading: string;
  kicker: string;
  intro: string[];
  items: string[];
  photo?: Photo;
};

/** Short messages as colored speech bubbles that fly onto a photo as the band scrolls into view. */
export default function QuestionBubbles({ heading, kicker, intro, items, photo }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const scattered = items.slice(0, SPOTS.length);
  const rest = items.slice(SPOTS.length);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const wide = window.matchMedia("(min-width: 1024px)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const nodes = Array.from(section.querySelectorAll<HTMLElement>("[data-fly]"));
    let frame = 0;

    const apply = () => {
      frame = 0;
      if (!wide.matches || calm.matches) {
        nodes.forEach((n) => (n.style.transform = ""));
        return;
      }
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight;
      const progress = Math.min(1, Math.max(0, (vh - rect.top) / (vh * 0.85)));
      nodes.forEach((n, i) => {
        const t = Math.min(1, Math.max(0, progress * 1.35 - i * 0.05));
        const eased = 1 - Math.pow(1 - t, 3);
        const k = 1 - eased;
        n.style.transform = `translate(${FROM_X * k}px, ${FROM_Y * k}px)`;
        n.style.opacity = String(Math.min(1, 0.15 + eased * 1.2));
      });
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };

    apply();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [scattered.length]);

  const bubble = (text: string, i: number) => {
    const color = COLORS[i % COLORS.length];
    const oval = i % 3 === 0;
    const tailSide = i % 2 === 0 ? "after:right-9" : "after:left-9";
    return (
      <div
        style={{ backgroundColor: color, ["--tail" as string]: color }}
        className={`relative px-7 py-5 text-lg leading-snug text-white shadow-lg transition-transform duration-300 ease-out hover:-translate-y-1.5 hover:rotate-[-1.5deg] hover:scale-105 after:absolute after:top-full after:h-0 after:w-0 after:border-x-[12px] after:border-t-[20px] after:border-x-transparent after:border-t-[color:var(--tail)] after:content-[''] ${tailSide} ${
          oval ? "rounded-[3rem]" : "rounded-3xl"
        }`}
      >
        {text}
      </div>
    );
  };

  return (
    <section ref={sectionRef} className="relative overflow-hidden bg-[#9be8dc]">
      {photo && (
        <Image
          src={photo.src}
          alt=""
          fill
          sizes="100vw"
          className="object-cover"
          style={photo.position ? { objectPosition: photo.position } : undefined}
        />
      )}
      <div className="relative mx-auto w-full max-w-[90rem] px-5 py-14 sm:px-8 sm:py-20 lg:h-[780px] lg:px-12 lg:py-0">
        <div className="max-w-md lg:absolute lg:left-[11%] lg:top-[8%] lg:max-w-[28rem]">
          <h2 className="font-cal-sans text-3xl font-normal normal-case leading-snug text-[#41122B] sm:text-4xl">{heading}</h2>
          <p className="mt-3 text-sm font-semibold uppercase tracking-[0.18em] text-secondary">{kicker}</p>
          <div className="mt-5 space-y-2 text-base leading-relaxed text-[#41122B]/85">
            {intro.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>

        {/* Wide screens: spread over the whole picture, flying in on scroll */}
        <ul className="hidden lg:block">
          {scattered.map((q, i) => (
            <li
              key={q}
              data-fly
              className="absolute w-[15.5rem] will-change-transform xl:w-[16.5rem]"
              style={{ left: `${SPOTS[i].left}%`, top: `${SPOTS[i].top}%` }}
            >
              {bubble(q, i)}
            </li>
          ))}
        </ul>

        {/* Smaller screens: a loose wrap */}
        <ul className="mt-10 flex flex-wrap justify-center gap-x-5 gap-y-10 lg:hidden">
          {scattered.map((q, i) => (
            <li key={q} className="max-w-[17rem]">
              {bubble(q, i)}
            </li>
          ))}
        </ul>

        {rest.length > 0 && (
          <ul className="relative mt-12 flex flex-wrap justify-center gap-x-5 gap-y-10 lg:absolute lg:inset-x-12 lg:bottom-6 lg:mt-0">
            {rest.map((q, i) => (
              <li key={q} className="max-w-[17rem]">
                {bubble(q, i + SPOTS.length)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
