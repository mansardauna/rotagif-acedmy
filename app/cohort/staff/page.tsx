"use client";
import Link from "@/components/cohort/Link";
import { useApi } from "@/lib/cohort/api";
import { ROLE_NAMES, useViewer } from "@/components/cohort/Shell";
import PageHead from "@/components/cohort/PageHead";
import { Loading, Notice } from "@/components/cohort/ui";

type Queues = { queues: { key: string; label: string; count: number; href: string }[]; cohorts: { id: string; name: string }[] };

// The work waiting for this person, by role (PRD AD-01).
export default function Today() {
  const viewer = useViewer();
  const { data, error } = useApi<Queues>("/admin/queues");
  if (!data) return <Loading error={error} />;
  const key = Object.keys(ROLE_NAMES).find((r) => r !== "learner" && viewer?.roles.includes(r));
  const role = key ? ROLE_NAMES[key] : "Staff";
  return (
    <>
      <PageHead title={`${role} dashboard`} kicker={`${role.toUpperCase()} workspace`} note={`${viewer ? `Welcome, ${viewer.firstName}. ` : ""}What is waiting for you today.`} />
      <div className="page grid gap-6">
        {data.queues.length === 0 ? <Notice>Nothing is waiting. Well done.</Notice> : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.queues.map((q) => (
              <li key={q.key}>
                <Link href={q.href} className="panel block hover:border-brand">
                  <p className="font-display text-4xl text-plum">{q.count}</p>
                  <p className="mt-1 font-semibold">{q.label}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {data.cohorts.length > 0 && (
          <section className="panel">
            <h2 className="text-xl">Your cohorts</h2>
            <ul className="mt-3 grid gap-2">{data.cohorts.map((c) => <li key={c.id}><Link href={`/manage/${c.id}`} className="link">{c.name}</Link></li>)}</ul>
          </section>
        )}
      </div>
    </>
  );
}
