"use client";

import { useRef, useState } from "react";
import { Inter_Tight, Instrument_Serif } from "next/font/google";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

// Scoped to this section only (next/font/google's className only applies
// where it's attached) — same approach as TeamCoverflow, and the
// non-optimizable Font Awesome icon CSS below is loaded the normal way:
// Next.js hoists a <link> rendered in a component's own JSX into <head>
// automatically, so this stays self-contained without touching app/layout.tsx.
const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["italic", "normal"],
});

type AdvisoryMember = {
  name: string;
  email?: string;
  designation: string;
  image: string;
};

// Real ROTAGI Advisory Board — same three members/photos as the page above.
// No public email on file for any of them yet, so the email line is simply
// omitted per member rather than showing a placeholder/guessed address.
const ADVISORS: AdvisoryMember[] = [
  {
    name: "Dr. Tolulope Oko-Igare",
    designation: "Advisory Board Member",
    image: "/Tolulope.png",
  },
  {
    name: "Adetoro Okide",
    designation: "Advisory Board Member",
    image: "/Adetoro.png",
  },
  {
    name: "Abisayo Busari Akinnadeju",
    designation: "Advisory Board Member",
    image: "/Busari.png",
  },
];

function AnimatedContent({
  children,
  delay = 0,
  distance = 40,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  distance?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: distance, filter: "blur(10px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-100px" }}
      transition={{ duration: 0.8, delay, ease: [0.23, 1, 0.32, 1] }}
    >
      {children}
    </motion.div>
  );
}

export default function AdvisoryShowcase() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragState = useRef({ startX: 0, scrollLeft: 0 });

  const onPointerDown = (e: React.MouseEvent) => {
    const el = scrollRef.current;
    if (!el) return;
    setIsDragging(true);
    dragState.current = { startX: e.pageX - el.offsetLeft, scrollLeft: el.scrollLeft };
  };

  const onPointerMove = (e: React.MouseEvent) => {
    const el = scrollRef.current;
    if (!isDragging || !el) return;
    e.preventDefault();
    const x = e.pageX - el.offsetLeft;
    const walk = x - dragState.current.startX;
    el.scrollLeft = dragState.current.scrollLeft - walk;
  };

  const stopDragging = () => setIsDragging(false);

  return (
    <section
      className={`${interTight.className} w-full bg-white py-[120px] px-6 md:px-12 lg:px-24 overflow-hidden antialiased selection:bg-[#012366]/10 selection:text-[#012366]`}
      style={{ color: "#0e172b", fontFamily: "'Inter Tight', sans-serif" }}
    >
      <link
        rel="stylesheet"
        href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
      />
      <style>{`.no-scrollbar::-webkit-scrollbar { display: none; }`}</style>

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <header className="mb-[80px] max-w-[850px]">
          <AnimatedContent delay={0}>
            <div className="flex items-center gap-3 text-[#012366] text-[13px] font-bold uppercase tracking-[2px] mb-5">
              <span className="w-8 h-[2px] bg-[#012366]" />
              Advisory Board
            </div>
          </AnimatedContent>
          <AnimatedContent delay={0.15}>
            <h1 className="text-[clamp(42px,6.5vw,72px)] font-medium leading-[1.05] tracking-[-0.045em] mb-7 text-black">
              Wisdom Behind Our{" "}
              <span
                className={cn(instrumentSerif.className, "italic font-normal text-[#012366] pl-2")}
                style={{ fontFamily: "'Instrument Serif', serif" }}
              >
                Strategy
              </span>
            </h1>
          </AnimatedContent>
          <AnimatedContent delay={0.3}>
            <p className="text-[#65758b] text-[18px] md:text-[22px] leading-relaxed max-w-[580px] font-normal">
              Experienced voices guiding ROTAGI&apos;s growth, governance, and long-term
              impact for African girls and young women in tech.
            </p>
          </AnimatedContent>
        </header>

        {/* Advisor grid (drag-scroll row) */}
        <div className="relative group">
          <div
            ref={scrollRef}
            className="flex overflow-x-auto gap-8 md:gap-10 pb-12 no-scrollbar snap-x snap-mandatory cursor-grab active:cursor-grabbing"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            onMouseDown={onPointerDown}
            onMouseMove={onPointerMove}
            onMouseUp={stopDragging}
            onMouseLeave={stopDragging}
          >
            {ADVISORS.map((advisor, idx) => (
              <AnimatedContent
                key={advisor.name}
                delay={0.4 + idx * 0.1}
                distance={60}
                className="flex-none w-[85%] sm:w-[48%] lg:w-[calc(33.333%-27px)] snap-start group/card"
              >
                <div className="relative aspect-[1/1.25] rounded-[24px] overflow-hidden bg-[#f1f5f9] mb-7">
                  <img
                    src={advisor.image}
                    alt={advisor.name}
                    className="w-full h-full object-cover transition-transform duration-1000 ease-out group-hover/card:scale-110"
                    draggable={false}
                  />
                </div>
                <div className="flex flex-col items-start px-1">
                  <h3 className="text-2xl font-bold tracking-[-0.03em] text-[#0e172b] mb-0.5">
                    {advisor.name}
                  </h3>
                  {advisor.email ? (
                    <a
                      href={`mailto:${advisor.email}`}
                      className="text-[#012366] text-[15px] font-medium tracking-tight mb-0.5 no-underline transition-opacity hover:opacity-80"
                    >
                      {advisor.email}
                    </a>
                  ) : null}
                  <p className="text-[#65758b] text-[16px] font-normal leading-normal whitespace-nowrap overflow-hidden text-ellipsis mb-6">
                    {advisor.designation}
                  </p>
                  <div className="flex items-center gap-[22px]">
                    <a
                      href="#"
                      aria-label={`${advisor.name} on Facebook`}
                      className="text-[#cad5e0] text-[18px] transition-colors duration-300 hover:text-[#012366]"
                    >
                      <i className="fa-brands fa-facebook-f" />
                    </a>
                    <a
                      href="#"
                      aria-label={`${advisor.name} on Instagram`}
                      className="text-[#cad5e0] text-[18px] transition-colors duration-300 hover:text-[#012366]"
                    >
                      <i className="fa-brands fa-instagram" />
                    </a>
                    <a
                      href="#"
                      aria-label={`${advisor.name} on LinkedIn`}
                      className="text-[#cad5e0] text-[18px] transition-colors duration-300 hover:text-[#012366]"
                    >
                      <i className="fa-brands fa-linkedin-in" />
                    </a>
                  </div>
                </div>
              </AnimatedContent>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
