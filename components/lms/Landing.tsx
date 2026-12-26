"use client";
import Preloader from "@/components/ui/Preloader";
import Link from "@/components/lms/Link";
import { useApi } from "@/lib/lms/api";
import { Notice } from "@/components/lms/ui";
import { PATHWAYS } from "@/lib/lms/age";

type Course = { id: string; slug: string; title: string; summary: string; minAge: number; maxAge: number | null };

// The pathway a course belongs to, from its ages; courses that span several show the first.
const pathwayOf = (c: Course) => PATHWAYS.find((p) => c.minAge <= p.max && (c.maxAge ?? 200) >= p.min)?.name;

// The course catalogue visitors see. As the management prototype asks, it has no promotional hero, video or pathway
// overview of its own: those live on Learning Pathways (/programs), which the site's ACADEMY menu opens.
export default function Landing() {
  const { data, error } = useApi<{ courses: Course[] }>("/courses");
  return (
    <div className="wrap pb-4 pt-4">
      <Link href="/programs" className="link text-sm">← Learning Pathways</Link>
      <header id="courses" className="mt-6 flex scroll-mt-28 flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="kicker">ROTAGI Academy · LMS</p>
          <h1 className="mt-2 text-4xl leading-[1.05] sm:text-5xl">Explore available courses</h1>
          <p className="mt-3 text-[0.95rem]">Self-paced courses for every pathway. Your place is saved as you go.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/register" className="btn">Get your learner pass</Link>
          <Link href="/login" className="btn-quiet">Sign in</Link>
        </div>
      </header>

      {!data && (error ? <div className="mt-6"><Notice tone="error">{error.message}</Notice></div> : <Preloader label="Loading courses" />)}
      {data && !data.courses.length && <p className="panel mt-8">No courses are published yet.</p>}
      <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data?.courses.map((c, i) => (
          <li key={c.id}>
            <Link href={`/courses/${c.slug}`} className="group flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white transition-shadow hover:shadow-[0_10px_30px_-14px_rgb(16_24_40/0.22)]">
              <span className="cover !h-40" aria-hidden="true"><span>{String(i + 1).padStart(2, "0")}</span></span>
              <span className="flex flex-1 flex-col p-5">
                <span className="flex flex-wrap gap-2">
                  {pathwayOf(c) && <span className="chip">{pathwayOf(c)}</span>}
                  <span className="chip">Ages {c.minAge}{c.maxAge ? `–${c.maxAge}` : "+"}</span>
                </span>
                <span className="mt-3 font-display text-xl text-plum group-hover:text-brand-dark">{c.title}</span>
                <span className="mt-1 line-clamp-3 text-sm">{c.summary}</span>
                <span className="mt-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink/60">Self-paced</span>
              </span>
              <span className="flex justify-end border-t border-line px-5 py-3"><span className="btn">Get started</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
