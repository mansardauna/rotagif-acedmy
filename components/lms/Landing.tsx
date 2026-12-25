"use client";
import Preloader from "@/components/ui/Preloader";
import Image from "next/image";
import Link from "@/components/lms/Link";
import { useApi } from "@/lib/lms/api";
import { Notice } from "@/components/lms/ui";
import { useWelcomeVideo, WelcomePlayer } from "@/components/lms/WelcomeVideo";
import { getAllPrograms } from "@/lib/programs";

type Course = { id: string; slug: string; title: string; summary: string; minAge: number; maxAge: number | null };

// ROTAGI's four pathways: the photos and words come from the pathway pages (lib/programs.ts).
const pathways = getAllPrograms();

export default function Landing() {
  const { data, error } = useApi<{ courses: Course[] }>("/courses");
  const welcome = useWelcomeVideo();
  return (
    <>
      {/* Same size and layout as the home page hero (components/landingpage/Hero.tsx). */}
      <section className="relative mt-6 flex min-h-[800px] flex-col items-center justify-end overflow-hidden bg-pink-950 md:mt-0 lg:mx-4 lg:rounded-2xl">
        <Image src="/lms/school-group.jpg" alt="ROTAGI participants wearing pink lanyards, with two volunteers" fill priority sizes="100vw" className="object-cover" />
        <div aria-hidden="true" className="absolute inset-0 bg-[#41122B]/70" />
        <div className="relative z-10 w-full pb-16 md:pb-20">
          <div className="mx-auto flex w-full max-w-11/12 flex-col">
            <p className="w-fit rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-white backdrop-blur">ROTAGI Academy · Self-paced courses</p>
            <h1 className="mt-5 max-w-4xl text-5xl uppercase leading-[1.05] tracking-[-0.02em] !text-white sm:text-7xl">Wear it proudly.<br /><span className="text-[#ffb3da]">Learn it fully.</span></h1>
            <div className="mt-4 flex w-full flex-col gap-8 md:flex-row md:items-end">
              <p className="m-0 max-w-2xl text-base leading-[160%] text-white/80 md:text-lg">Watch, read and practise whenever you can. Your place is saved, and every course you finish earns a certificate anyone can check.</p>
              <div className="flex shrink-0 flex-wrap gap-3 md:ml-auto">
                <Link href="/register" className="inline-flex items-center rounded-full bg-brand px-8 py-3.5 text-sm font-semibold text-white hover:bg-brand-dark">Get your learner pass →</Link>
                <a href="#courses" className="inline-flex items-center rounded-full bg-white px-8 py-3.5 text-sm font-semibold text-black hover:bg-gray-100">See courses</a>
                <Link href="/login" className="inline-flex items-center rounded-full border border-white/60 px-8 py-3.5 text-sm font-semibold text-white hover:bg-white/10">Sign in</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Marquee />

      {welcome && (
        <section className="wrap grid items-center gap-8 pt-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" aria-labelledby="how">
          <div>
            <p className="kicker">New here?</p>
            <h2 id="how" className="mt-2 text-4xl leading-[1.05] sm:text-5xl">See how the academy works.</h2>
            <p className="mt-4 max-w-md text-[0.95rem] leading-relaxed">In two minutes, step by step: how to sign up, join a course, watch your lessons, take the quiz and earn a certificate with your name on it.</p>
            <Link href="/register" className="btn mt-6 !min-h-11 !rounded-full !px-7">Get your learner pass →</Link>
          </div>
          <WelcomePlayer video={welcome} className="shadow-[0_24px_60px_-20px_rgb(214_45_136/0.45)]" />
        </section>
      )}

      <section className="wrap py-20" aria-labelledby="paths">
        <p className="kicker">Pathways</p>
        <h2 id="paths" className="mt-2 text-4xl leading-[1.05] sm:text-5xl">One road, four stages.</h2>
        <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {pathways.map((p, i) => (
            <li key={p.slug}>
              <Link href={`/programs/${p.slug}`} className="group flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white transition-shadow hover:shadow-[0_10px_30px_-14px_rgb(16_24_40/0.22)]">
                <span className="relative block h-48 overflow-hidden bg-blush">
                  <Image src={p.detailImage} alt="" fill sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                  <span className="absolute left-3 top-3 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-plum">Stage {i + 1}</span>
                </span>
                <span className="flex flex-1 flex-col p-5">
                  <span className="chip self-start">{p.ageRange}</span>
                  <span className="mt-3 font-display text-xl text-plum group-hover:text-brand-dark">{p.name}</span>
                  <span className="mt-1 text-sm font-semibold text-brand-dark">{p.headline}</span>
                  <span className="mt-1 line-clamp-4 text-sm">{p.tagline}</span>
                  <span className="mt-auto pt-4 text-sm font-semibold text-brand-dark">Explore the pathway →</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
        <Link href="/programs" className="btn-quiet mt-8">Compare all four pathways</Link>
      </section>

      <section id="courses" className="wrap pb-4" aria-labelledby="open">
        <div className="flex items-end justify-between gap-4">
          <div><p className="kicker">Open now</p><h2 id="open" className="mt-2 text-3xl sm:text-4xl">Start learning today</h2></div>
          <Link href="/register" className="text-sm font-semibold text-brand-dark hover:underline">Create an account →</Link>
        </div>
        {!data && (error ? <div className="mt-4"><Notice tone="error">{error.message}</Notice></div> : <Preloader label="Loading courses" />)}
        {data && !data.courses.length && <p className="mt-4">No courses are published yet.</p>}
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data?.courses.map((c, i) => (
            <li key={c.id}>
              <Link href={`/courses/${c.slug}`} className="group flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white transition-shadow hover:shadow-[0_10px_30px_-14px_rgb(16_24_40/0.22)]">
                <span className="cover !h-40" aria-hidden="true"><span>{String(i + 1).padStart(2, "0")}</span></span>
                <span className="flex flex-1 flex-col p-5">
                  <span className="chip self-start">Ages {c.minAge}{c.maxAge ? `–${c.maxAge}` : "+"}</span>
                  <span className="mt-3 font-display text-xl text-plum group-hover:text-brand-dark">{c.title}</span>
                  <span className="mt-1 line-clamp-3 text-sm">{c.summary}</span>
                </span>
                <span className="flex justify-end border-t border-line px-5 py-3"><span className="btn">View course →</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

// A big scrolling band under the hero. The words run twice so the loop has no gap; it stands still for anyone who prefers less motion.
const BAND = ["Learn at your own pace", "Earn certificates", "Reaching out to African girls", "AI and technology", "Proud participant"];

function Marquee() {
  const words = [...BAND, ...BAND];
  return (
    <div className="marquee-band mt-10 overflow-hidden border-y-4 border-dashed border-white/40 bg-brand py-5 text-white sm:py-7" aria-label={BAND.join(", ")}>
      <div className="marquee-band-track flex w-max" aria-hidden="true">
        {words.map((w, i) => (
          <span key={i} className="flex items-center gap-8 pr-8 font-display text-3xl uppercase leading-none sm:gap-12 sm:pr-12 sm:text-5xl lg:text-6xl">
            {w}<span className="text-[#ffb3da]">●</span>
          </span>
        ))}
      </div>
    </div>
  );
}
