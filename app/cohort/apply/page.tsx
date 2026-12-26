"use client";
import Link from "@/components/cohort/Link";
import { useApi } from "@/lib/cohort/api";
import { day, money } from "@/lib/cohort/format";
import { Loading } from "@/components/cohort/ui";
import type { PublicCohort } from "../page";

// One place to start an application, and to see every step from applying to enrolment.
const JOURNEY = [
  { n: "01", title: "Apply", text: "Choose an open learning track and complete the application form." },
  { n: "02", title: "Review and selection", text: "Our team reviews your application. Track its status at any time with your reference." },
  { n: "03", title: "Your cohort offer", text: "If you are selected, review the schedule and conditions, then accept your place." },
  { n: "04", title: "Complete enrolment", text: "Guardian consent where needed, any fee or waiver, then activate your account." },
];

export default function Apply() {
  const { data, error } = useApi<{ cohorts: PublicCohort[] }>("/cohorts");
  const open = data?.cohorts.filter((c) => c.open) ?? [];
  return (
    <div className="wrap grid gap-12 py-12 lg:py-16">
      <header className="max-w-3xl">
        <p className="kicker">SHE Tech Skills</p>
        <h1 className="title">Apply for SHE Tech Skills</h1>
        <p className="mt-3 text-lg">Take the next step towards building your technology skills. Choose a learning track below, tell us about yourself and what you hope to achieve.</p>
      </header>

      <section aria-labelledby="journey">
        <h2 id="journey" className="text-2xl">From application to enrolment</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {JOURNEY.map((s) => (
            <li key={s.n} className="panel !p-5">
              <span className="font-display text-3xl text-brand">{s.n}</span>
              <h3 className="mt-2 text-lg">{s.title}</h3>
              <p className="mt-1 text-sm">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="open">
        <h2 id="open" className="text-2xl">Choose your learning track</h2>
        {!data ? <div className="mt-6"><Loading error={error} /></div> : open.length === 0 ? (
          <p className="panel mt-6">No cohorts are taking applications right now. Please check back soon, or <Link href="/#tracks" className="link">explore our learning tracks</Link>.</p>
        ) : (
          <ul className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {open.map((c) => (
              <li key={c.slug} className="flex flex-col gap-3 rounded-xl border border-line bg-white p-5">
                <p className="kicker">{c.programme}</p>
                <h3 className="text-xl">{c.name}</h3>
                <p className="line-clamp-3 text-sm">{c.summary}</p>
                <div className="flex flex-wrap gap-2">
                  <span className="chip">{day(c.startsOn)} to {day(c.endsOn)}</span>
                  <span className="chip">Ages {c.minAge}{c.maxAge ? `–${c.maxAge}` : "+"}</span>
                </div>
                {c.fee && <p className="text-sm">Acceptance fee {money(c.fee.amount, c.fee.currency)}, paid only if you are offered a place{c.fee.waiversOffered && ". Waivers are available"}.</p>}
                {c.applicationsCloseAt && <p className="text-sm">Applications close {day(c.applicationsCloseAt)}.</p>}
                <Link href={`/cohorts/${c.slug}#apply`} className="btn mt-auto self-start">Apply for this track</Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="already" className="grid gap-5 md:grid-cols-2">
        <div className="panel">
          <h2 id="already" className="text-xl">Already applied?</h2>
          <p className="mt-2 text-sm">Check your application status, from review to selection, with your reference (it starts RTG-) and the email you applied with.</p>
          <Link href="/application" className="btn-quiet mt-4 inline-flex">Track your application</Link>
        </div>
        <div className="panel">
          <h2 className="text-xl">Received an offer?</h2>
          <p className="mt-2 text-sm">Open the link in your offer email to accept your place and complete enrolment. Lost it? Track your application and we will email it again.</p>
          <Link href="/#eligibility" className="btn-quiet mt-4 inline-flex">Check eligibility</Link>
        </div>
      </section>
    </div>
  );
}
