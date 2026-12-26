"use client";
import { to } from "@/lib/lms/nav";
import Link from "@/components/lms/Link";
import { useEffect, useState } from "react";
import { api, useApi } from "@/lib/lms/api";
import { flushProgress } from "@/lib/lms/progress";
import { Loading } from "@/components/lms/ui";
import Progress, { ProgressRing } from "@/components/lms/Progress";
import Icon from "@/components/lms/Icon";
import CourseCard from "@/components/lms/CourseCard";
import { BarChart, Donut } from "@/components/lms/Charts";
import Achievements from "@/components/lms/Achievements";
import RoleHome, { type Overview } from "@/components/lms/RoleHome";
import { ROLE_NAMES, TOUR_EVENT, useViewer } from "@/components/lms/Shell";
import { PATHWAYS } from "@/lib/lms/age";

type Data = {
  courses: { id: string; slug: string; title: string; total: number; completed: number; nextLesson: { id: string; title: string } | null }[];
  certificates: { code: string; courseTitle: string }[];
};
type Me = { id: string; firstName: string; lastName: string; pathway?: string | null };

// Finished only when there are lessons and every one is done: a course with nothing released yet is not finished.
const courseState = (c: Data["courses"][number]) =>
  !c.total ? "No lessons yet" : c.completed >= c.total ? "Finished" : c.completed ? "In progress" : "Not started";

// Staff land on the work their role has waiting; learners land on their learning.
// Staff can switch to their own learning, since a member of staff may also be taking a course.
export default function Dashboard() {
  const viewer = useViewer();
  const staff = viewer?.roles.find((r) => r !== "learner");
  const [learning, setLearning] = useState(false);
  const locked = Boolean(viewer?.mfaRequired);
  // A locked staff member has nothing to see here yet: take them to the one thing that unlocks it.
  useEffect(() => { if (locked) location.replace(to("/security")); }, [locked]);
  if (locked) return <p role="status" className="kicker p-8">Taking you to two-step sign-in setup…</p>;
  if (!staff) return <LearnerDashboard />;
  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="page flex flex-wrap gap-1 !py-3" role="group" aria-label="Dashboard">
          {([[false, "My work"], [true, "My learning"]] as const).map(([value, label]) => (
            <button key={label} type="button" aria-pressed={learning === value} onClick={() => setLearning(value)} className="min-h-8 rounded-lg px-3 text-[0.85rem] font-medium text-ink hover:bg-mist aria-pressed:bg-pale aria-pressed:font-semibold aria-pressed:text-brand-dark">{label}</button>
          ))}
        </div>
      </div>
      {learning ? <LearnerDashboard /> : <StaffDashboard name={viewer!.firstName} role={ROLE_NAMES[staff]} />}
    </>
  );
}

function StaffDashboard({ name, role }: { name: string; role: string }) {
  const { data, error } = useApi<Overview>("/overview");
  return data ? <RoleHome overview={data} name={name} role={role} /> : <Loading error={error} />;
}

type Catalogue = { courses: { id: string; slug: string; title: string; summary: string; minAge: number; maxAge: number | null }[] };

function LearnerDashboard() {
  const { data, error, reload } = useApi<Data>("/learn/dashboard");
  const { data: catalogue } = useApi<Catalogue>("/courses");
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    api<{ user: Me }>("/auth/me").then(async (r) => { setMe(r.user); await flushProgress(r.user.id); reload(); }).catch(() => {});
  }, [reload]);
  if (!data) return <Loading error={error} />;
  const done = data.courses.reduce((n, c) => n + c.completed, 0);
  const current = data.courses.find((c) => c.nextLesson);
  const joined = new Set(data.courses.map((c) => c.slug));
  const more = catalogue?.courses.filter((c) => !joined.has(c.slug)).slice(0, 3) ?? [];
  const stats = [
    ["list", "Courses joined", data.courses.length],
    ["check", "Lessons completed", done],
    ["award", "Certificates", data.certificates.length],
  ] as const;

  return (
    <div className="page grid gap-14 !pt-10">
      <div className="grid gap-6">
        <header>
          <p className="kicker">Learner dashboard</p>
          <h1 className="mt-2 text-[1.7rem] leading-tight sm:text-[2rem]">{me ? `Welcome, ${me.firstName}!` : "Welcome!"}</h1>
          <p className="mt-2 max-w-3xl text-[0.9rem] leading-relaxed">Learn about technology and AI one lesson at a time, whenever it suits you. Finish a course and you get a certificate in your name that anyone can verify with its code.</p>
          <dl className="mt-4 flex flex-wrap gap-2">
            {stats.map(([icon, label, value]) => (
              <div key={label} className="inline-flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-3.5 text-[0.82rem]">
                <span className="grid size-7 place-items-center rounded-full bg-pale text-brand-dark"><Icon name={icon} size={14} /></span>
                <dt className="sr-only">{label}</dt><dd><b className="font-semibold text-plum">{value}</b> {(value === 1 ? label.replace(/s\b/, "") : label).toLowerCase()}</dd>
              </div>
            ))}
          </dl>
        </header>

        <div className="relative flex flex-wrap items-center gap-4 overflow-hidden rounded-xl border border-brand/15 bg-blush py-4 pl-9 pr-4">
          <span aria-hidden="true" className="ribbon absolute inset-y-0 left-0 w-4" />
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-brand shadow-sm"><Icon name="award" /></span>
          <p className="min-w-[14rem] flex-1 text-[0.9rem] text-plum"><b className="block font-semibold">Your learner pass</b>{[PATHWAYS.find((p) => p.id === me?.pathway)?.name, "Learner"].filter(Boolean).join(" · ")}</p>
          <Link href="/pass" className="btn-quiet !min-h-8 !px-3.5 !text-[0.8rem]">View learner pass</Link>
          <button type="button" className="btn-quiet !min-h-8 !px-3.5 !text-[0.8rem]" onClick={() => window.dispatchEvent(new Event(TOUR_EVENT))}>Take the guided tour</button>
        </div>
      </div>

      {data.courses.length > 0 && (
        <section aria-labelledby="glance" data-tour="progress">
          <h2 id="glance" className="mb-4 font-sans text-[0.95rem] !font-semibold">Your progress at a glance</h2>
          <div className="grid gap-4 md:grid-cols-[16rem_minmax(0,1fr)]">
            <Donut title="All your lessons" done={done} total={data.courses.reduce((n, c) => n + c.total, 0)} label="lessons completed" />
            <BarChart title="Lessons completed in each course" bars={data.courses.map((c) => ({ label: c.title, value: c.completed, of: c.total, note: courseState(c) }))} />
          </div>
        </section>
      )}

      <Achievements />

      {current && (
        <section aria-labelledby="resume">
          <h2 id="resume" className="mb-4 font-sans text-[0.95rem] !font-semibold">Continue learning</h2>
          <div className="grid overflow-hidden rounded-xl border border-line sm:grid-cols-[12rem_minmax(0,1fr)]">
            <div className="grid place-items-center gap-2 bg-gradient-to-b from-pale to-blush p-6 max-sm:border-b sm:border-r border-line">
              <ProgressRing done={current.completed} total={current.total} size={128} />
              <p className="text-[0.8rem] font-medium text-brand-dark">{current.total ? Math.round((current.completed / current.total) * 100) : 0}% complete · {current.completed} / {current.total} lessons</p>
            </div>
            <div className="grid content-start gap-4 p-6">
              <div>
                <h3 className="text-xl">{current.title}</h3>
                <p className="mt-2 text-[0.82rem] text-ink/80">{current.completed ? "You are making progress. Keep it up." : "You have joined this course. Take your first lesson."}</p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-brand/30 px-3.5 py-2.5">
                <p className="flex min-w-0 items-center gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand text-white"><Icon name="play" size={14} /></span><span className="min-w-0 leading-tight"><span className="block text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-ink/60">Up next</span><b className="block truncate text-[0.88rem] font-semibold text-plum">{current.nextLesson!.title}</b></span></p>
                <Link href={`/lessons/${current.nextLesson!.id}`} className="btn !min-h-8 !px-3.5 !text-[0.8rem]">Continue course <Icon name="arrow" size={15} /></Link>
              </div>
              <Link href={`/courses/${current.slug}`} className="justify-self-start text-[0.82rem] font-medium text-brand-dark hover:underline">See all lessons in this course</Link>
            </div>
          </div>
        </section>
      )}

      <section aria-labelledby="mine">
        <h2 id="mine" className="mb-4 font-sans text-[0.95rem] !font-semibold">My courses</h2>
        {!data.courses.length && <p className="panel">You have not joined a course yet. <Link href="/" className="link">Browse the catalogue</Link></p>}
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.courses.map((c) => (
            <li key={c.id}>
              <CourseCard seed={c.slug} chip={courseState(c)} title={c.title} href={`/courses/${c.slug}`} action={c.completed ? "Continue" : "Open"} meta={[["list", `${c.total} lessons`]]}>
                <Progress done={c.completed} total={c.total} />
              </CourseCard>
            </li>
          ))}
        </ul>
      </section>

      {more.length > 0 && (
        <section aria-labelledby="more">
          <div className="mb-4 flex items-end justify-between gap-4">
            <h2 id="more" className="font-sans text-[0.95rem] !font-semibold">More courses for you</h2>
            <Link href="/" className="inline-flex items-center gap-1 text-[0.82rem] font-medium text-brand-dark hover:underline">See all <Icon name="arrow" size={14} /></Link>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {more.map((c) => (
              <li key={c.id}>
                <CourseCard seed={c.slug} chip={c.maxAge ? `Ages ${c.minAge}–${c.maxAge}` : `Ages ${c.minAge}+`} title={c.title} text={c.summary} href={`/courses/${c.slug}`} action="Join" meta={[["clock", "Self-paced"]]} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.certificates.length > 0 && (
        <section aria-labelledby="certs">
          <div className="mb-4 flex items-end justify-between gap-4">
            <h2 id="certs" className="font-sans text-[0.95rem] !font-semibold">Your certificates</h2>
            <Link href="/certificates" className="inline-flex items-center gap-1 text-[0.82rem] font-medium text-brand-dark hover:underline">See all <Icon name="arrow" size={14} /></Link>
          </div>
          <ul className="divide-y divide-line rounded-xl border border-line">
            {data.certificates.slice(-3).map((c) => (
              <li key={c.code} className="flex items-center gap-3 px-4 py-3">
                <span className="grid size-8 place-items-center rounded-md bg-pale text-brand-dark"><Icon name="award" size={16} /></span>
                <span className="min-w-0 flex-1 text-[0.88rem] font-medium text-plum">{c.courseTitle}</span>
                <Link href={`/certificates/${c.code}`} className="btn-quiet !min-h-8 !px-3 !text-[0.8rem]">View</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
