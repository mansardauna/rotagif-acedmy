"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import type { Photo } from "@/lib/programPages";

type Voice = { quote: string; name: string; detail?: string };

/**
 * One reflection at a time. A photo sits beside the quote, with arrows at the
 * edges of the section and dots underneath, as on the sample page.
 */
export default function VoicesCarousel({ items, photo }: { items: Voice[]; photo?: Photo }) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const count = items.length;

  const go = useCallback(
    (next: number, dir?: 1 | -1) => {
      const target = ((next % count) + count) % count;
      setDirection(dir ?? (next >= index ? 1 : -1));
      setIndex(target);
    },
    [count, index],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null;
      if (!el?.closest("[data-voices]")) return;
      if (e.key === "ArrowLeft") go(index - 1, -1);
      if (e.key === "ArrowRight") go(index + 1, 1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [go, index]);

  if (count === 0) return null;
  const current = items[index];

  const arrow =
    "absolute top-1/2 z-10 -translate-y-1/2 rounded-full px-3 py-2 text-3xl leading-none text-[#41122B] transition-colors hover:bg-white hover:text-secondary focus-visible:outline-2 focus-visible:outline-secondary";

  return (
    <div data-voices className="relative mx-auto mt-12 max-w-6xl">
      <button type="button" onClick={() => go(index - 1, -1)} aria-label="Previous reflection" className={`${arrow} left-0 sm:-left-2`}>
        &larr;
      </button>
      <button type="button" onClick={() => go(index + 1, 1)} aria-label="Next reflection" className={`${arrow} right-0 sm:-right-2`}>
        &rarr;
      </button>

      <div
        className={`mx-auto grid max-w-5xl items-center gap-10 px-12 sm:px-20 ${photo ? "md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] md:gap-16" : ""}`}
      >
        {photo && (
          <div className="relative mx-auto aspect-[4/5] w-full max-w-[280px] overflow-hidden rounded-3xl bg-white/60 md:max-w-none">
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              sizes="(max-width: 768px) 70vw, 300px"
              className="object-cover"
              style={photo.position ? { objectPosition: photo.position } : undefined}
            />
          </div>
        )}

        <figure
          key={index}
          style={{ animation: `${direction === 1 ? "voiceNext" : "voicePrev"} 0.55s cubic-bezier(0.22, 0.61, 0.36, 1)` }}
          className="min-w-0 text-left"
          aria-live="polite"
        >
          <span aria-hidden="true" className="block font-serif text-8xl leading-[0.7] text-[#41122B]">
            &ldquo;
          </span>
          <blockquote className="mt-4 text-xl leading-relaxed text-gray-800 sm:text-2xl">{current.quote}</blockquote>
          <div className="my-6 h-px w-14 bg-gray-500" aria-hidden="true" />
          <figcaption className="text-gray-700">
            <span className="block">{current.name}</span>
            {current.detail && <span className="block text-gray-500">{current.detail}</span>}
          </figcaption>
        </figure>
      </div>

      <div className="mt-10 flex justify-center gap-2.5" role="tablist" aria-label="Choose a reflection">
        {items.map((_, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={`Reflection ${i + 1} of ${count}`}
            onClick={() => go(i)}
            className={`h-2.5 w-2.5 rounded-full border border-[#41122B] transition-colors ${i === index ? "bg-[#41122B]" : "bg-transparent hover:bg-[#41122B]/40"}`}
          />
        ))}
      </div>

      <style>{`@keyframes voiceNext{from{opacity:0;transform:translateX(48px)}to{opacity:1;transform:none}} @keyframes voicePrev{from{opacity:0;transform:translateX(-48px)}to{opacity:1;transform:none}} @media (prefers-reduced-motion: reduce){[data-voices] figure{animation:none!important}}`}</style>
    </div>
  );
}
