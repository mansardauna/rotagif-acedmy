"use client";
import Image from "next/image";
import Link from "@/components/cohort/Link";
import { useApi } from "@/lib/cohort/api";
import { day, money } from "@/lib/cohort/format";
import { Loading } from "@/components/cohort/ui";
import CourseGrid from "@/components/cohort/CourseGrid";
import Slider from "@/components/cohort/Slider";
import { Award, BriefcaseBusiness, CalendarDays, Compass, HandHeart, Users, UserRound, Wallet, Wrench, type LucideIcon } from "lucide-react";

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

const BENEFITS: { title: string; icon: LucideIcon; text: string; image: string }[] = [
  { title: "Guided learning", icon: Compass, text: "Learn with facilitators through structured sessions.", image: "/cohort-images/guided-curriculum.png" },
  { title: "Practical experience", icon: Wrench, text: "Apply your skills to tasks and a capstone project.", image: "/cohort-images/hands-on-projects.png" },
  { title: "Learning community", icon: Users, text: "Collaborate with peers and receive support.", image: "/cohort-images/community-networking.jpg" },
  { title: "Career confidence", icon: BriefcaseBusiness, text: "Develop skills and evidence of your learning.", image: "/cohort-images/career-readiness.jpg" },
  { title: "Mentorship", icon: HandHeart, text: "Receive guidance as provided by your programme.", image: "/cohort-images/mentorship-support.jpg" },
  { title: "Recognition", icon: Award, text: "Earn a certificate when completion requirements are met.", image: "/cohort-images/certificate-of-completion.jpg" },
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
                <Link href="/apply" className="inline-flex items-center rounded-full bg-brand px-8 py-3.5 text-sm font-semibold text-white hover:bg-brand-dark">Apply Now</Link>
                <a href="#tracks" className="inline-flex items-center rounded-full bg-white px-8 py-3.5 text-sm font-semibold text-black hover:bg-gray-100">Explore learning tracks</a>
                <a href="#how" className="inline-flex items-center rounded-full border border-white/60 px-8 py-3.5 text-sm font-semibold text-white hover:bg-white/10">How it works</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap grid gap-10 pt-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center" aria-labelledby="about">
        <div>
          <p className="kicker">SHE Tech Skills</p>
          <h2 id="about" className="mt-2 text-4xl leading-[1.05] sm:text-5xl">About SHE Tech Skills</h2>
          <p className="mt-4 text-[0.95rem] leading-relaxed sm:text-lg">Our cohort-based training programmes empower African girls and young women to develop practical AI, technology and digital skills through instructor-led learning, mentorship, hands-on projects and collaboration.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/apply" className="btn">Apply Now</Link>
            <a href="#eligibility" className="btn-quiet">Check eligibility</a>
          </div>
        </div>
        <ul className="grid grid-cols-2 gap-4">
          {BENEFITS.slice(0, 4).map((b, i) => (
            <li key={b.title} className={`relative overflow-hidden rounded-xl ${i % 2 ? "mt-8" : ""}`}>
              <div className="relative aspect-[4/5]"><Image src={b.image} alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" /></div>
              <span className="absolute inset-x-3 bottom-3 flex items-center gap-2 rounded-lg bg-white/90 px-3 py-2 text-sm font-semibold text-plum backdrop-blur"><b.icon aria-hidden="true" size={14} strokeWidth={1.75} className="shrink-0 text-brand" />{b.title}</span>
            </li>
          ))}
        </ul>
      </section>

      {!data ? (
        <section id="cohorts" className="wrap scroll-mt-28 py-20"><h2 className="text-4xl sm:text-5xl">Upcoming cohorts</h2><div className="mt-6"><Loading error={error} /></div></section>
      ) : data.cohorts.length === 0 ? (
        <section id="cohorts" className="wrap scroll-mt-28 py-20"><h2 className="text-4xl sm:text-5xl">Upcoming cohorts</h2><p className="panel mt-8">No cohorts are open right now. Please check back soon.</p></section>
      ) : (
        <Slider
          id="cohorts"
          kicker={open.length ? `${open.length} taking applications` : "Cohorts"}
          title="Upcoming cohorts"
          intro={<>Discover upcoming training opportunities. Application dates, duration and availability will be announced once confirmed. <span className="whitespace-nowrap">Already applied? <Link href="/application" className="link">Track your application</Link></span></>}
          items={[...data.cohorts].sort((a, b) => Number(b.open) - Number(a.open))}
          keyOf={(c) => c.slug}
          render={(c) => {
            const art = artFor(`${c.programme} ${c.name}`);
            return (
              <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition-shadow hover:shadow-[0_18px_40px_-20px_rgb(65_18_43/0.35)]">
                <div className="relative h-44 overflow-hidden bg-blush">
                  {art ? <Image src={art} alt="" fill sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 90vw" className="object-cover transition-transform duration-500 group-hover:scale-105" /> : <div className="cover !h-44" />}
                  <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#41122B]/80 via-[#41122B]/10 to-transparent" />
                  <span className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[0.7rem] font-semibold ${c.open ? "bg-brand text-white" : "bg-white/90 text-plum"}`}>{c.open ? "Applications open" : "In progress"}</span>
                  <p className="absolute inset-x-4 bottom-3 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-white/90">SHE Tech Skills · {c.programme}</p>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-xl leading-snug">{c.name}</h3>
                  <p className="mt-1.5 line-clamp-3 text-sm text-ink/80">{c.summary}</p>
                  <ul className="mt-4 grid gap-2 border-t border-line pt-4 text-[0.82rem]">
                    <li className="flex items-center gap-2"><CalendarDays aria-hidden="true" size={14} strokeWidth={1.75} className="shrink-0 text-brand" />{day(c.startsOn)} to {day(c.endsOn)}</li>
                    <li className="flex items-center gap-2"><UserRound aria-hidden="true" size={14} strokeWidth={1.75} className="shrink-0 text-brand" />Ages {c.minAge}{c.maxAge ? `–${c.maxAge}` : "+"}{c.open && c.applicationsCloseAt ? ` · Applications close ${day(c.applicationsCloseAt)}` : ""}</li>
                    {c.fee && <li className="flex items-center gap-2"><Wallet aria-hidden="true" size={14} strokeWidth={1.75} className="shrink-0 text-brand" />Fee {money(c.fee.amount, c.fee.currency)}, only if offered a place{c.fee.waiversOffered && " · waivers available"}</li>}
                  </ul>
                  <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
                    {c.open ? <Link href={`/cohorts/${c.slug}`} className="btn">Apply Now</Link> : <span className="text-sm text-ink/70">Not taking applications</span>}
                    <a href="#eligibility" className="text-sm font-semibold text-brand-dark hover:underline">Check eligibility</a>
                  </div>
                </div>
              </article>
            );
          }}
        />
      )}

      <CourseGrid />

      <Slider
        id="how"
        tone="blush"
        kicker="From application to certificate"
        title="How it works"
        items={STEPS}
        perView={4}
        keyOf={(s) => s.title}
        render={(s, i) => (
          <div className="flex h-full flex-col rounded-xl border border-line bg-white p-6">
            <span className="font-display text-5xl leading-none text-brand/25">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="mt-6 text-xl">{s.title}</h3>
            <p className="mt-1 text-sm">{s.text}</p>
          </div>
        )}
      />

      <section id="eligibility" className="wrap scroll-mt-28 py-16 sm:py-20" aria-labelledby="eligibility-title">
        <p className="kicker">Eligibility</p>
        <h2 id="eligibility-title" className="mt-2 text-4xl leading-[1.05] sm:text-5xl">Who can apply</h2>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ELIGIBILITY.map((e, i) => (
            <li key={e.title} className="rounded-xl border border-line bg-white p-6">
              <span className="grid size-9 place-items-center rounded-full bg-pale text-sm font-semibold text-brand-dark">{i + 1}</span>
              <h3 className="mt-4 text-lg">{e.title}</h3>
              <p className="mt-1 text-sm">{e.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-blush py-16 sm:py-20" aria-labelledby="benefits">
        <div className="wrap">
          <p className="kicker">What you get</p>
          <h2 id="benefits" className="mt-2 text-4xl leading-[1.05] sm:text-5xl">More than training</h2>
          <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map((b) => (
              <li key={b.title} className="flex items-start gap-3.5 rounded-xl border border-line bg-white p-5">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-pale text-brand-dark"><b.icon aria-hidden="true" size={15} strokeWidth={1.75} /></span>
                <span>
                  <h3 className="text-base font-semibold">{b.title}</h3>
                  <p className="mt-0.5 text-sm">{b.text}</p>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wrap grid gap-5 py-16 sm:py-20 md:grid-cols-2" aria-label="Showcase and learner stories">
        <div className="banner relative overflow-hidden rounded-2xl p-8 text-white sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/80">Project showcase</p>
          <h2 id="show" className="mt-2 text-3xl leading-[1.05] !text-white sm:text-4xl">See what our learners create</h2>
          <p className="mt-4 max-w-md text-white/85">Explore approved projects and discover how learners apply their skills to real challenges.</p>
          <Link href="/showcase" className="mt-6 inline-flex items-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-plum hover:bg-pale">Explore project showcase →</Link>
        </div>
        <div className="flex flex-col justify-between rounded-2xl border border-line bg-white p-8 sm:p-10">
          <div>
            <p className="kicker">Learner stories</p>
            <h2 id="stories" className="mt-2 text-3xl leading-[1.05] sm:text-4xl">In their own words</h2>
            <p className="mt-4">Stories from ROTAGI alumni will appear here once they have been approved for sharing.</p>
          </div>
          <p className="mt-6 text-sm">Are you a ROTAGI alumna? <a href="/contact" className="link">Get in touch</a> to share your story.</p>
        </div>
      </section>

      <section id="faq" className="wrap grid scroll-mt-28 gap-10 pb-20 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" aria-labelledby="faq-title">
        <div>
          <p className="kicker">FAQs</p>
          <h2 id="faq-title" className="mt-2 text-4xl leading-[1.05] sm:text-5xl">Frequently asked questions</h2>
          <p className="mt-4 text-sm">Something else on your mind? <Link href="/login" className="link">Sign in</Link> and ask through Support, or <Link href="/concern" className="link">report a concern</Link>.</p>
        </div>
        <div className="grid gap-3 self-start">
          {FAQ.map((f) => (
            <details key={f.q} className="group rounded-xl border border-line bg-white p-5 open:border-brand/40">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold text-plum">{f.q}<span className="text-brand transition-transform group-open:rotate-45" aria-hidden="true">+</span></summary>
              <p className="mt-2 text-sm">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
