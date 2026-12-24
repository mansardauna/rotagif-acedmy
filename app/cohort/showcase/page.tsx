"use client";
import Link from "@/components/cohort/Link";
import { useApi } from "@/lib/cohort/api";
import { Loading } from "@/components/cohort/ui";

export type ShowcasePage = { slug: string; displayName: string; title: string; problem: string; solution: string; skills: string[]; imageUrls: string[]; demoUrl?: string; programme: string; cohortName: string; publishedAt: string };

export default function Showcase() {
  const { data, error } = useApi<{ projects: ShowcasePage[] }>("/showcase");
  return (
    <div className="wrap py-12">
      <p className="kicker">Showcase</p>
      <h1 className="text-4xl">What our learners built</h1>
      <p className="mt-2 max-w-2xl">Every page here was chosen by its maker, checked by ROTAGI staff and, for under-18s, agreed by a parent or guardian. Makers can take their page down at any time.</p>
      {!data ? <Loading error={error} /> : data.projects.length === 0 ? <p className="mt-8">No projects are published yet.</p> : (
        <ul className="mt-8 grid gap-6 md:grid-cols-3">
          {data.projects.map((p) => (
            <li key={p.slug} className="panel grid content-start gap-2">
              <p className="kicker">{p.programme}</p>
              <h2 className="text-xl"><Link href={`/showcase/${p.slug}`} className="hover:underline">{p.title}</Link></h2>
              <p className="text-sm">by {p.displayName}</p>
              <p className="line-clamp-3">{p.problem}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
