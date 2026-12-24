"use client";
import { useEffect, useState } from "react";
import Link from "@/components/cohort/Link";
import PageHead from "@/components/cohort/PageHead";
import LegacyGate from "@/components/cohort/LegacyGate";
import { Loading, Notice, Pill } from "@/components/cohort/ui";
import { cohortService, type AdminProgramSummary } from "@/lib/services/cohort.service";

// The old CMS for the earlier shared-PIN cohort portals, inside the new layout. Past cohorts' attendance
// and certificates still live there, so learners from those cohorts can find their certificates.
export default function LegacyPortals() {
  return (
    <>
      <PageHead title="Earlier cohort portals" kicker="Administration" note="The shared-PIN portals used before individual accounts. Keep their attendance and certificate lists here until every past learner has their certificate." />
      <div className="page"><LegacyGate><Programs /></LegacyGate></div>
    </>
  );
}

function Programs() {
  const [programs, setPrograms] = useState<AdminProgramSummary[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => { cohortService.getPrograms().then(setPrograms).catch(() => setError(true)); }, []);
  if (error) return <Notice tone="error">Could not load the programmes from the website API.</Notice>;
  if (!programs) return <Loading />;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {programs.map((p) => (
        <Link key={p.slug} href={`/admin/legacy/${p.slug}`} className="panel grid gap-3 hover:border-brand/40">
          <h2 className="text-base font-semibold">{p.title}</h2>
          <span className="justify-self-start"><Pill state={p.configured ? "accepted" : "pending"}>{p.configured ? "Set up" : "Needs setting up"}</Pill></span>
        </Link>
      ))}
    </div>
  );
}
