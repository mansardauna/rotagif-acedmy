import Image from "next/image";
import Link from "next/link";
import Header from "@/components/globalComp/Header";
import Footer from "@/components/globalComp/Footer";
import ResetDemo from "@/components/ui/ResetDemo";

// The entry page: ROTAGI Academy and its two programmes, Pathways and SHE Tech Skills, running on demo data.
const PARTS = [
  {
    href: "/academy", kicker: "Self-paced", title: "Pathways", image: "/home-hero.jpg",
    text: "Free online courses with video lessons, quizzes, badges and certificates, with dashboards for learners, instructors, approvers and administrators.",
    signIn: "/login", cta: "Open Pathways",
  },
  {
    href: "/cohort", kicker: "Cohorts", title: "SHE Tech Skills", image: "/cohort-hero.png",
    text: "Instructor-led cohorts: applications, sessions and attendance, tasks, projects, community, payments, reports and safeguarding.",
    signIn: "/cohort/login", cta: "Open SHE Tech Skills",
  },
];

export default function Home() {
  return (
    <>
      <Header />
      <main className="min-h-screen bg-primary pt-24">
        <section className="mx-auto max-w-11/12 px-4 py-14 md:px-10 md:py-20">
          <p className="w-fit rounded-full bg-pink-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-pink-800">Demo · sample data</p>
          <h1 className="mt-5 max-w-4xl font-cal-sans text-5xl uppercase leading-[1.05] text-gray-900 sm:text-7xl">Learn. Build.<br /><span className="text-secondary">Get certified.</span></h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-gray-600">
            ROTAGI Academy, for African girls and young women: Pathways (self-paced) and SHE Tech Skills (cohorts). Everything here runs on sample
            data in your own browser, so you can sign in as any role and try every feature.
          </p>
        </section>

        <section className="mx-auto grid max-w-11/12 gap-6 px-4 md:grid-cols-2 md:px-10" aria-label="Choose where to go">
          {PARTS.map((p) => (
            <article key={p.href} className="flex flex-col overflow-hidden rounded-3xl border border-black/5 bg-white shadow-sm">
              <div className="relative h-56 md:h-72">
                <Image src={p.image} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
                <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-pink-800">{p.kicker}</span>
              </div>
              <div className="flex flex-1 flex-col gap-4 p-7">
                <h2 className="font-cal-sans text-3xl text-gray-900">{p.title}</h2>
                <p className="text-gray-600">{p.text}</p>
                <div className="mt-auto flex flex-wrap gap-3 pt-2">
                  <Link href={p.href} className="rounded-full bg-secondary px-6 py-3 text-sm font-semibold text-white hover:bg-secondary/90">{p.cta} →</Link>
                  <Link href={p.signIn} className="rounded-full border border-gray-300 px-6 py-3 text-sm font-semibold text-gray-900 hover:bg-gray-50">Sign in with a demo account</Link>
                </div>
              </div>
            </article>
          ))}
        </section>

        <section className="mx-auto max-w-11/12 px-4 py-14 md:px-10" aria-labelledby="testers">
          <div className="grid gap-4 rounded-3xl border border-dashed border-pink-300 bg-pink-50/60 p-7 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <h2 id="testers" className="font-cal-sans text-2xl text-gray-900">For testers</h2>
              <p className="mt-2 max-w-3xl text-gray-700">
                Each sign-in page lists demo accounts for every role, with one-click sign-in. Anything you change (enrolling,
                handing in work, reviewing, applying) is saved only in this browser. Start again whenever you like.
              </p>
            </div>
            <ResetDemo className="justify-self-start rounded-full border border-pink-300 bg-white px-6 py-3 text-sm font-semibold text-pink-800 hover:bg-pink-50" />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
