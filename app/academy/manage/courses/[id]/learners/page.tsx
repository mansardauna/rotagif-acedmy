"use client";
import Link from "@/components/lms/Link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useApi } from "@/lib/lms/api";
import { ClosedPill, day, HelpPill, type State, StatePill } from "@/lib/lms/progress-view";
import { Loading } from "@/components/lms/ui";
import PageHead from "@/components/lms/PageHead";
import Progress from "@/components/lms/Progress";
import WorkPill from "@/components/lms/WorkPill";

type Row = { id: string; name: string; active: boolean; joinedAt: string; lastActiveAt: string | null; completed: number; total: number; state: State; needsHelp: boolean; awaitingFeedback: boolean };
type Data = { course: { id: string; title: string }; summary: { enrolled: number; notStarted: number; inProgress: number; completed: number; needsHelp: number }; learners: Row[] };

const FILTERS: { label: string; count: keyof Data["summary"]; match: (r: Row) => boolean }[] = [
  { label: "Enrolled", count: "enrolled", match: () => true },
  { label: "Not started", count: "notStarted", match: (r) => r.state === "not_started" },
  { label: "In progress", count: "inProgress", match: (r) => r.state === "in_progress" },
  { label: "Completed", count: "completed", match: (r) => r.state === "completed" },
  { label: "Need help", count: "needsHelp", match: (r) => r.needsHelp },
];

export default function Learners() {
  const { id } = useParams<{ id: string }>();
  const { data, error, reload } = useApi<Data>(`/author/courses/${id}/learners`);
  const [filter, setFilter] = useState(0);
  const [search, setSearch] = useState("");
  if (!data) return <Loading error={error} />;
  const shown = data.learners.filter((r) => FILTERS[filter].match(r) && r.name.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <>
      <PageHead title="Learner progress" crumbs={[{ href: "/manage", label: "Manage courses" }, { href: `/manage/courses/${id}`, label: data.course.title }]} note="Visible to this course's instructor. Each viewing is logged.">
        <button className="btn-quiet" onClick={reload}>Refresh</button>
      </PageHead>
      <div className="page grid gap-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5" role="group" aria-label="Filter learners">
          {FILTERS.map((f, i) => (
            <button key={f.label} aria-pressed={filter === i} onClick={() => setFilter(i)} className="panel flex flex-col items-start !p-4 text-left hover:border-brand aria-pressed:border-brand aria-pressed:ring-2 aria-pressed:ring-brand">
              <span className="font-display text-3xl font-semibold text-plum">{data.summary[f.count]}</span>
              <span className="text-sm">{f.label}</span>
            </button>
          ))}
        </div>
        <label className="max-w-sm"><span className="sr-only">Search by name</span>
          <input type="search" className="field" placeholder="Search by name" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        {!shown.length ? <p className="panel">{data.learners.length ? "No learners match." : "Nobody has joined this course yet."}</p> : (
          <div className="panel overflow-x-auto !p-0">
            <table className="w-full text-left">
              <thead className="border-b border-line text-xs uppercase tracking-wider">
                <tr><th className="p-4">Learner</th><th className="p-4">Progress</th><th className="p-4 max-md:hidden">Joined</th><th className="p-4 max-md:hidden">Last active</th><th className="p-4 max-sm:hidden">Status</th></tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.id} className="border-b border-line last:border-0 hover:bg-pale/30">
                    <td className="p-4"><Link href={`/manage/courses/${id}/learners/${r.id}`} className="font-semibold text-plum hover:text-brand-dark">{r.name}</Link>
                      <span className="mt-1 flex flex-wrap gap-1">{r.needsHelp && <HelpPill />}{r.awaitingFeedback && <WorkPill status="submitted" />}{!r.active && <ClosedPill />}</span></td>
                    <td className="min-w-40 p-4"><Progress done={r.completed} total={r.total} /></td>
                    <td className="p-4 text-sm max-md:hidden">{day(r.joinedAt)}</td>
                    <td className="p-4 text-sm max-md:hidden">{day(r.lastActiveAt)}</td>
                    <td className="p-4 max-sm:hidden"><StatePill state={r.state} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
