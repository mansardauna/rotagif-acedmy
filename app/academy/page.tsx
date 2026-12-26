"use client";
import Preloader from "@/components/ui/Preloader";
import Link from "@/components/lms/Link";
import { useState } from "react";
import { useApi } from "@/lib/lms/api";
import { Notice } from "@/components/lms/ui";
import PageHead from "@/components/lms/PageHead";
import Landing from "@/components/lms/Landing";
import { useViewer } from "@/components/lms/Shell";
import CourseCard from "@/components/lms/CourseCard";

type Course = { id: string; slug: string; title: string; summary: string; minAge: number; maxAge: number | null };

// ROTAGI's four pathways, as named on rotagif.com.
const pathways = [
  { name: "SHE Ignite", min: 10, max: 12 },
  { name: "SHE Blossom", min: 13, max: 15 },
  { name: "SHE Blaze", min: 16, max: 18 },
  { name: "SHE Ascend", min: 19, max: 40 },
];
const ages = (c: Course) => (c.maxAge ? `Ages ${c.minAge}–${c.maxAge}` : `Ages ${c.minAge}+`);

// Visitors see the public website; signed-in people see the catalogue inside the app.
export default function Home() {
  return useViewer() ? <Catalogue /> : <Landing />;
}

function Catalogue() {
  const { data, error } = useApi<{ courses: Course[] }>("/courses");
  const [path, setPath] = useState("");
  const [search, setSearch] = useState("");
  const chosen = pathways.find((p) => p.name === path);
  const shown = data?.courses.filter((c) =>
    (!chosen || (c.minAge <= chosen.max && (c.maxAge ?? 200) >= chosen.min)) &&
    `${c.title} ${c.summary}`.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <>
      <PageHead title="Explore available courses" note="Self-paced courses. Your place is saved as you go.">
        <label className="w-full sm:w-72"><span className="sr-only">Search courses</span>
          <input type="search" className="field" placeholder="Search courses" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
      </PageHead>
      <div className="page grid gap-6">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Pathway">
          {["", ...pathways.map((p) => p.name)].map((name) => (
            <button key={name} aria-pressed={path === name} onClick={() => setPath(name)} className="pill">
              {name || "All courses"}
            </button>
          ))}
        </div>

        {!shown && (error ? <Notice tone="error">{error.message}</Notice> : <Preloader label="Loading courses" />)}
        {shown && !shown.length && <p className="panel">{data!.courses.length ? "No courses match." : "No courses are published yet."}</p>}
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown?.map((c) => (
            <li key={c.id}>
              <CourseCard seed={c.slug} chip={ages(c)} title={c.title} text={c.summary} href={`/courses/${c.slug}`} action="Get started" meta={[["clock", "Self-paced"]]} />
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
