import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, MapPin, Monitor, Users } from "lucide-react";
import { PROGRAM_HUB, getHubProgram } from "@/lib/programHub";
import { PillarChips, ProgramGlyph, StatusBadge } from "@/components/programHub/ProgramBits";
import CountUp from "@/components/globalComp/CountUp";

type Params = { slug: string };

export function generateStaticParams() {
  // Programs that point at an existing page (SHE Empower, Pathways) have no detail page of their own.
  return PROGRAM_HUB.filter((p) => !p.externalPage).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const program = getHubProgram(slug);
  if (!program) return {};
  return {
    title: `${program.title} | ROTAGI Programs`,
    description: program.summary,
    // Concept build: remove with the same flag on /our-programs when it goes live.
    robots: { index: false, follow: false },
  };
}

export default async function ProgramDetailPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const program = getHubProgram(slug);
  if (!program || program.externalPage) notFound();

  const facts = [
    { icon: Users, label: "Who it's for", value: [program.audience, program.ages && `Ages ${program.ages}`].filter(Boolean).join(" · ") },
    { icon: Monitor, label: "Format", value: program.format },
    program.location && { icon: MapPin, label: "Where", value: program.location },
  ].filter(Boolean) as { icon: typeof Users; label: string; value: string }[];

  const related = PROGRAM_HUB.filter((p) => p.slug !== program.slug && (p.status === program.status || p.pillars.some((x) => program.pillars.includes(x)))).slice(0, 3);

  return (
    <main className="min-h-screen bg-[#fdf7fa] pt-[70px] lg:pt-0">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#41122B] lg:mx-4 lg:rounded-lg">
        {program.image && (
          <Image src={program.image} alt="" fill priority sizes="100vw" className="object-cover opacity-30" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#41122B] via-[#41122B]/70 to-[#41122B]/30" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-6 lg:px-8 pb-14 pt-8 md:pb-20">
          <Link href="/our-programs" className="inline-flex items-center gap-2 text-sm font-medium text-gray-200 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Back to programs
          </Link>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <StatusBadge status={program.status} className="bg-white/95" />
            <span className="inline-flex items-center gap-2 text-white/80">
              <ProgramGlyph icon={program.icon} className="h-5 w-5" />
            </span>
          </div>
          <h1 className="mt-4 max-w-4xl text-white">{program.title}</h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-gray-100">{program.tagline}</p>
        </div>
      </section>

      {/* Key facts */}
      <section className="relative z-10 mx-auto -mt-8 max-w-6xl px-5 sm:px-6 lg:px-8">
        <dl className="grid gap-4 rounded-3xl bg-white p-6 shadow-lg ring-1 ring-gray-100 md:grid-cols-3 md:p-8">
          {facts.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-secondary">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-gray-400">{label}</dt>
                <dd className="mt-1 font-medium text-gray-900">{value}</dd>
              </div>
            </div>
          ))}
        </dl>
      </section>

      {/* About */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
          <div>
            <h2 className="font-cal-sans text-3xl text-gray-900">About the program</h2>
            <div className="mt-6 space-y-5 text-lg leading-relaxed text-gray-700">
              {program.about.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>
            {program.note && <p className="mt-6 rounded-2xl bg-primary/60 p-5 text-gray-700">{program.note}</p>}
          </div>
          <aside className="h-fit rounded-3xl bg-white p-6 ring-1 ring-gray-100">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Pillars</p>
            <div className="mt-3">
              <PillarChips pillars={program.pillars} />
            </div>
            <p className="mt-6 flex items-start gap-2 text-sm text-gray-500">
              <CalendarDays className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              All ROTAGI programs are for girls and women only.
            </p>
          </aside>
        </div>
      </section>

      {/* Learning highlights */}
      {program.highlights && (
        <section className="mx-auto max-w-6xl px-5 pb-16 sm:px-6 lg:px-8">
          <h2 className="font-cal-sans text-3xl text-gray-900">What girls learn</h2>
          <ol className="mt-8 grid gap-5 sm:grid-cols-2">
            {program.highlights.map((h, i) => (
              <li key={h.title} className="flex gap-5 rounded-3xl bg-white p-6 ring-1 ring-gray-100">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-secondary font-cal-sans text-lg text-white">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-cal-sans text-xl text-gray-900">{h.title}</h3>
                  <p className="mt-1 leading-relaxed text-gray-600">{h.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Modules table */}
      {program.modules && (
        <section className="mx-auto max-w-6xl px-5 pb-16 sm:px-6 lg:px-8">
          <h2 className="font-cal-sans text-3xl text-gray-900">{program.modules.heading}</h2>
          <div className="mt-8 overflow-hidden rounded-3xl bg-white ring-1 ring-gray-100">
            <div className="hidden grid-cols-[1.6fr_0.8fr_1fr_1.4fr] gap-4 bg-gray-50 px-6 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500 md:grid">
              <span>Program</span>
              <span>Ages</span>
              <span>Audience</span>
              <span>Format</span>
            </div>
            <ul className="divide-y divide-gray-100">
              {program.modules.items.map((m) => (
                <li key={m.name} className="grid gap-1 px-6 py-5 md:grid-cols-[1.6fr_0.8fr_1fr_1.4fr] md:items-center md:gap-4">
                  <div>
                    <p className="font-semibold text-gray-900">{m.name}</p>
                    {(m.pillar || m.note) && (
                      <p className="mt-0.5 text-xs text-secondary">{[m.pillar, m.note].filter(Boolean).join(" · ")}</p>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">
                    <span className="font-medium text-gray-400 md:hidden">Ages: </span>
                    {m.ages ?? "Adult"}
                  </p>
                  <p className="text-sm text-gray-600">
                    <span className="font-medium text-gray-400 md:hidden">Audience: </span>
                    {m.audience}
                  </p>
                  <p className="text-sm text-gray-600">
                    <span className="font-medium text-gray-400 md:hidden">Format: </span>
                    {m.format}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Delivery steps */}
      {program.steps && (
        <section className="mx-auto max-w-6xl px-5 pb-16 sm:px-6 lg:px-8">
          <h2 className="font-cal-sans text-3xl text-gray-900">How it is delivered</h2>
          <ol className="mt-8 grid gap-5 md:grid-cols-3">
            {program.steps.map((s, i) => (
              <li key={s.title} className="rounded-3xl bg-white p-7 ring-1 ring-gray-100">
                <span className="text-xs font-semibold uppercase tracking-widest text-secondary">Step {String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 font-cal-sans text-xl text-gray-900">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-gray-600">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Stats */}
      {program.stats && (
        <section className="bg-[#41122B] py-14 text-white">
          <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
            <h2 className="font-cal-sans text-3xl text-white">Impact so far</h2>
            <dl className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-4">
              {program.stats.map((s) => (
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
      )}

      {/* Journey / places */}
      {program.places && (
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-6 lg:px-8">
          <h2 className="font-cal-sans text-3xl text-gray-900">Where it has happened</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {program.places.map((pl) => (
              <div key={pl.place} className="rounded-3xl bg-white p-7 ring-1 ring-gray-100">
                <h3 className="flex items-center gap-2 font-cal-sans text-xl text-gray-900">
                  <MapPin className="h-5 w-5 text-secondary" aria-hidden="true" />
                  {pl.place}
                </h3>
                <ul className="mt-4 space-y-2 text-gray-600">
                  {pl.lines.map((line, i) => (
                    <li key={line} className={i === 0 ? "" : "flex items-start gap-2 font-medium text-gray-800"}>
                      {i > 0 && <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-secondary" aria-hidden="true" />}
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Gallery */}
      {program.gallery && (
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-6 lg:px-8">
          <h2 className="font-cal-sans text-3xl text-gray-900">From the field</h2>
          <div className="mt-8 columns-1 gap-4 sm:columns-2 lg:columns-3">
            {program.gallery.map((g) => (
              <div key={g.src} className="mb-4 overflow-hidden rounded-2xl bg-gray-100 break-inside-avoid">
                <Image src={g.src} alt={g.alt} width={1200} height={900} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="h-auto w-full" />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-5 pb-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-br from-[#41122B] to-secondary p-10 text-center text-white md:p-14">
          <h2 className="font-cal-sans text-3xl text-white md:text-4xl">{program.cta.heading}</h2>
          {program.cta.body && <p className="mx-auto mt-4 max-w-2xl text-lg text-gray-100">{program.cta.body}</p>}
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {program.cta.links.map((l, i) => (
              <Link
                key={l.label}
                href={l.href}
                {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className={`w-full rounded-full px-7 py-3 text-center font-semibold transition-colors sm:w-auto ${
                  i === 0 ? "bg-white text-secondary hover:bg-primary" : "bg-white/10 text-white ring-1 ring-white/40 hover:bg-white/20"
                }`}
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Related */}
      {related.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-6 lg:px-8">
          <h2 className="font-cal-sans text-3xl text-gray-900">Related programs</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {related.map((r) => (
              <Link
                key={r.slug}
                href={r.externalPage ?? `/our-programs/${r.slug}`}
                className="group rounded-3xl bg-white p-6 ring-1 ring-gray-100 transition-shadow hover:shadow-lg"
              >
                <StatusBadge status={r.status} />
                <h3 className="mt-3 font-cal-sans text-xl text-gray-900">{r.title}</h3>
                <p className="mt-1 text-sm text-gray-600">{r.tagline}</p>
                <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-secondary">
                  View <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
