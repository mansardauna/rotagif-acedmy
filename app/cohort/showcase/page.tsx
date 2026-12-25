"use client";
import { useMemo, useState } from "react";
import Link from "@/components/cohort/Link";
import { useApi } from "@/lib/cohort/api";
import Icon from "@/components/cohort/Icon";
import { Loading } from "@/components/cohort/ui";

export type ShowcasePage = { slug: string; displayName: string; title: string; problem: string; solution: string; skills: string[]; imageUrls: string[]; demoUrl?: string; programme: string; cohortName: string; publishedAt: string };

// The public showcase directory, with search and a programme filter (PRD PJ-12).
export default function Showcase() {
  const { data, error } = useApi<{ projects: ShowcasePage[] }>("/showcase");
  const [q, setQ] = useState("");
  const [programme, setProgramme] = useState("");
  const programmes = useMemo(() => [...new Set((data?.projects ?? []).map((p) => p.programme))].sort(), [data]);
  const found = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return (data?.projects ?? []).filter((p) => (!programme || p.programme === programme) && words.every((w) => `${p.title} ${p.problem} ${p.solution} ${p.skills.join(" ")} ${p.displayName}`.toLowerCase().includes(w)));
  }, [data, q, programme]);
  return (
    <div className="wrap py-12">
      <p className="kicker">Project showcase</p>
      <h1 className="text-4xl">What our learners built</h1>
      <p className="mt-2 max-w-2xl">Discover approved learner projects. Every page here was chosen by its maker, checked by ROTAGI staff and, for under-18s, agreed by a parent or guardian. Makers can take their page down at any time.</p>
      {!data ? <Loading error={error} /> : data.projects.length === 0 ? <p className="mt-8">No projects are published yet.</p> : (
        <>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <label className="relative min-w-64 flex-1">
              <span className="sr-only">Search projects</span>
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/60"><Icon name="search" size={16} /></span>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by project, skill or problem" className="field mt-0! pl-9!" />
            </label>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Programme">
              {["", ...programmes].map((p) => (
                <button key={p || "all"} type="button" aria-pressed={programme === p} onClick={() => setProgramme(p)} className="pill aria-pressed:bg-brand aria-pressed:text-white">{p || "All programmes"}</button>
              ))}
            </div>
          </div>
          {found.length === 0 ? <p className="mt-8">No projects match.</p> : (
            <ul className="mt-6 grid gap-6 md:grid-cols-3">
              {found.map((p) => (
                <li key={p.slug} className="panel grid content-start gap-2">
                  <p className="kicker">{p.programme}</p>
                  <h2 className="text-xl"><Link href={`/showcase/${p.slug}`} className="hover:underline">{p.title}</Link></h2>
                  <p className="text-sm">by {p.displayName}</p>
                  <p className="line-clamp-3">{p.problem}</p>
                  {p.skills.length > 0 && <p className="flex flex-wrap gap-1.5 pt-1">{p.skills.slice(0, 4).map((s) => <span key={s} className="rounded bg-pale px-1.5 py-px text-[11px] font-medium text-brand-dark">{s}</span>)}</p>}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
