"use client";
import Preloader from "@/components/ui/Preloader";
import { goInstead } from "@/lib/cohort/nav";
import Link from "@/components/cohort/Link";
import { useEffect, useState } from "react";
import { api } from "@/lib/cohort/api";
import { day } from "@/lib/cohort/format";
import { useViewer } from "@/components/cohort/Shell";
import { Notice } from "@/components/cohort/ui";

type MyCohort = { id: string; name: string; programme: string; startsOn: string; endsOn: string; enrolment: string };

// Sends each person to where they work: their cohort, or the staff "Today" page.
export default function Dashboard() {
  const viewer = useViewer();
  const [cohorts, setCohorts] = useState<MyCohort[] | null>(null);
  useEffect(() => {
    if (!viewer) return;
    if (viewer.mfaRequired) return goInstead("/security");
    if (!viewer.roles.includes("learner")) return goInstead("/staff");
    api<{ cohorts: MyCohort[] }>("/learn/cohorts").then((r) => {
      if (r.cohorts.length === 1) goInstead(`/learn/${r.cohorts[0].id}`);
      else setCohorts(r.cohorts);
    });
  }, [viewer]);
  if (!cohorts) return <Preloader label="Finding your cohorts" />;
  return (
    <div className="page grid gap-6">
      <header>
        <p className="kicker">Participant workspace</p>
        <h1 className="title">{viewer ? `Welcome, ${viewer.firstName}!` : "Welcome!"}</h1>
        <p className="mt-1 text-sm">Choose a cohort to continue learning.</p>
      </header>
      {cohorts.length === 0 ? <Notice>You are not in a cohort at the moment. <Link href="/apply" className="link">Apply for a cohort</Link> or <Link href="/application" className="link">track your application</Link>.</Notice> : (
        <ul className="grid gap-4 md:grid-cols-2">
          {cohorts.map((c) => (
            <li key={c.id} className="panel">
              <p className="kicker">{c.programme}</p>
              <h2 className="text-xl"><Link href={`/learn/${c.id}`} className="hover:underline">{c.name}</Link></h2>
              <p className="text-sm">{day(c.startsOn)} to {day(c.endsOn)} · {c.enrolment}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
