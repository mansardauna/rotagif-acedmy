"use client";
import Link from "@/components/cohort/Link";
import { useState } from "react";
import { useApi } from "@/lib/cohort/api";
import { day } from "@/lib/cohort/format";
import { Loading, Notice } from "@/components/cohort/ui";
import type { ShowcasePage } from "../page";

export default function ProjectView({ slug }: { slug: string }) {
  const [copied, setCopied] = useState<"yes" | "no" | "">("");
  const { data, error } = useApi<{ project: ShowcasePage }>(`/showcase/${slug}`);
  if (!data) return <Loading error={error} />;
  const p = data.project;
  return (
    <article className="narrow grid gap-6">
      <Link href="/showcase" className="link justify-self-start">← Back to showcase</Link>
      <header>
        <p className="kicker">{p.programme} · {p.cohortName}</p>
        <h1 className="mt-2 text-4xl">{p.title}</h1>
        <p className="mt-2">by {p.displayName} · published {day(p.publishedAt)}</p>
      </header>
      <section><h2 className="text-xl">The challenge</h2><p className="mt-2 whitespace-pre-line">{p.problem}</p></section>
      <section><h2 className="text-xl">The approach</h2><p className="mt-2 whitespace-pre-line">{p.solution}</p></section>
      {(p.imageUrls.length > 0 || p.demoUrl) && (
        <section className="grid gap-4">
          <h2 className="text-xl">The outcome</h2>
          {p.imageUrls.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.imageUrls.map((u) => <img key={u} src={u} alt={`Screenshot of ${p.title}`} className="rounded-xl border border-plum/10" referrerPolicy="no-referrer" />)}
            </div>
          )}
          {p.demoUrl && <a href={p.demoUrl} className="btn justify-self-start" rel="noopener noreferrer nofollow" target="_blank">Try it</a>}
        </section>
      )}
      <ul className="flex flex-wrap gap-2" aria-label="Skills">{p.skills.map((s) => <li key={s} className="rounded-full bg-pale px-3 py-1 text-sm font-semibold text-plum">{s}</li>)}</ul>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn-quiet" onClick={() => navigator.clipboard.writeText(window.location.href).then(() => setCopied("yes"), () => setCopied("no"))}>Copy link to this page</button>
        {copied === "yes" && <span role="status" className="text-sm font-semibold text-plum">Link copied.</span>}
        {copied === "no" && <Notice tone="error">Could not copy. Copy the address from your browser instead.</Notice>}
      </div>
      <Link href="/showcase" className="btn-quiet justify-self-start">Back to showcase</Link>
    </article>
  );
}
