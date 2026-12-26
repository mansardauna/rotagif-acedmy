"use client";
import Image from "next/image";
import Link from "@/components/lms/Link";
import { useWelcomeVideo, WelcomePlayer } from "@/components/lms/WelcomeVideo";
import { getAllPrograms } from "@/lib/programs";

// Learning Pathways: where "Pathways (Self-Paced)" in the site's ACADEMY menu leads, as in the management prototype.
// The pathway photos and pages come from lib/programs.ts; the short lines are the prototype's.
const LINES: Record<string, string> = {
  "she-ignite": "Explore, discover and develop foundational skills.",
  "she-blossom": "Develop practical skills, creativity and confidence.",
  "she-blaze": "Build skills for future education and career opportunities.",
  "she-ascend": "Develop professional and entrepreneurial capabilities.",
};
const ages = (range: string) => range.replace(/^Ages\s*/, "").replace("-", "–");

export default function Programs() {
  const programs = getAllPrograms();
  const welcome = useWelcomeVideo();
  return (
    <>
      {/* The same hero as the website's former programmes page (components/programs/ProgramsHero.tsx). */}
      <section className="relative flex min-h-[400px] overflow-hidden bg-[#41122B] md:min-h-[500px] lg:mx-4 lg:rounded-lg">
        <Image src="/programs-hero.jpg" alt="" fill priority sizes="100vw" className="object-cover" />
        <div aria-hidden="true" className="absolute inset-0 bg-[#41122B]/70" />
        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-center justify-center px-6 py-16 text-center text-white lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80">ROTAGI Academy · Self-paced learning</p>
          <h1 className="mt-4 text-4xl uppercase leading-tight !text-white lg:text-6xl">Learning Pathways</h1>
          <div className="mx-auto mt-4 max-w-2xl space-y-3 text-base text-gray-100 md:text-lg">
            <p>Online learning for African girls and young women. Explore AI, technology and digital skills, alongside courses in personal and professional development.</p>
            <p>Learn at your own pace with courses and interactive activities designed for your age and learning level.</p>
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/" className="inline-flex items-center rounded-full bg-brand px-7 py-3 text-sm font-semibold text-white hover:bg-brand-dark">Explore courses</Link>
            <Link href="/register" className="inline-flex items-center rounded-full bg-white px-7 py-3 text-sm font-semibold text-black hover:bg-gray-100">Get your learner pass</Link>
            <Link href="/login" className="inline-flex items-center rounded-full border border-white/60 px-7 py-3 text-sm font-semibold text-white hover:bg-white/10">Sign in</Link>
          </div>
        </div>
      </section>

    <div className="wrap grid gap-16 pb-20 pt-16">
      <section aria-labelledby="find">
        <h2 id="find" className="text-3xl leading-[1.05] sm:text-4xl">Find your learning pathway</h2>
        <p className="mt-3 text-[0.95rem]">Choose a pathway suited to your age group and learning journey.</p>
        <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {programs.map((p) => (
            <li key={p.slug}>
              <Link href={`/programs/${p.slug}`} className="group flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white transition-shadow hover:shadow-[0_10px_30px_-14px_rgb(16_24_40/0.22)]">
                <span className="relative block h-48 overflow-hidden bg-blush">
                  <Image src={p.detailImage} alt="" fill sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                </span>
                <span className="flex flex-1 flex-col p-5">
                  <span className="chip self-start">Ages {ages(p.ageRange)}</span>
                  <span className="mt-3 font-display text-xl text-plum group-hover:text-brand-dark">{p.name}</span>
                  <span className="mt-1 text-sm">{LINES[p.slug] ?? p.headline}</span>
                  <span className="mt-auto pt-4 text-sm font-semibold text-brand-dark">Learn more →</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="how" className="grid items-center gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <h2 id="how" className="text-3xl leading-[1.05] sm:text-4xl">How self-paced learning works</h2>
          <p className="mt-4 max-w-md text-[0.95rem] leading-relaxed">How the Academy works: sign up, join a course, watch your lessons, take the quiz and earn a certificate with your name on it.</p>
          <Link href="/" className="btn mt-6">Discover available courses</Link>
        </div>
        {welcome && <WelcomePlayer video={welcome} className="shadow-[0_24px_60px_-20px_rgb(214_45_136/0.45)]" />}
      </section>
    </div>
    </>
  );
}
