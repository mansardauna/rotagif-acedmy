"use client";
import Link from "@/components/cohort/Link";
import { useApi } from "@/lib/cohort/api";
import { day } from "@/lib/cohort/format";
import { useCan } from "@/lib/cohort/staff";
import PageHead from "@/components/cohort/PageHead";
import { Loading, Pill } from "@/components/cohort/ui";

type Row = { id: string; slug: string; name: string; programme: string; status: string; startsOn: string; endsOn: string; capacity: number; applications: Record<string, number> };

export default function Cohorts() {
  const can = useCan();
  const { data, error } = useApi<{ cohorts: Row[] }>("/manage/cohorts");
  return (
    <>
      <PageHead title="Cohorts">{can.manage && <Link href="/manage/new" className="btn">New cohort</Link>}</PageHead>
      <div className="page">
        {!data ? <Loading error={error} /> : data.cohorts.length === 0 ? <p>No cohorts yet.</p> : (
          <ul className="grid gap-4 md:grid-cols-2">
            {data.cohorts.map((c) => {
              const waiting = (c.applications.submitted ?? 0) + (c.applications.shortlisted ?? 0);
              return (
                <li key={c.id} className="panel grid gap-2">
                  <div className="flex items-start justify-between gap-2"><p className="kicker">{c.programme}</p><Pill state={c.status === "open" ? "offered" : c.status === "running" ? "accepted" : "pending"}>{c.status}</Pill></div>
                  <h2 className="text-xl"><Link href={`/manage/${c.id}`} className="hover:underline">{c.name}</Link></h2>
                  <p className="text-sm">{day(c.startsOn)} to {day(c.endsOn)} · {c.capacity} places</p>
                  {can.manage && <p className="text-sm">{waiting} application{waiting === 1 ? "" : "s"} waiting · {c.applications.offered ?? 0} offered · {(c.applications.accepted ?? 0) + (c.applications.enrolled ?? 0)} confirmed</p>}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
