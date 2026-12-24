"use client";
import Image from "next/image";
import Link from "@/components/cohort/Link";
import { useApi } from "@/lib/cohort/api";
import { day, money } from "@/lib/cohort/format";
import { Loading } from "@/components/cohort/ui";
import { useViewer } from "@/components/cohort/Shell";
import CourseGrid from "@/components/cohort/CourseGrid";

export type PublicCohort = {
  slug: string; programme: string; name: string; summary: string; startsOn: string; endsOn: string; timezone: string;
  minAge: number; maxAge?: number; applicationsCloseAt?: string; open: boolean;
  fee: { amount: number; currency: string; waiversOffered: boolean } | null;
};

// Photos the website already has for each programme, matched on the programme's name.
const PROGRAMME_ART: [RegExp, string][] = [
  [/product design|ui\s*\/?\s*ux/i, "/cohort-images/uiux.jpg"],
  [/vibe/i, "/cohort-images/vibe-coding.jpg"],
  [/video/i, "/cohort-images/ai-video-creation.jpg"],
  [/product manage/i, "/cohort-images/product-management.jpg"],
  [/project manage/i, "/cohort-images/project-management.jpg"],
  [/virtual assist/i, "/cohort-images/virtual-assistance.jpg"],
  [/content|seo/i, "/cohort-images/content-marketing.jpg"],
  [/social media/i, "/cohort-images/social-media.jpg"],
  [/canva/i, "/cohort-images/canva-training.jpg"],
  [/price|profit/i, "/cohort-images/price-for-profit.jpg"],
  [/lead/i, "/cohort-images/lead-with-confidence.jpg"],
  [/artificial|\bai\b/i, "/cohort-images/artificial-intelligence.jpg"],
];
const artFor = (programme: string) => PROGRAMME_ART.find(([re]) => re.test(programme))?.[1];

// How a place works, from application to certificate, as the portal runs it.
const STEPS = [
  { title: "Apply", text: "Choose a cohort and apply in a few minutes. No account is needed. Under 18? Name a parent or guardian." },
  { title: "Hear back", text: "The programme team reviews every application and tells you their decision through your private link." },
  { title: "Accept your place", text: "Accept the offer. Where there is an acceptance fee it is paid only now, and waivers are available." },
  { title: "Learn live", text: "Join live sessions with a facilitator, hand in weekly tasks and keep track of your attendance." },
  { title: "Build your project", text: "Make something real with support along the way. You choose whether to share it in the showcase." },
  { title: "Get your certificate", text: "Meet the requirements and your certificate is issued, with a code anyone can check." },
];

const BENEFITS = [
  { title: "Guided curriculum", text: "Move from beginner to confident, one week at a time.", image: "/cohort-images/guided-curriculum.png" },
  { title: "Hands-on projects", text: "Apply your skills to a real brief and build a portfolio that opens doors.", image: "/cohort-images/hands-on-projects.png" },
  { title: "Mentorship and support", text: "Guidance from facilitators and mentors at every stage.", image: "/cohort-images/mentorship-support.jpg" },
  { title: "Career readiness", text: "Workplace skills, a stronger CV and preparation for internships and freelancing.", image: "/cohort-images/career-readiness.jpg" },
  { title: "Community", text: "Learn alongside girls and young women across Africa who share your goals.", image: "/cohort-images/community-networking.jpg" },
  { title: "Certificate", text: "A ROTAGI certificate once you have met the programme requirements.", image: "/cohort-images/certificate-of-completion.jpg" },
];

export default function Home() {
  const { data, error } = useApi<{ cohorts: PublicCohort[] }>("/cohorts");
  const viewer = useViewer();
  const open = data?.cohorts.filter((c) => c.open) ?? [];
  return (
    <>
      {/* Same size and layout as the home page hero and the academy hero. */}
      <section className="relative mt-6 flex min-h-[800px] flex-col items-center justify-end overflow-hidden bg-pink-950 md:mt-0 lg:mx-4 lg:rounded-2xl">
        <Image src="/cohort-hero.png" alt="Young African women taking part in a ROTAGI digital skills session" fill priority sizes="100vw" className="object-cover" />
        <div aria-hidden="true" className="absolute inset-0 bg-[#41122B]/70" />
        <div className="relative z-10 w-full pb-16 md:pb-20">
          <div className="mx-auto flex w-full max-w-11/12 flex-col">
            <p className="w-fit rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-white backdrop-blur">ROTAGI SHE Tech Skills · Live cohorts</p>
            <h1 className="mt-5 max-w-4xl text-5xl uppercase leading-[1.05] tracking-[-0.02em] !text-white sm:text-7xl">Learn together.<br /><span className="text-[#ffb3da]">Build something real.</span></h1>
            <div className="mt-4 flex w-full flex-col gap-8 md:flex-row md:items-end">
              <p className="m-0 max-w-2xl text-base leading-[160%] text-white/80 md:text-lg">Live training in AI, digital and enterprise skills for African girls and young women. Join sessions with a facilitator and finish with a project of your own.</p>
              <div className="flex shrink-0 flex-wrap gap-3 md:ml-auto">
                <a href="#cohorts" className="inline-flex items-center rounded-full bg-brand px-8 py-3.5 text-sm font-semibold text-white hover:bg-brand-dark">See cohorts and apply →</a>
                {viewer
                  ? <Link href="/dashboard" className="inline-flex items-center rounded-full bg-white px-8 py-3.5 text-sm font-semibold text-black hover:bg-gray-100">My dashboard</Link>
                  : <Link href="/login" className="inline-flex items-center rounded-full border border-white/60 px-8 py-3.5 text-sm font-semibold text-white hover:bg-white/10">Sign in</Link>}
              </div>
            </div>
          </div>
        </div>
      </section>

      <Marquee />

      <section id="cohorts" className="wrap scroll-mt-28 pt-20" aria-labelledby="open">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="kicker">Cohorts</p><h2 id="open" className="mt-2 text-4xl leading-[1.05] sm:text-5xl">Find your cohort.</h2></div>
          <p className="text-sm">Already applied? Open the link in your confirmation email. <Link href="/application" className="link">Lost it?</Link></p>
        </div>
        {!data ? <div className="mt-6"><Loading error={error} /></div> : data.cohorts.length === 0 ? (
          <p className="panel mt-8">No cohorts are open right now. Please check back soon.</p>
        ) : (
          <ul className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {data.cohorts.map((c) => {
              const art = artFor(`${c.programme} ${c.name}`);
              return (
                <li key={c.slug} className="flex flex-col overflow-hidden rounded-xl border border-line bg-white">
                  {art ? (
                    <div className="relative h-48 bg-blush">
                      <Image src={art} alt="" fill sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw" className="object-cover" />
                      <span className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-semibold ${c.open ? "bg-brand text-white" : "bg-white text-plum"}`}>{c.open ? "Applications open" : "In progress"}</span>
                    </div>
                  ) : <div className="cover !h-48"><span>{c.open ? "Applications open" : "In progress"}</span></div>}
                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <p className="kicker">{c.programme}</p>
                    <h3 className="text-xl">{c.name}</h3>
                    <p className="line-clamp-3 text-sm">{c.summary}</p>
                    <div className="flex flex-wrap gap-2">
                      <span className="chip">{day(c.startsOn)} to {day(c.endsOn)}</span>
                      <span className="chip">Ages {c.minAge}{c.maxAge ? `–${c.maxAge}` : "+"}</span>
                    </div>
                    {c.fee && <p className="text-sm">Acceptance fee {money(c.fee.amount, c.fee.currency)}, paid only if you are offered a place{c.fee.waiversOffered && ". Waivers are available"}.</p>}
                    {c.open && c.applicationsCloseAt && <p className="text-sm">Applications close {day(c.applicationsCloseAt)}.</p>}
                    <div className="mt-auto pt-2">
                      {c.open ? <Link href={`/cohorts/${c.slug}`} className="btn">See details and apply →</Link> : <span className="text-sm text-ink/70">Not taking applications</span>}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {data && data.cohorts.length > 0 && open.length === 0 && <p className="mt-6 text-sm">No cohort is taking applications right now. Please check back soon.</p>}
      </section>

      {/* Every ROTAGI course, with which ones are taking applications and where to apply. Kept up to date by the
          content team in components/cohort/CourseGrid.tsx, alongside the cohorts the portal runs above. */}
      <div className="cohort-catalogue mt-10"><CourseGrid /></div>

      <section className="wrap py-20" aria-labelledby="how">
        <p className="kicker">How it works</p>
        <h2 id="how" className="mt-2 text-4xl leading-[1.05] sm:text-5xl">From application to certificate.</h2>
        <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-xl border border-line bg-white p-6">
              <span className="grid size-10 place-items-center rounded-full bg-pale font-display text-lg text-brand-dark">{i + 1}</span>
              <h3 className="mt-4 text-xl">{s.title}</h3>
              <p className="mt-1 text-sm">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-blush py-20" aria-labelledby="get">
        <div className="wrap">
          <p className="kicker">What you get</p>
          <h2 id="get" className="mt-2 text-4xl leading-[1.05] sm:text-5xl">More than a class.</h2>
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map((b) => (
              <li key={b.title} className="overflow-hidden rounded-xl border border-line bg-white">
                <div className="relative h-44"><Image src={b.image} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" /></div>
                <div className="p-5">
                  <h3 className="text-xl">{b.title}</h3>
                  <p className="mt-1 text-sm">{b.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wrap grid items-center gap-8 pt-20 md:grid-cols-[minmax(0,1fr)_auto]" aria-labelledby="show">
        <div>
          <p className="kicker">Showcase</p>
          <h2 id="show" className="mt-2 text-4xl leading-[1.05] sm:text-5xl">See what our learners built.</h2>
          <p className="mt-4 max-w-xl text-[0.95rem] leading-relaxed">Final projects from past cohorts, shared with each learner&apos;s permission, and a guardian&apos;s for anyone under 18.</p>
        </div>
        <Link href="/showcase" className="btn !min-h-11 !rounded-full !px-7">Visit the showcase →</Link>
      </section>
    </>
  );
}

// A big scrolling band under the hero. The words run twice so the loop has no gap; it stands still for anyone who prefers less motion.
const BAND = ["Learn live", "Build a real project", "Reaching out to African girls", "AI and digital skills", "Proud participant"];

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
