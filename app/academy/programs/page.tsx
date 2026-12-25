"use client";
import Image from "next/image";
import { useState } from "react";
import Link from "@/components/lms/Link";
import { getAllPrograms } from "@/lib/programs";

// ROTAGI's four learning pathways (SHE Ignite, Blossom, Blaze and Ascend), part of the academy.
// The content lives in lib/programs.ts, shared with the academy landing page.
const FILTERS = [
  { label: "All ages", value: "" },
  { label: "10–12 years", value: "Ages 10-12" },
  { label: "13–15 years", value: "Ages 13-15" },
  { label: "16–18 years", value: "Ages 16-18" },
  { label: "18–40 years", value: "Ages 18-40" },
];

export default function Programs() {
  const programs = getAllPrograms();
  const [age, setAge] = useState("");
  const shown = programs.filter((p) => !age || p.ageRange === age);
  return (
    <div className="wrap pb-20">
      <header className="max-w-3xl pt-4">
        <p className="kicker">Pathways</p>
        <h1 className="mt-2 text-4xl leading-[1.05] sm:text-6xl">One road, four stages.</h1>
        <p className="mt-4 text-[0.95rem] leading-relaxed">Discover your learning pathway, from your first spark of curiosity to confident leadership in AI, digital skills and life skills. Every pathway is built around you, at every stage of life.</p>
      </header>

      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Age group">
        {FILTERS.map((f) => (
          <button key={f.label} type="button" aria-pressed={age === f.value} onClick={() => setAge(f.value)} className="pill">{f.label}</button>
        ))}
      </div>

      <ol className="mt-8 grid gap-6 md:grid-cols-2">
        {shown.map((p) => (
          <li key={p.slug} className="flex flex-col overflow-hidden rounded-xl border border-line bg-white">
            <div className="relative h-56 bg-blush sm:h-64">
              <Image src={p.detailImage} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
              <span className="absolute left-3 top-3 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-plum">Stage {programs.indexOf(p) + 1} · {p.level}</span>
            </div>
            <div className="flex flex-1 flex-col p-6">
              <span className="chip self-start">{p.ageRange}</span>
              <h2 className="mt-3 text-2xl">{p.name}</h2>
              <p className="mt-1 font-semibold text-brand-dark">{p.headline}</p>
              <p className="mt-2 text-sm">{p.tagline}</p>
              <p className="mt-4 text-sm font-semibold text-plum">{p.outcomes.title}</p>
              <ul className="mt-2 grid gap-1.5 text-sm">
                {p.outcomes.items.map((o) => <li key={o} className="flex gap-2"><span className="text-brand" aria-hidden="true">✓</span>{o}</li>)}
              </ul>
              <div className="mt-auto pt-6"><Link href={`/programs/${p.slug}`} className="btn">Explore {p.name} →</Link></div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
