"use client";
import Image from "next/image";
import Link from "@/components/cohort/Link";
import { useApi } from "@/lib/cohort/api";
import { day, money } from "@/lib/cohort/format";
import { Loading } from "@/components/cohort/ui";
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

// How a place works, from application to certificate, in the approved programme wording.
const STEPS = [
  { title: "Apply", text: "Choose your learning track and share your goals." },
  { title: "Receive your outcome", text: "Our team reviews your application against programme criteria." },
  { title: "Accept your place", text: "Successful applicants complete the enrolment steps in their offer." },
  { title: "Learn live", text: "Join instructor-led sessions and collaborate with others." },
  { title: "Build your project", text: "Put your skills into practice through project work." },
  { title: "Earn your certificate", text: "Meet the programme completion requirements." },
];

const ELIGIBILITY = [
  { title: "Who can apply", text: "African girls and young women. Specific age requirements depend on the cohort." },
  { title: "Learning readiness", text: "Check the track’s experience and device requirements." },
  { title: "Time commitment", text: "Be available for scheduled sessions and project work." },
  { title: "Safeguarding", text: "Parent or guardian consent is required for participants under 18." },
];

const BENEFITS = [
  { title: "Guided learning", text: "Learn with facilitators through structured sessions.", image: "/cohort-images/guided-curriculum.png" },
  { title: "Practical experience", text: "Apply your skills to tasks and a capstone project.", image: "/cohort-images/hands-on-projects.png" },
  { title: "Learning community", text: "Collaborate with peers and receive support.", image: "/cohort-images/community-networking.jpg" },
  { title: "Career confidence", text: "Develop skills and evidence of your learning.", image: "/cohort-images/career-readiness.jpg" },
  { title: "Mentorship", text: "Receive guidance as provided by your programme.", image: "/cohort-images/mentorship-support.jpg" },
  { title: "Recognition", text: "Earn a certificate when completion requirements are met.", image: "/cohort-images/certificate-of-completion.jpg" },
];

const FAQ = [
  { q: "How do I apply?", a: "Choose a track and submit the application when applications open." },
  { q: "Do I need previous experience?", a: "Requirements are published for each cohort." },
  { q: "Is there a programme fee?", a: "Any approved fees, waivers or sponsorship arrangements will be stated in the cohort offer." },
  { q: "Will I receive a certificate?", a: "Certificates are awarded when the published completion requirements are met." },
];

export default function Home() {
  const { data, error } = useApi<{ cohorts: PublicCohort[] }>("/cohorts");
  const open = data?.cohorts.filter((c) => c.open) ?? [];
  return (
    <>
      {/* Same size and layout as the home page hero and the academy hero. */}
      <section className="relative mt-6 flex min-h-[800px] flex-col items-center justify-end overflow-hidden bg-pink-950 md:mt-0 lg:mx-4 lg:rounded-2xl">
        <Image src="/cohort-hero.png" alt="Young African women taking part in a ROTAGI digital skills session" fill priority sizes="100vw" className="object-cover" />
        <div aria-hidden="true" className="absolute inset-0 bg-[#41122B]/70" />
        <div className="relative z-10 w-full pb-16 md:pb-20">
          <div className="mx-auto flex w-full max-w-11/12 flex-col">
            <p className="w-fit rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-white backdrop-blur">ROTAGI Academy · Instructor-led learning</p>
            <h1 className="mt-5 max-w-4xl text-5xl uppercase leading-[1.05] tracking-[-0.02em] !text-white sm:text-7xl">Learn together.<br /><span className="text-[#ffb3da]">Build something real.</span></h1>
            <div className="mt-4 flex w-full flex-col gap-8 md:flex-row md:items-end">
              <p className="m-0 max-w-2xl text-base leading-[160%] text-white/80 md:text-lg">Instructor-led AI and technology training for African girls and young women. Develop practical skills, collaborate with others and prepare for opportunities in the digital economy.</p>
              <div className="flex shrink-0 flex-wrap gap-3 md:ml-auto">
                <a href="#cohorts" className="inline-flex items-center rounded-full bg-brand px-8 py-3.5 text-sm font-semibold text-white hover:bg-brand-dark">Apply Now</a>
                <a href="#tracks" className="inline-flex items-center rounded-full bg-white px-8 py-3.5 text-sm font-semibold text-black hover:bg-gray-100">Explore learning tracks</a>
                <a href="#how" className="inline-flex items-center rounded-full border border-white/60 px-8 py-3.5 text-sm font-semibold text-white hover:bg-white/10">How it works</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Marquee />

      <section className="wrap pt-20" aria-labelledby="about">
        <h2 id="about" className="text-4xl leading-[1.05] sm:text-5xl">About SHE Tech Skills</h2>
        <p className="mt-4 max-w-3xl text-[0.95rem] leading-relaxed sm:text-lg">Our cohort-based training programmes empower African girls and young women to develop practical AI, technology and digital skills through instructor-led learning, mentorship, hands-on projects and collaboration.</p>
      </section>

      <section id="cohorts" className="wrap scroll-mt-28 pt-20" aria-labelledby="open">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="open" className="text-4xl leading-[1.05] sm:text-5xl">Upcoming cohorts</h2>
            <p className="mt-4 max-w-2xl text-[0.95rem] leading-relaxed">Discover upcoming training opportunities. Application dates, duration and availability will be announced once confirmed.</p>
          </div>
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
                    <div className="mt-auto flex flex-wrap items-center gap-3 pt-2">
                      {c.open ? <Link href={`/cohorts/${c.slug}`} className="btn">Apply Now</Link> : <span className="text-sm text-ink/70">Not taking applications</span>}
                      <a href="#eligibility" className="btn-quiet">Check eligibility</a>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {data && data.cohorts.length > 0 && open.length === 0 && <p className="mt-6 text-sm">No cohort is taking applications right now. Please check back soon.</p>}
      </section>

      {/* Every ROTAGI learning track, with which ones are taking applications. Kept up to date by the
          content team in components/cohort/CourseGrid.tsx, alongside the cohorts the portal runs above. */}
      <div className="cohort-catalogue mt-10"><CourseGrid /></div>

      <section id="how" className="wrap scroll-mt-28 py-20" aria-labelledby="how-title">
        <h2 id="how-title" className="text-4xl leading-[1.05] sm:text-5xl">How it works</h2>
        <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-xl border border-line bg-white p-6">
              <span className="grid size-10 place-items-center rounded-full bg-pale font-display text-lg text-brand-dark">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-4 text-xl">{s.title}</h3>
              <p className="mt-1 text-sm">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="eligibility" className="wrap scroll-mt-28 pb-20" aria-labelledby="eligibility-title">
        <h2 id="eligibility-title" className="text-4xl leading-[1.05] sm:text-5xl">Who can apply</h2>
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {ELIGIBILITY.map((e) => (
            <li key={e.title} className="rounded-xl border border-line bg-white p-6">
              <h3 className="text-xl">{e.title}</h3>
              <p className="mt-1 text-sm">{e.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-blush py-20" aria-labelledby="get">
        <div className="wrap">
          <h2 id="get" className="text-4xl leading-[1.05] sm:text-5xl">More than training</h2>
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
          <h2 id="show" className="text-4xl leading-[1.05] sm:text-5xl">See what our learners create</h2>
          <p className="mt-4 max-w-xl text-[0.95rem] leading-relaxed">Explore approved projects and discover how learners apply their skills to real challenges.</p>
        </div>
        <Link href="/showcase" className="btn !min-h-11 !rounded-full !px-7">Explore project showcase</Link>
      </section>

      <section className="wrap pt-20" aria-labelledby="stories">
        <h2 id="stories" className="text-4xl leading-[1.05] sm:text-5xl">Learner stories</h2>
        <p className="panel mt-8">Stories from ROTAGI alumni will appear here once they have been approved for sharing.</p>
      </section>

      <section id="faq" className="wrap scroll-mt-28 py-20" aria-labelledby="faq-title">
        <h2 id="faq-title" className="text-4xl leading-[1.05] sm:text-5xl">Frequently asked questions</h2>
        <div className="mt-10 grid gap-3">
          {FAQ.map((f) => (
            <details key={f.q} className="rounded-xl border border-line bg-white p-5">
              <summary className="cursor-pointer text-lg font-semibold text-plum">{f.q}</summary>
              <p className="mt-2 text-sm">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}

// A big scrolling band under the hero. The words run twice so the loop has no gap; it stands still for anyone who prefers less motion.
const BAND = ["Live learning", "Practical projects", "Career development"];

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
