"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowDown,
  Calendar,
  Clock,
  MapPin,
  Sparkles,
  Users2,
  Compass,
  Mic2,
  User,
  HeartHandshake,
  Mic,
  Trophy,
} from "lucide-react";
import Button from "@/components/ui/Button";
import CountUp from "@/components/globalComp/CountUp";
import { audience, expectations, features } from "@/lib/sheempower";

// ⚠️ INTERNAL CONCEPT PREVIEW — not linked from site nav, not announced.
// Built to show the org a possible "summit" treatment for SHE Empower,
// modeled loosely on WeAreTechWomen's Level Up Summit page. All dates,
// venue, speakers and agenda items below are placeholders for review —
// nothing here is confirmed or should be treated as a real announcement.

const galleryImages = [
  "/sheempower-1.png",
  "/sheempower-2.png",
  "/sheempower-3.png",
  "/sheempower-4.png",
];

const agenda = [
  { time: "9:00 AM", title: "Registration & Welcome Breakfast" },
  { time: "9:45 AM", title: "Opening Keynote: The State of Girls in African Tech" },
  ...expectations.slice(0, 4).map((item, i) => ({
    time: ["11:00 AM", "12:30 PM", "2:00 PM", "3:30 PM"][i],
    title: item.title,
  })),
  { time: "5:00 PM", title: "Closing Ceremony & Group Photo" },
];

const speakerSlots = [
  { name: "Arokoyo Olayemi", role: "Executive Director, ROTAGI", image: "/Arokoyo.png" },
  { name: undefined, role: "Keynote Speaker", image: undefined },
  { name: undefined, role: "Industry Leader", image: undefined },
  { name: undefined, role: "Alumna Spotlight", image: undefined },
];

const impactStats = [
  { icon: Users2, value: "500+", label: "Girls expected to attend" },
  { icon: HeartHandshake, value: "120", label: "Girls sponsored so far" },
  { icon: Mic, value: "12+", label: "Speakers & mentors confirmed" },
  { icon: Trophy, value: "1,000+", label: "Girls reached since 2021 (ROTAGI)" },
];

const whyAttend = [
  {
    icon: Compass,
    title: "A Chance to Discover",
    desc: "Get a real taste of AI, technology and digital careers through hands-on, interactive sessions.",
  },
  {
    icon: Users2,
    title: "A Chance to Connect",
    desc: "Meet other African girls and young women on the same journey, plus mentors who've walked the path.",
  },
  {
    icon: Mic2,
    title: "A Chance to Be Heard",
    desc: "Share your story, ask the questions that matter to you, and leave knowing you belong in the room.",
  },
];

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-3 text-center text-sm font-semibold tracking-wider text-[#D62D88]">
      {children}
    </p>
  );
}

export default function SheEmpowerSummitPreview() {
  return (
    <div className="bg-white font-dm-sans">
      {/* Internal review ribbon */}
      <div className="bg-black text-white text-center text-xs md:text-sm py-2 px-4">
        Concept preview for internal review only — dates, speakers, and agenda are placeholders, not final.
      </div>

      {/* HERO */}
      <section className="relative min-h-[640px] flex flex-col items-center justify-end bg-pink-950 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <Image src="/she-hero.jpg" alt="SHE Empower Summit" fill priority className="object-cover" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#41122B] via-[#41122B]/70 to-[#41122B]/40" />

        <div className="relative z-10 w-full pb-14 md:pb-20">
          <div className="mx-auto max-w-6xl px-6 lg:px-8 flex flex-col items-center text-center">
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/30 text-white text-xs tracking-widest uppercase backdrop-blur-md bg-white/10 mb-6"
            >
              <Sparkles className="w-3.5 h-3.5" />
              #SheEmpowerSummit2026
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="text-white font-cal-sans font-normal text-4xl sm:text-5xl md:text-7xl leading-[1.05] tracking-[-0.02em] uppercase max-w-4xl"
            >
              Empowering African Girls to Rise, Lead & Innovate
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="text-white/85 max-w-2xl mt-6 text-base md:text-lg leading-relaxed"
            >
              The SHE Empower Summit brings together African girls, young women, mentors,
              and industry leaders for a full day of AI literacy, leadership, and community.
            </motion.p>

            {/* Meta row */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="flex flex-wrap justify-center gap-x-10 gap-y-4 mt-10 text-white"
            >
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-pink-300" />
                <span className="text-sm md:text-base">Date — To Be Announced</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-pink-300" />
                <span className="text-sm md:text-base">9:00 AM – 5:00 PM</span>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-pink-300" />
                <span className="text-sm md:text-base">Abuja, Nigeria (proposed)</span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="flex flex-wrap justify-center gap-4 mt-10"
            >
              <Button href="#agenda" variant="secondary" className="bg-white text-black hover:bg-gray-100 rounded-full px-7 py-3.5 font-semibold">
                View Agenda
              </Button>
              <Button href="#speakers" variant="outline" className="rounded-full px-7 py-3.5 font-semibold">
                View Speakers
              </Button>
              <Button href="/sheempower/summit-preview/sponsor" variant="outline" className="rounded-full px-7 py-3.5 font-semibold">
                <HeartHandshake className="w-4 h-4 mr-2" />
                Sponsor a Girl
              </Button>
              <Button href="/sheempower/summit-preview/tickets" className="bg-[#D62D88] text-white hover:bg-[#D62D88]/90 rounded-full px-7 py-3.5 font-semibold">
                Get Tickets
                <ArrowDown className="w-4 h-4 ml-2" />
              </Button>
            </motion.div>
          </div>
        </div>
      </section>

      {/* OVERVIEW */}
      <section className="bg-primary px-6 py-20 md:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <SectionLabel>About the Summit</SectionLabel>
          <h2 className="uppercase leading-[1.1] text-black text-3xl md:text-5xl">
            More Than a Conference. A Movement.
          </h2>
          <p className="mt-6 text-base leading-relaxed text-[#373737]">
            Building on SHE Empower&rsquo;s first chapter in Abuja, the Summit scales that same
            energy into a full day of keynotes, hands-on AI &amp; digital skills workshops,
            mentorship, and celebration — designed so every African girl in the room leaves
            knowing she belongs in tech.
          </p>
        </div>
      </section>

      {/* IMPACT */}
      <section className="bg-white px-6 py-20 md:py-24">
        <div className="mx-auto max-w-6xl">
          <SectionLabel>Our Impact</SectionLabel>
          <h2 className="text-center uppercase leading-[1.1] text-black text-3xl md:text-5xl mb-4">
            Numbers Behind the Movement
          </h2>
          <p className="text-center text-sm text-[#5D677C] italic mb-14">
            Figures shown are projections for internal review — final numbers to be confirmed.
          </p>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {impactStats.map(({ icon: Icon, value, label }) => (
              <div key={label} className="rounded-2xl border border-gray-100 bg-primary p-8 text-center">
                <div className="mx-auto w-14 h-14 rounded-2xl bg-white flex items-center justify-center text-[#D62D88] mb-5 shadow-sm">
                  <Icon className="w-6 h-6" />
                </div>
                <p className="font-cal-sans text-3xl md:text-4xl text-black"><CountUp value={value} /></p>
                <p className="mt-2 text-sm text-[#5D677C] leading-relaxed">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHO SHOULD ATTEND */}
      <section className="bg-white px-6 py-20 md:py-24">
        <div className="mx-auto max-w-5xl">
          <SectionLabel>Who Should Attend</SectionLabel>
          <h2 className="text-center uppercase leading-[1.1] text-black text-3xl md:text-5xl mb-14">
            Built for the Whole Pipeline
          </h2>
          <div className="grid gap-6 md:grid-cols-2">
            {audience.map((item) => (
              <div key={item.title} className="rounded-2xl border border-gray-100 bg-white p-8 shadow-sm">
                <h4 className="text-2xl text-black">{item.title}</h4>
                <h5 className="mt-1 text-lg text-[#D62D88]">{item.subtitle}</h5>
                <ul className="mt-6 space-y-3">
                  {item.items.map((point) => (
                    <li key={point} className="text-sm text-[#5D677C] leading-relaxed">
                      • {point}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* KEY THEMES */}
      <section className="bg-[#41122B] px-6 py-20 md:py-24">
        <div className="mx-auto max-w-6xl">
          <p className="mb-3 text-center text-sm font-semibold tracking-wider text-pink-300">
            2026 Key Themes
          </p>
          <h2 className="text-center uppercase leading-[1.1] text-white text-3xl md:text-5xl mb-14">
            What We&rsquo;ll Dive Into
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((item) => (
              <div key={item.title} className="rounded-2xl bg-white/5 border border-white/10 p-6 text-center backdrop-blur-sm">
                {item.img && <img src={item.img} alt="" className="h-12 w-12 mx-auto mb-4" />}
                <h4 className="text-white text-lg">{item.title}</h4>
                <p className="mt-2 text-sm text-white/70 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY ATTEND */}
      <section className="bg-white px-6 py-20 md:py-24">
        <div className="mx-auto max-w-5xl">
          <SectionLabel>Why Attend</SectionLabel>
          <h2 className="text-center uppercase leading-[1.1] text-black text-3xl md:text-5xl mb-14">
            Three Reasons to Show Up
          </h2>
          <div className="grid gap-6 sm:grid-cols-3">
            {whyAttend.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="text-center px-2">
                <div className="mx-auto w-14 h-14 rounded-2xl bg-pink-50 flex items-center justify-center text-[#D62D88] mb-5">
                  <Icon className="w-6 h-6" />
                </div>
                <h4 className="text-black text-lg">{title}</h4>
                <p className="mt-2 text-sm text-[#5D677C] leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AGENDA */}
      <section id="agenda" className="bg-primary px-6 py-20 md:py-24 scroll-mt-24">
        <div className="mx-auto max-w-3xl">
          <SectionLabel>Draft Agenda 2026</SectionLabel>
          <h2 className="text-center uppercase leading-[1.1] text-black text-3xl md:text-5xl mb-4">
            A Full Day, Minute by Minute
          </h2>
          <p className="text-center text-sm text-[#5D677C] italic mb-14">
            Session order and timing shown here are illustrative — final agenda to follow.
          </p>
          <div className="flex flex-col divide-y divide-gray-200 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            {agenda.map((item) => (
              <div key={item.title} className="flex items-center gap-6 px-6 py-5">
                <span className="text-sm font-semibold text-[#D62D88] w-20 shrink-0">{item.time}</span>
                <span className="text-black text-sm md:text-base">{item.title}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SPEAKERS — editorial spotlight scroller */}
      <section id="speakers" className="bg-[#0B0710] px-6 py-20 md:py-24 scroll-mt-24 overflow-hidden">
        <div className="mx-auto max-w-6xl">
          <p className="mb-3 text-center text-sm font-semibold tracking-wider text-pink-400">
            2026 Speaker Lineup
          </p>
          <h2 className="text-center uppercase leading-[1.1] text-white text-3xl md:text-5xl mb-3">
            Voices That Will Take the Stage
          </h2>
          <p className="text-center text-sm text-white/50 max-w-xl mx-auto mb-14">
            Swipe through the lineup — the keynote leads, three more seats are still being confirmed.
          </p>

          <div className="flex gap-5 overflow-x-auto pb-6 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-6 px-6">
            {speakerSlots.map((s, i) => {
              const featured = i === 0;
              return (
                <div
                  key={i}
                  className={`relative shrink-0 snap-start rounded-[28px] overflow-hidden group ${
                    featured ? "w-[280px] h-[420px] md:w-[360px] md:h-[480px]" : "w-[220px] h-[380px] md:w-[260px] md:h-[420px]"
                  }`}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-pink-900/40 to-[#41122B]" />
                  {s.image ? (
                    <Image
                      src={s.image}
                      alt={s.name || "Speaker"}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <User className="w-14 h-14 text-white/20" strokeWidth={1} />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />

                  <div className="absolute top-5 left-5 text-white/40 text-xs font-semibold tracking-widest">
                    {String(i + 1).padStart(2, "0")}
                  </div>
                  {featured && (
                    <div className="absolute top-5 right-5 px-3 py-1 rounded-full bg-[#D62D88] text-white text-[10px] font-bold uppercase tracking-wider">
                      Keynote
                    </div>
                  )}

                  <div className="absolute bottom-0 left-0 right-0 p-6">
                    {s.name ? (
                      <h3 className="font-cal-sans text-white text-xl leading-tight">{s.name}</h3>
                    ) : (
                      <h3 className="font-cal-sans text-white/60 text-xl italic leading-tight">Speaker TBA</h3>
                    )}
                    <p className="text-pink-300 text-xs font-semibold mt-1.5 tracking-wide uppercase">{s.role}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* GALLERY (from 2021 chapter) */}
      <section className="bg-primary px-6 py-20 md:py-24">
        <div className="mx-auto max-w-6xl">
          <SectionLabel>From Our First Chapter</SectionLabel>
          <h2 className="text-center uppercase leading-[1.1] text-black text-3xl md:text-5xl mb-14">
            SHE Empower, 2021
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {galleryImages.map((img) => (
              <div key={img} className="relative w-full h-[16rem] rounded-2xl overflow-hidden">
                <Image src={img} alt="SHE Empower gallery" fill className="object-cover" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* REGISTER / SPONSOR CTA */}
      <section id="register" className="bg-white px-6 py-24 text-center scroll-mt-24">
        <div className="mx-auto max-w-2xl">
          <h2 className="uppercase leading-[1.1] text-black text-3xl md:text-5xl mb-6">
            Be the First to Know
          </h2>
          <p className="text-[#5D677C] leading-relaxed mb-10">
            This is a concept preview. Once approved, this page becomes the real registration
            hub — tickets, sponsors, and the confirmed agenda will live here.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button href="/sheempower" variant="ghost" className="rounded-full px-8 py-3.5 border border-gray-200">
              Back to SHE Empower
            </Button>
            <Link
              href="/sheempower/summit-preview/tickets"
              className="inline-flex items-center justify-center rounded-full px-8 py-3.5 font-semibold border-2 border-[#D62D88] text-[#D62D88] hover:bg-pink-50 transition-all"
            >
              Get Tickets
            </Link>
            <Link
              href="/sheempower/summit-preview/sponsor"
              className="inline-flex items-center justify-center rounded-full px-8 py-3.5 font-semibold bg-[#D62D88] text-white hover:bg-[#D62D88]/90 transition-all"
            >
              Become a Sponsor
            </Link>
          </div>
        </div>
      </section>

      {/* Persistent floating CTA — keeps "Sponsor a Girl" reachable while scrolling */}
      <Link
        href="/sheempower/summit-preview/sponsor"
        className="fixed bottom-6 right-6 z-50 inline-flex items-center gap-2 rounded-full bg-[#D62D88] text-white px-5 py-3.5 font-semibold text-sm shadow-lg shadow-pink-950/20 hover:bg-[#D62D88]/90 transition-all"
      >
        <HeartHandshake className="w-4 h-4" />
        Sponsor a Girl
      </Link>
    </div>
  );
}
