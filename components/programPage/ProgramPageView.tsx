import Image from "next/image";
import Link from "next/link";
import CountUp from "@/components/globalComp/CountUp";
import type { ProgramPage } from "@/lib/programPages";
import SchoolRequestModal, { OpenSchoolFormButton } from "./SchoolRequestModal";
import SupportFloat from "./SupportFloat";

const SECTION = "mx-auto max-w-6xl px-5 sm:px-6 lg:px-8";

function Kicker({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return (
    <p className={`text-sm font-semibold uppercase tracking-[0.18em] ${light ? "text-accent0" : "text-secondary"}`}>{children}</p>
  );
}

const BTN = "rounded-full px-8 py-3.5 text-center font-semibold transition-colors";

export default function ProgramPageView({ page }: { page: ProgramPage }) {
  const usesSchoolForm =
    page.cta.primary.action === "school-form" || (page.heroActions ?? []).some((a) => a.action === "school-form");
  const questions = page.questions && page.questions.items.length > 0 ? page.questions : null;
  const voices = page.voices && page.voices.items.length > 0 ? page.voices : null;

  return (
    <main className="min-h-screen bg-white pt-[70px] lg:pt-0">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#41122B] lg:mx-4 lg:rounded-lg">
        <div className="relative min-h-[420px] sm:min-h-[500px] lg:min-h-[580px]">
          <Image src={page.heroImage.src} alt={page.heroImage.alt} fill priority sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#41122B] via-[#41122B]/55 to-[#41122B]/10" aria-hidden="true" />
          <div className={`${SECTION} relative flex min-h-[420px] items-end pb-10 sm:min-h-[500px] sm:pb-14 lg:min-h-[580px]`}>
            <div className="max-w-3xl">
              <h1 className="text-white">{page.title}</h1>
              <p className="mt-4 text-lg leading-relaxed text-gray-100 sm:text-xl">{page.subtitle}</p>
              {page.heroActions && (
                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                  {page.heroActions.map((a) => {
                    const cls =
                      a.style === "donate"
                        ? `${BTN} bg-secondary text-white shadow-lg shadow-black/30 ring-2 ring-white/70 hover:bg-secondary/90`
                        : `${BTN} bg-white/10 text-white ring-1 ring-white/50 backdrop-blur hover:bg-white/20`;
                    return a.action === "school-form" ? (
                      <OpenSchoolFormButton key={a.label} label={a.label} className={cls} />
                    ) : (
                      <Link key={a.label} href={a.href ?? "/"} className={cls}>
                        {a.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Intro */}
      {page.intro && (
        <section className={`${SECTION} py-14 sm:py-16`}>
          <div className="max-w-4xl space-y-6">
            {page.intro.map((p, i) => (
              <p key={p} className={i === 0 ? "text-xl leading-relaxed text-gray-900 sm:text-2xl" : "text-lg leading-relaxed text-gray-600"}>
                {p}
              </p>
            ))}
          </div>
        </section>
      )}

      {/* Headline number */}
      {page.headlineStat && (
        <section className={`${SECTION} ${page.intro ? "" : "pt-14 sm:pt-16"} pb-14 sm:pb-16`}>
          <div className="grid items-center gap-8 rounded-3xl bg-gradient-to-br from-[#41122B] to-secondary px-6 py-10 text-white sm:px-10 sm:py-14 md:grid-cols-[auto_1fr] md:gap-14 lg:px-16">
            <div>
              <p className="font-cal-sans text-7xl leading-none text-white sm:text-8xl lg:text-9xl">
                <CountUp value={page.headlineStat.value} />
              </p>
              <p className="mt-3 text-sm font-semibold uppercase tracking-[0.18em] text-accent0">{page.headlineStat.label}</p>
            </div>
            <p className="max-w-xl text-xl leading-relaxed text-gray-100 sm:text-2xl">{page.headlineStat.text}</p>
          </div>
        </section>
      )}

      {/* Photo pair */}
      {page.photoPair && (
        <section className={`${SECTION} pb-14 sm:pb-16`}>
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
            {page.photoPair.map((ph) => (
              <div key={ph.src} className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-gray-100">
                <Image src={ph.src} alt={ph.alt} fill sizes="(max-width: 640px) 100vw, 50vw" className="object-cover" />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Content sections */}
      {page.sections.map((s) => (
        <section key={s.heading} className="border-t border-gray-100">
          <div className={`${SECTION} grid gap-8 py-14 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-16`}>
            <div>
              {s.kicker && <Kicker>{s.kicker}</Kicker>}
              <h2 className={`font-cal-sans text-3xl text-gray-900 sm:text-4xl ${s.kicker ? "mt-3" : ""}`}>{s.heading}</h2>
            </div>
            <div className="space-y-6 text-lg leading-relaxed text-gray-700">
              {s.paragraphs?.map((p) => <p key={p}>{p}</p>)}
              {s.listIntro && <p>{s.listIntro}</p>}
              {s.list && (
                <ul className="space-y-3">
                  {s.list.map((item) => (
                    <li key={item} className="flex gap-4">
                      <span className="mt-3 h-2 w-2 shrink-0 rounded-full bg-secondary" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
              {s.stat && (
                <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-2xl bg-primary/50 px-6 py-5 text-gray-900">
                  <span className="font-cal-sans text-5xl text-secondary sm:text-6xl">
                    <CountUp value={s.stat.value} />
                  </span>
                  <span className="min-w-0 flex-1 basis-56 text-xl leading-snug">{s.stat.text}</span>
                </p>
              )}
              {s.highlight && <p className="border-l-4 border-secondary pl-5 text-xl font-semibold leading-snug text-gray-900">{s.highlight}</p>}
            </div>
          </div>
        </section>
      ))}

      {/* Donation band */}
      {page.support && (
        <section className={`${SECTION} py-6 sm:py-10`}>
          <div className="flex flex-col items-start gap-6 rounded-3xl bg-secondary px-6 py-9 text-white shadow-xl shadow-secondary/25 sm:px-10 md:flex-row md:items-center md:justify-between md:gap-10 md:py-12">
            <div className="max-w-2xl">
              <h2 className="font-cal-sans text-3xl text-white sm:text-4xl">{page.support.heading}</h2>
              <p className="mt-3 text-lg leading-relaxed text-white/90 sm:text-xl">{page.support.text}</p>
            </div>
            <Link
              href={page.support.href}
              className="w-full shrink-0 rounded-full bg-white px-9 py-4 text-center text-lg font-bold text-secondary shadow-lg transition-transform hover:scale-[1.03] md:w-auto"
            >
              {page.support.label}
            </Link>
          </div>
        </section>
      )}

      {/* The girls' own questions (shown once the team supplies them) */}
      {questions && (
        <section className="bg-primary/50">
          <div className={`${SECTION} py-14 sm:py-20`}>
            <div className="mx-auto max-w-3xl text-center">
              <Kicker>{questions.kicker}</Kicker>
              <h2 className="mt-3 font-cal-sans text-3xl text-gray-900 sm:text-4xl">{questions.heading}</h2>
              <div className="mt-6 space-y-3 text-lg leading-relaxed text-gray-700">
                {questions.intro.map((p) => <p key={p}>{p}</p>)}
              </div>
            </div>
            <ul className="mx-auto mt-10 flex max-w-4xl flex-wrap justify-center gap-3">
              {questions.items.map((q) => (
                <li key={q} className="rounded-2xl rounded-bl-sm bg-white px-5 py-3 text-base text-gray-800 shadow-sm ring-1 ring-gray-100 sm:text-lg">
                  &ldquo;{q}&rdquo;
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Participant voices (shown once the team supplies them) */}
      {voices && (
        <section className={`${SECTION} py-14 sm:py-20`}>
          <div className="max-w-3xl">
            <Kicker>{voices.kicker}</Kicker>
            <h2 className="mt-3 font-cal-sans text-3xl text-gray-900 sm:text-4xl">{voices.heading}</h2>
            <div className="mt-6 space-y-3 text-lg leading-relaxed text-gray-700">
              {voices.intro.map((p) => <p key={p}>{p}</p>)}
            </div>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {voices.items.map((v) => (
              <figure key={v.quote} className="flex flex-col rounded-3xl bg-primary/50 p-7 sm:p-9">
                <blockquote className="flex-1 text-xl leading-relaxed text-gray-900">&ldquo;{v.quote}&rdquo;</blockquote>
                <figcaption className="mt-6 border-t border-secondary/20 pt-4">
                  <span className="block font-semibold text-gray-900">{v.name}</span>
                  {v.detail && <span className="block text-sm text-gray-600">{v.detail}</span>}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Implementation model */}
      {page.model && (
        <section className="border-t border-gray-100 bg-[#fdf7fa]">
          <div className={`${SECTION} py-14 sm:py-20`}>
            <div className="max-w-3xl">
              <Kicker>{page.model.kicker}</Kicker>
              <h2 className="mt-3 font-cal-sans text-3xl text-gray-900 sm:text-4xl">{page.model.heading}</h2>
            </div>
            <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {page.model.steps.map((step, i) => (
                <li key={step.title} className="rounded-3xl bg-white p-7 ring-1 ring-gray-100">
                  <span className="font-cal-sans text-5xl leading-none text-primary">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-4 font-cal-sans text-xl text-gray-900">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-gray-600">{step.body}</p>
                </li>
              ))}
            </ol>
            <p className="mt-10 max-w-3xl text-xl font-semibold leading-snug text-gray-900">{page.model.closing}</p>
          </div>
        </section>
      )}

      {/* Gallery */}
      {page.gallery && (
        <section className="border-t border-gray-100">
          <div className={`${SECTION} py-14 sm:py-16`}>
            <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
              {page.gallery.map((g) => (
                <div key={g.src} className="mb-4 break-inside-avoid overflow-hidden rounded-2xl bg-gray-100">
                  <Image
                    src={g.src}
                    alt={g.alt}
                    width={1200}
                    height={900}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="h-auto w-full"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Call to action */}
      <section className={`${SECTION} py-14 sm:py-20`}>
        <div className="rounded-3xl bg-gradient-to-br from-[#41122B] to-secondary px-6 py-12 text-white sm:px-12 sm:py-16">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="font-cal-sans text-3xl text-white sm:text-4xl">{page.cta.heading}</h2>
            <div className="mt-5 space-y-3 text-lg leading-relaxed text-gray-100">
              {page.cta.body.map((p) => <p key={p}>{p}</p>)}
            </div>
            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              {page.cta.primary.action === "school-form" ? (
                <OpenSchoolFormButton label={page.cta.primary.label} className={`${BTN} bg-white text-secondary hover:bg-primary`} />
              ) : (
                <Link href={page.cta.primary.href ?? "/"} className={`${BTN} bg-white text-secondary hover:bg-primary`}>
                  {page.cta.primary.label}
                </Link>
              )}
              {page.cta.secondary && (
                <Link
                  href={page.cta.secondary.href}
                  className={`${BTN} bg-white/10 text-white ring-1 ring-white/40 hover:bg-white/20`}
                >
                  {page.cta.secondary.label}
                </Link>
              )}
            </div>
            {page.cta.donateLabel && (
              <div className="mt-6">
                <Link
                  href="/donate"
                  className="inline-block w-full rounded-full bg-accent0 px-9 py-3.5 text-center font-bold text-[#41122B] shadow-lg transition-colors hover:bg-white sm:w-auto"
                >
                  {page.cta.donateLabel}
                </Link>
              </div>
            )}
            <p className="mt-8 text-sm text-gray-200">
              <a href="https://www.rotagif.com" className="hover:underline">www.rotagif.com</a>
              <span className="mx-3" aria-hidden="true">|</span>
              <a href="mailto:info@rotagif.com" className="hover:underline">info@rotagif.com</a>
            </p>
          </div>
        </div>
      </section>

      {usesSchoolForm && <SchoolRequestModal programName={page.shortName ?? page.menuLabel} />}
      {page.support && <SupportFloat label={page.support.label} href={page.support.href} />}
    </main>
  );
}
