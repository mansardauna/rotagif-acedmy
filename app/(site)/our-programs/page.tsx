import type { Metadata } from "next";
import ProgramHubList from "@/components/programHub/ProgramHubList";
import CountUp from "@/components/globalComp/CountUp";
import { PILLARS } from "@/lib/programHub";

// Concept build: kept out of search results until the org approves it and it
// replaces /programs. Remove `robots` below when it goes live.
export const metadata: Metadata = {
  title: "Our Programs | ROTAGI",
  description:
    "Programs held and coming up from ROTAGI: school-based tech education, online tech skills trainings, community bridge sessions and scholarships for girls and women.",
  robots: { index: false, follow: false },
};

const REACH = [
  { value: "100", label: "Girls reached through Tech Star School" },
  { value: "3", label: "Partner schools" },
  { value: "2", label: "Locations in Nigeria" },
  { value: "7", label: "Online tech trainings for women" },
  { value: "50", label: "DataCamp scholarship licences" },
];

export default function OurProgramsPage() {
  return (
    <main className="min-h-screen bg-[#fdf7fa] pt-[70px] lg:pt-0">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#41122B] lg:mx-4 lg:rounded-lg">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-secondary/30 blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-tertiary/20 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto max-w-5xl px-5 sm:px-6 py-16 text-center sm:py-20 md:py-28">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-accent0">Our Programs</p>
          <h1 className="text-white">Programs that put girls and women in tech</h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-gray-100">
            From classrooms in Akure and Abuja to online trainings and community sessions, here is what ROTAGI has run and what is coming next.
            Every program is for girls and women only.
          </p>
          <a
            href="#programs"
            className="mt-8 inline-flex rounded-full bg-secondary px-8 py-3.5 font-semibold text-white shadow-lg shadow-black/20 transition-colors hover:bg-secondary/90"
          >
            Explore programs
          </a>
        </div>
      </section>

      <ProgramHubList />

      {/* Pillars */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-8 lg:px-12">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-secondary">How we teach</p>
          <h2 className="mt-2 font-cal-sans text-3xl text-gray-900 md:text-4xl">Three pillars behind every program</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {PILLARS.map((p, i) => (
            <div key={p.name} className="rounded-3xl bg-white p-8 ring-1 ring-gray-100">
              <span className="font-cal-sans text-5xl text-primary">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-2 font-cal-sans text-2xl text-gray-900">{p.name}</h3>
              <p className="text-sm font-semibold text-secondary">{p.meaning}</p>
              <p className="mt-3 leading-relaxed text-gray-600">{p.blurb}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Reach */}
      <section className="bg-[#41122B] py-16 text-white">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="mb-10 max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent0">Our reach so far</p>
            <h2 className="mt-2 font-cal-sans text-3xl text-white md:text-4xl">What the work looks like in numbers</h2>
          </div>
          <dl className="grid grid-cols-2 gap-6 md:grid-cols-5">
            {REACH.map((s) => (
              <div key={s.label} className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
                <dt className="sr-only">{s.label}</dt>
                <dd>
                  <span className="block font-cal-sans text-4xl text-white md:text-5xl"><CountUp value={s.value} /></span>
                  <span className="mt-2 block text-sm leading-snug text-gray-300">{s.label}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </main>
  );
}
