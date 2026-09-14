"use client";

import { useRef, useState } from "react";
import { Inter_Tight } from "next/font/google";
import { motion, AnimatePresence, useInView } from "framer-motion";
import { Users, Linkedin, Instagram, Twitter, ChevronLeft, ChevronRight } from "lucide-react";

// Scoped to this section only — next/font/google is this codebase's own
// convention for fonts (see app/layout.tsx), and its className only applies
// where we attach it, so it never touches global body/html styles the way a
// hand-rolled <link> tag injected at render time risks doing.
const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

type SocialLinks = {
  linkedin: string;
  instagram: string;
  x: string;
};

type TeamMember = {
  name: string;
  role: string;
  department?: string;
  image: string;
  objectPosition?: string;
  socials: SocialLinks;
};

// Real ROTAGI staff — same roster/photos as the grid above, reformatted for
// this carousel. Social links are placeholders ("#") until the real URLs
// are supplied; swap them in per member once available.
const TEAM: TeamMember[] = [
  {
    name: "Arokoyo Olayemi",
    role: "Executive Director",
    image: "/Arokoyo.png",
    socials: { linkedin: "#", instagram: "#", x: "#" },
  },
  {
    name: "Halimah Muhammad",
    role: "Junior Project Manager",
    department: "Operations Department",
    image: "/team/halimah-muhammad.jpg",
    socials: { linkedin: "#", instagram: "#", x: "#" },
  },
  {
    name: "Paul Anyebe",
    role: "Full Stack Developer",
    department: "IT Department",
    image: "/team/paul-anyebe.jpeg",
    socials: { linkedin: "#", instagram: "#", x: "#" },
  },
  {
    name: "Courage Umunna",
    role: "Social Media Manager",
    department: "Designer Department",
    image: "/team/courage-umunna.jpg",
    socials: { linkedin: "#", instagram: "#", x: "#" },
  },
  {
    name: "Barnabas Orsar",
    role: "Junior Project Manager",
    department: "Brand Storytelling & Communications",
    image: "/team/barnabas-orsar.jpeg",
    socials: { linkedin: "#", instagram: "#", x: "#" },
  },
  {
    name: "Lola Inès Raïssa Agondogo",
    role: "Junior Project Manager",
    department: "Program Department",
    image: "/team/lola-agondogo.png",
    socials: { linkedin: "#", instagram: "#", x: "#" },
  },
  {
    name: "Precious Oyewole",
    role: "Junior Project Manager",
    department: "Communication Department",
    image: "/team/precious-oyewole.jpeg",
    socials: { linkedin: "#", instagram: "#", x: "#" },
  },
  {
    name: "Samuel Kofoworola",
    role: "Junior Project Manager",
    department: "Program Department",
    image: "/team/samuel-kofoworola.jpeg",
    // Same crop fix as the grid above: a lot of empty wall space above his
    // head means top-anchored cropping cuts into his chin/beard instead.
    objectPosition: "center 41%",
    socials: { linkedin: "#", instagram: "#", x: "#" },
  },
  {
    name: "Tosin Adebowale",
    role: "Ambassador",
    image: "/team/tosin-adebowale.jpeg",
    socials: { linkedin: "#", instagram: "#", x: "#" },
  },
  {
    name: "Isah Godslove Sunday",
    role: "Ambassador",
    image: "/team/isah-sunday.jpg",
    socials: { linkedin: "#", instagram: "#", x: "#" },
  },
  {
    name: "Mary Oyetunji",
    role: "Ambassador",
    image: "/team/mary-oyetunji.jpg",
    socials: { linkedin: "#", instagram: "#", x: "#" },
  },
];

// Symmetric size/radius/zIndex falloff by distance from the centered card.
const POSITIONS = [
  { size: 364, radius: 40, zIndex: 50 }, // distance 0 — center
  { size: 264, radius: 36, zIndex: 40 }, // distance 1
  { size: 164, radius: 28, zIndex: 30 }, // distance 2
  { size: 64, radius: 16, zIndex: 20 }, // distance 3 — edges
];

const OFFSETS = [-3, -2, -1, 0, 1, 2, 3];

// True modulo (never negative) so the carousel index wraps seamlessly in
// both directions — no special-casing needed at either end of the array.
function mod(n: number, m: number) {
  return ((n % m) + m) % m;
}

function AnimatedContent({
  children,
  delay = 0,
  direction = "vertical",
}: {
  children: React.ReactNode;
  delay?: number;
  direction?: "vertical" | "horizontal";
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });
  const hidden =
    direction === "vertical" ? { opacity: 0, y: 30 } : { opacity: 0, x: -30 };

  return (
    <motion.div
      ref={ref}
      initial={hidden}
      animate={inView ? { opacity: 1, y: 0, x: 0 } : hidden}
      transition={{ duration: 0.7, delay, ease: [0.25, 0.1, 0.25, 1] }}
    >
      {children}
    </motion.div>
  );
}

export default function TeamCoverflow() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const N = TEAM.length;
  const active = TEAM[activeIndex];

  const goTo = (index: number) => setActiveIndex(mod(index, N));

  return (
    <section
      className={`${interTight.className} w-full bg-white py-20 md:py-32 overflow-hidden`}
    >
      <div className="max-w-[1400px] mx-auto px-6">
        {/* Header */}
        <div className="flex flex-col items-center text-center mb-16 md:mb-20">
          <AnimatedContent delay={0.1}>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F7F7F7] mb-6">
              <Users className="w-4 h-4 text-[#D62D88]" />
              <span className="text-[14px] font-medium text-[#5D5D5C]">
                Team members
              </span>
            </div>
          </AnimatedContent>
          <AnimatedContent delay={0.2}>
            <h2 className="text-[40px] md:text-[56px] leading-[1.1] font-medium text-[#161717] tracking-[-0.02em] mb-6 max-w-2xl">
              Trusted by teams who lead people
            </h2>
          </AnimatedContent>
          <AnimatedContent delay={0.3}>
            <p className="text-[18px] leading-[28px] text-[#5D5D5C] max-w-xl">
              Pushing limits, sharing ideas, and building lasting impact.
            </p>
          </AnimatedContent>
        </div>

        {/* Carousel */}
        <div className="flex flex-col items-center">
          <div
            className="relative w-full mb-12"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
          >
            <div className="h-[380px] w-full flex items-center justify-center">
              <div className="flex items-center justify-center gap-4 md:gap-6 w-full">
                {OFFSETS.map((offset) => {
                  const memberIndex = mod(activeIndex + offset, N);
                  const member = TEAM[memberIndex];
                  const { size, radius, zIndex } = POSITIONS[Math.abs(offset)];
                  const isCenter = offset === 0;

                  return (
                    <motion.div
                      key={memberIndex}
                      onClick={() => goTo(memberIndex)}
                      className="relative shrink-0 overflow-hidden cursor-pointer shadow-lg bg-gray-100"
                      style={{ zIndex }}
                      animate={{ width: size, height: size, borderRadius: radius }}
                      transition={{ type: "spring", stiffness: 180, damping: 24, mass: 0.8 }}
                    >
                      <img
                        src={member.image}
                        alt={member.name}
                        className="w-full h-full object-cover"
                        style={{ objectPosition: member.objectPosition || "top" }}
                      />
                      {!isCenter && (
                        <div className="absolute inset-0 bg-white/10 hover:bg-transparent transition-colors duration-300" />
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Arrows */}
            <button
              type="button"
              aria-label="Previous member"
              onClick={() => goTo(activeIndex - 1)}
              className={`absolute left-2 md:left-6 top-[190px] -translate-y-1/2 z-[60] w-10 h-10 md:w-12 md:h-12 bg-white border border-[#EAEAEB] rounded-full shadow-lg flex items-center justify-center transition-all duration-300 hover:border-[#D62D88] hover:text-[#D62D88] ${
                hovered
                  ? "opacity-100 translate-x-0"
                  : "opacity-0 -translate-x-3 pointer-events-none"
              }`}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label="Next member"
              onClick={() => goTo(activeIndex + 1)}
              className={`absolute right-2 md:right-6 top-[190px] -translate-y-1/2 z-[60] w-10 h-10 md:w-12 md:h-12 bg-white border border-[#EAEAEB] rounded-full shadow-lg flex items-center justify-center transition-all duration-300 hover:border-[#D62D88] hover:text-[#D62D88] ${
                hovered
                  ? "opacity-100 translate-x-0"
                  : "opacity-0 translate-x-3 pointer-events-none"
              }`}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Active profile details */}
          <div
            className={`flex flex-col items-center text-center ${
              active.department ? "h-[140px]" : "h-[120px]"
            }`}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activeIndex}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="flex flex-col items-center"
              >
                <h3 className="text-[24px] leading-[32px] font-medium text-[#161717] mb-1">
                  {active.name}
                </h3>
                <p
                  className={`text-[16px] leading-[24px] text-[#5D5D5C] ${
                    active.department ? "mb-1" : "mb-6"
                  }`}
                >
                  {active.role}
                </p>
                {active.department && (
                  <p className="text-[13px] leading-[20px] text-[#A3A2A3] mb-6">
                    {active.department}
                  </p>
                )}
                <div className="flex items-center gap-5">
                  <a
                    href={active.socials.linkedin}
                    className="text-[#A3A2A3] hover:text-[#D62D88] transition-colors p-1 group"
                    aria-label={`${active.name} on LinkedIn`}
                  >
                    <Linkedin className="w-5 h-5 transition-all group-hover:fill-[#D62D88]" strokeWidth={1.5} />
                  </a>
                  <a
                    href={active.socials.instagram}
                    className="text-[#A3A2A3] hover:text-[#D62D88] transition-colors p-1 group"
                    aria-label={`${active.name} on Instagram`}
                  >
                    <Instagram className="w-5 h-5 transition-all group-hover:fill-[#D62D88]" strokeWidth={1.5} />
                  </a>
                  <a
                    href={active.socials.x}
                    className="text-[#A3A2A3] hover:text-[#D62D88] transition-colors p-1 group"
                    aria-label={`${active.name} on X`}
                  >
                    <Twitter className="w-5 h-5 transition-all group-hover:fill-[#D62D88]" strokeWidth={1.5} />
                  </a>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
