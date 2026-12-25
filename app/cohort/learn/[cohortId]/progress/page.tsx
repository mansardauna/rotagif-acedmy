"use client";
import Link from "@/components/cohort/Link";
import { useCohortApi, type Figures, type Requirement } from "@/lib/cohort/learn";
import { day } from "@/lib/cohort/format";
import PageHead from "@/components/cohort/PageHead";
import { Loading, Notice, Pill, Stat } from "@/components/cohort/ui";

type Progress = {
  attendance: Figures;
  tasks: { required: number; submitted: number; accepted: number; returned: number; overdue: number; list: { id: string; title: string; dueAt: string | null; required: boolean; state: string }[] };
  project: string; overall: number; overallFormula: string; requirements: Requirement[]; certificateReady: boolean;
};

export default function ProgressPage() {
  const { cohortId, data, error } = useCohortApi<{ progress: Progress; certificate: { code: string } | null }>("/progress");
  if (!data) return <Loading error={error} />;
  const p = data.progress;
  return (
    <>
      <PageHead title="Learning tasks" note="Submit your tasks, read feedback against each rubric and see what you still need for your certificate of completion." />
      <div className="page grid gap-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="Overall" value={`${p.overall}%`} />
          <Stat label="Attendance" value={p.attendance.rate == null ? "—" : `${p.attendance.rate}%`} />
          <Stat label="Tasks accepted" value={`${p.tasks.accepted}/${p.tasks.required}`} note={p.tasks.returned ? `${p.tasks.returned} sent back for changes` : undefined} />
        </div>
        <p className="text-sm"><b>How the overall figure is worked out:</b> {p.overallFormula}</p>

        <section className="panel">
          <h2 className="text-xl">Your tasks</h2>
          <ul className="mt-3 grid gap-2">
            {p.tasks.list.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-2">
                <Link href={`/learn/${cohortId}/tasks/${t.id}`} className="link">{t.title}</Link>
                <span className="flex items-center gap-2 text-sm">{t.dueAt && `due ${day(t.dueAt)}`}{!t.required && " · optional"} <Pill state={t.state} /></span>
              </li>
            ))}
            {p.tasks.list.length === 0 && <li>No tasks yet.</li>}
          </ul>
        </section>

        <section className="panel">
          <h2 className="text-xl">Certificate requirements</h2>
          <ul className="mt-3 grid gap-3">
            {p.requirements.map((r) => <li key={r.key} className="flex flex-wrap items-center justify-between gap-2 border-b border-plum/10 pb-3 last:border-0"><span><b className="text-plum">{r.label}</b><span className="block text-sm">{r.detail}</span></span><Pill state={r.state} /></li>)}
          </ul>
          {data.certificate ? <Notice>Your certificate has been issued. <Link href={`/learn/${cohortId}/certificate`} className="link">See it</Link></Notice>
            : p.certificateReady && <p className="mt-3">Everything is met. Programme staff will check and issue your certificate.</p>}
        </section>
      </div>
    </>
  );
}
