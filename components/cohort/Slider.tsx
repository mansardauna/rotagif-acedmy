"use client";
import { useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { A11y, Keyboard } from "swiper/modules";
import type { Swiper as SwiperType } from "swiper";
import "swiper/css";
import Icon from "./Icon";

// A section heading with a row of cards that slides sideways, so long lists keep the page short.
// Arrows sit beside the heading; on touch screens the cards swipe. With few cards the arrows hide.
export default function Slider<T>({ kicker, title, intro, items, render, keyOf, perView = 3, aside, id, tone = "white" }: {
  kicker?: string; title: string; intro?: React.ReactNode; items: T[]; render: (item: T, index: number) => React.ReactNode;
  keyOf: (item: T, index: number) => string; perView?: 2 | 3 | 4; aside?: React.ReactNode; id?: string; tone?: "white" | "blush";
}) {
  const [swiper, setSwiper] = useState<SwiperType | null>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const sync = (s: SwiperType) => setEdge({ start: s.isBeginning, end: s.isEnd });
  const headingId = `${id ?? title.replace(/\W+/g, "-").toLowerCase()}-title`;
  const many = items.length > perView;

  return (
    <section id={id} className={`scroll-mt-28 overflow-hidden py-16 sm:py-20 ${tone === "blush" ? "bg-blush" : ""}`} aria-labelledby={headingId}>
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            {kicker && <p className="kicker">{kicker}</p>}
            <h2 id={headingId} className="mt-2 text-4xl leading-[1.05] sm:text-5xl">{title}</h2>
            {intro && <div className="mt-4 text-[0.95rem] leading-relaxed">{intro}</div>}
          </div>
          <div className="flex items-center gap-4">
            {aside}
            <div className={`flex gap-2 ${many ? "" : "lg:hidden"}`}>
              <button type="button" className="slider-arrow" aria-label={`Previous ${title.toLowerCase()}`} disabled={edge.start} onClick={() => swiper?.slidePrev()}>
                <span className="block rotate-90"><Icon name="chevron" size={18} /></span>
              </button>
              <button type="button" className="slider-arrow" aria-label={`Next ${title.toLowerCase()}`} disabled={edge.end} onClick={() => swiper?.slideNext()}>
                <span className="block -rotate-90"><Icon name="chevron" size={18} /></span>
              </button>
            </div>
          </div>
        </div>

        <Swiper
          modules={[A11y, Keyboard]}
          keyboard={{ enabled: true, onlyInViewport: true }}
          onSwiper={(s) => { setSwiper(s); sync(s); }}
          onSlideChange={sync}
          onResize={sync}
          spaceBetween={20}
          slidesPerView={1.1}
          breakpoints={{ 640: { slidesPerView: 2.1 }, 1024: { slidesPerView: perView === 2 ? 2 : perView - 0.6 }, 1280: { slidesPerView: perView } }}
          className="mt-10 !overflow-visible lg:!overflow-hidden"
        >
          {items.map((item, i) => (
            <SwiperSlide key={keyOf(item, i)} className="!h-auto">{render(item, i)}</SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
}
