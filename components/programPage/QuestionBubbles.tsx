import Image from "next/image";
import type { Photo } from "@/lib/programPages";

// Colors for the bubbles, taken from the ROTAGI palette plus a few supporting tones.
const COLORS = ["#41122B", "#D62D88", "#7A1D4F", "#EB3F2B", "#2F6DB5", "#5B2A86", "#1E8A7A", "#B0245F"];

// Where each bubble sits on wide screens (percent of the band), the way the sample
// scatters them. Anything past the last position simply wraps below.
const SPOTS: { left: number; top: number }[] = [
  { left: 36, top: 8 },
  { left: 58, top: 3 },
  { left: 74, top: 24 },
  { left: 12, top: 40 },
  { left: 40, top: 33 },
  { left: 56, top: 52 },
  { left: 72, top: 62 },
  { left: 22, top: 70 },
];

type Props = {
  heading: string;
  kicker: string;
  intro: string[];
  items: string[];
  photo?: Photo;
};

/** The girls' own questions, as colored speech bubbles scattered over a band. */
export default function QuestionBubbles({ heading, kicker, intro, items, photo }: Props) {
  const scattered = items.slice(0, SPOTS.length);
  const rest = items.slice(SPOTS.length);

  const Bubble = ({ text, i, className = "", style }: { text: string; i: number; className?: string; style?: React.CSSProperties }) => {
    const color = COLORS[i % COLORS.length];
    const oval = i % 3 === 0;
    const tailSide = i % 2 === 0 ? "after:right-8" : "after:left-8";
    return (
      <li
        style={{ backgroundColor: color, ["--tail" as string]: color, ...style }}
        className={`relative max-w-[16rem] px-6 py-4 text-base leading-snug text-white shadow-md after:absolute after:top-full after:h-0 after:w-0 after:border-x-[10px] after:border-t-[16px] after:border-x-transparent after:border-t-[color:var(--tail)] after:content-[''] ${tailSide} ${
          oval ? "rounded-[2.5rem]" : "rounded-2xl"
        } ${className}`}
      >
        {text}
      </li>
    );
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#F7C8DD] via-[#E9B8E8] to-[#B9C8F5]">
      {photo && (
        <Image
          src={photo.src}
          alt=""
          fill
          sizes="100vw"
          className="object-cover opacity-30 mix-blend-multiply"
          style={photo.position ? { objectPosition: photo.position } : undefined}
        />
      )}
      <div className="relative mx-auto w-full max-w-6xl px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
        <div className="max-w-md">
          <h2 className="font-cal-sans text-3xl font-normal normal-case leading-snug text-[#41122B] sm:text-4xl">{heading}</h2>
          <p className="mt-3 text-sm font-semibold uppercase tracking-[0.18em] text-secondary">{kicker}</p>
          <div className="mt-5 space-y-2 text-base leading-relaxed text-[#41122B]/85">
            {intro.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>

        {/* Wide screens: scattered */}
        <ul className="relative mt-6 hidden h-[420px] lg:block">
          {scattered.map((q, i) => (
            <Bubble key={q} text={q} i={i} className="absolute" style={{ left: `${SPOTS[i].left}%`, top: `${SPOTS[i].top}%` }} />
          ))}
        </ul>

        {/* Smaller screens: a loose wrap */}
        <ul className="mt-10 flex flex-wrap justify-center gap-x-5 gap-y-9 lg:hidden">
          {scattered.map((q, i) => (
            <Bubble key={q} text={q} i={i} />
          ))}
        </ul>

        {rest.length > 0 && (
          <ul className="mt-12 flex flex-wrap justify-center gap-x-5 gap-y-9">
            {rest.map((q, i) => (
              <Bubble key={q} text={q} i={i + SPOTS.length} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
