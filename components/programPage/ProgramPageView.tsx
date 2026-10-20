import Image from "next/image";
import Link from "next/link";
import CountUp from "@/components/globalComp/CountUp";
import type { Photo, ProgramPage } from "@/lib/programPages";
import SchoolRequestModal, { OpenSchoolFormButton } from "./SchoolRequestModal";
import SupportFloat from "./SupportFloat";
import VoicesCarousel from "./VoicesCarousel";
import Reveal from "./Reveal";
import ImplementationModel from "./ImplementationModel";
import QuestionBubbles from "./QuestionBubbles";

const WIDE = "mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-12";
const BTN = "rounded-full px-8 py-3.5 text-center font-semibold transition-colors";

function Pic({ photo, className = "", sizes, priority }: { photo: Photo; className?: string; sizes: string; priority?: boolean }) {
  return (
    <div className={`relative overflow-hidden bg-gray-100 ${className}`}>
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover"
        style={photo.position ? { objectPosition: photo.position } : undefined}
      />
    </div>
  );
}

export default function ProgramPageView({ page }: { page: ProgramPage }) {
  const usesSchoolForm =
    page.cta.primary.action === "school-form" || (page.heroActions ?? []).some((a) => a.action === "school-form");
  const questions = page.questions && page.questions.items.length > 0 ? page.questions : null;
  const voices = page.voices && page.voices.items.length > 0 ? page.voices : null;

  return (
    <main className="min-h-screen bg-white pt-[70px] lg:-mt-6 lg:pt-0">
      {/* The photo stays pinned under the header while the introduction card slides up over it */}
      <div className="relative">
        <div className="sticky top-[72px] z-0">
          <Pic photo={page.heroImage} className="h-[300px] w-full sm:h-[400px] lg:h-[500px]" sizes="100vw" priority />
        </div>

      {/* Introduction card, overlapping the photo */}
      <section className="relative z-10 -mt-10 sm:-mt-14">
        <div className="mx-auto w-full max-w-7xl rounded-t-[2rem] bg-white shadow-[0_-10px_40px_rgba(0,0,0,0.08)] lg:rounded-t-[3rem]">
          <div className={`${WIDE} grid gap-10 py-12 sm:py-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-16`}>
            <div>
              <h1 className="font-cal-sans text-4xl font-normal normal-case leading-tight text-gray-900 sm:text-5xl">{page.title}</h1>
              {page.subtitle && <p className="mt-4 text-xl leading-relaxed text-gray-600">{page.subtitle}</p>}
              {page.intro && (
                <div className="mt-6 space-y-5 text-lg leading-relaxed text-gray-700">
                  {page.intro.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
              )}
              {page.headlineStat && (
                <div className="mt-8">
                  <p className="font-cal-sans text-6xl leading-none text-secondary sm:text-7xl">
                    <CountUp value={page.headlineStat.value} />
                  </p>
                  <p className="mt-3 max-w-lg text-xl leading-snug text-secondary">{page.headlineStat.text}</p>
                </div>
              )}
              {page.heroActions && (
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  {page.heroActions.map((a) => {
                    const cls =
                      a.style === "donate"
                        ? `${BTN} bg-secondary text-white shadow-lg shadow-secondary/30 hover:bg-secondary/90`
                        : `${BTN} bg-white text-[#41122B] ring-2 ring-[#41122B]/80 hover:bg-primary`;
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
            <Pic
              photo={page.cardPhoto}
              className="aspect-[4/5] w-full max-w-md justify-self-center rounded-3xl lg:max-w-none lg:self-start"
              sizes="(max-width: 1024px) 90vw, 40vw"
            />
          </div>
        </div>
      </section>
      </div>

      {/* Alternating photo and text blocks */}
      {page.blocks.map((b, i) => (
        <section key={b.heading} className={i === 0 ? "pt-6 sm:pt-10" : ""}>
          {i > 0 && <div className="mx-auto h-px max-w-5xl bg-gray-300" aria-hidden="true" />}
          <div className={`${WIDE} grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-2 lg:gap-20`}>
            <Pic
              photo={b.photo}
              className={`aspect-[4/5] w-full max-w-sm justify-self-center rounded-3xl lg:max-w-md ${b.photoSide === "right" ? "lg:order-2" : ""}`}
              sizes="(max-width: 1024px) 80vw, 30vw"
            />
            <div>
              <Reveal>
                <h2 className="font-cal-sans text-3xl font-normal normal-case text-gray-900 sm:text-4xl">{b.heading}</h2>
                {b.kicker && <p className="mt-3 text-sm font-semibold uppercase tracking-[0.18em] text-secondary">{b.kicker}</p>}
              </Reveal>
              <Reveal className="mt-6 space-y-5 text-lg leading-relaxed text-gray-700">
                {b.paragraphs?.map((p) => (
                  <p key={p}>{p}</p>
                ))}
                {b.listIntro && <p>{b.listIntro}</p>}
                {b.list && (
                  <ul className="space-y-3">
                    {b.list.map((item) => (
                      <li key={item} className="flex gap-4">
                        <span className="mt-3 h-2 w-2 shrink-0 rounded-full bg-secondary" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {b.highlight && (
                  <p>
                    <span className="bg-[#FBD3E6] px-1 py-0.5 leading-loose text-gray-900 [box-decoration-break:clone]">
                      {b.highlight.lead && (
                        <span className="font-semibold">
                          <CountUp value={b.highlight.lead} />{" "}
                        </span>
                      )}
                      {b.highlight.text}
                    </span>
                  </p>
                )}
              </Reveal>
            </div>
          </div>
        </section>
      ))}

      {/* The girls' own questions (shown once the team supplies them) */}
      {questions && <QuestionBubbles {...questions} />}

      {/* Participant voices (a slider, shown once there are reflections) */}
      {voices && (
        <section className="bg-[#fdf1f7]">
          <div className={`${WIDE} py-16 sm:py-24`}>
            <div className="mx-auto max-w-3xl text-center">
              <h2 className="font-cal-sans text-3xl font-normal normal-case text-gray-900 sm:text-4xl">{voices.heading}</h2>
              <p className="mt-3 text-sm font-semibold uppercase tracking-[0.18em] text-secondary">{voices.kicker}</p>
              <div className="mt-6 space-y-2 text-lg leading-relaxed text-gray-700">
                {voices.intro.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            </div>
            <VoicesCarousel items={voices.items} photo={voices.photo} />
          </div>
        </section>
      )}

      {/* Full-width photo */}
      {page.bandPhoto && <Pic photo={page.bandPhoto} className="h-[300px] w-full sm:h-[400px] lg:h-[500px]" sizes="100vw" />}

      {/* Implementation model */}
      {page.model && (
        <section className="bg-[#fdf1f7]">
          <div className={`${WIDE} pb-6 pt-14 sm:pt-20`}>
            <h2 className="font-cal-sans text-3xl font-normal normal-case text-gray-900 sm:text-4xl">{page.model.heading}</h2>
            <p className="mt-3 text-sm font-semibold uppercase tracking-[0.18em] text-secondary">{page.model.kicker}</p>
            <ImplementationModel model={page.model} />
            <p className="mt-14 max-w-3xl text-lg leading-relaxed text-gray-700">{page.model.closing}</p>
          </div>
        </section>
      )}

      {/* Get involved */}
      <section className="bg-[#fdf1f7] pb-16 pt-12 sm:pb-20">
        <div className={`${WIDE} text-center`}>
          <h2 className="font-cal-sans text-3xl font-normal normal-case text-gray-900 sm:text-4xl">{page.cta.heading}</h2>
          <div className="mx-auto mt-5 max-w-2xl space-y-3 text-lg leading-relaxed text-gray-700">
            {page.cta.body.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            {page.cta.primary.action === "school-form" ? (
              <OpenSchoolFormButton label={page.cta.primary.label} className={`${BTN} bg-[#41122B] text-white hover:bg-[#41122B]/90`} />
            ) : (
              <Link href={page.cta.primary.href ?? "/"} className={`${BTN} bg-[#41122B] text-white hover:bg-[#41122B]/90`}>
                {page.cta.primary.label}
              </Link>
            )}
            {page.cta.secondary && (
              <Link href={page.cta.secondary.href} className={`${BTN} bg-white text-[#41122B] ring-2 ring-[#41122B]/80 hover:bg-primary`}>
                {page.cta.secondary.label}
              </Link>
            )}
          </div>

          {/* A line with a round donate button on it */}
          <div className="relative mx-auto mt-16 max-w-5xl py-14">
            <div className="absolute inset-x-0 top-1/2 h-px bg-gray-800/70" aria-hidden="true" />
            <Link
              href={page.support.href}
              className="relative mx-auto flex h-40 w-40 items-center justify-center rounded-full bg-secondary px-6 text-center text-lg font-semibold leading-snug text-white shadow-xl shadow-secondary/30 transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-secondary"
            >
              {page.support.label}
            </Link>
          </div>

        </div>
      </section>

      {usesSchoolForm && <SchoolRequestModal programName={page.shortName ?? page.menuLabel} />}
      <SupportFloat label={page.support.label} href={page.support.href} />
    </main>
  );
}
