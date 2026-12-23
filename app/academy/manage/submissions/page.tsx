"use client";
import Link from "@/components/lms/Link";
import { useState } from "react";
import { useApi } from "@/lib/lms/api";
import { day } from "@/lib/lms/progress-view";
import type { WorkStatus } from "@/lib/lms/work";
import { Loading } from "@/components/lms/ui";
import PageHead from "@/components/lms/PageHead";
import WorkPill from "@/components/lms/WorkPill";

type Row = { id: string; learner: string | null; course: string; lesson: string; number: number; status: WorkStatus; sentAt: string };

export default function Submissions() {
  const [reviewed, setReviewed] = useState(false);
  const { data, error, reload } = useApi<{ submissions: Row[] }>(`/author/submissions${reviewed ? "?show=reviewed" : ""}`);

  return (
    <>
      <PageHead title="Assignments to review" note="Oldest first, so nobody is left waiting.">
        <button className="btn-quiet" onClick={reload}>Refresh</button>
      </PageHead>
      <div className="page grid max-w-4xl gap-5">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Show">
          {["Waiting", "Reviewed"].map((label, i) => (
            <button key={label} aria-pressed={reviewed === Boolean(i)} onClick={() => setReviewed(Boolean(i))} className="pill">{label}</button>
          ))}
        </div>
        {!data ? <Loading error={error} /> : !data.submissions.length ? <p className="panel">{reviewed ? "Nothing reviewed yet." : "Nothing is waiting for feedback."}</p> : (
          <ul className="panel divide-y divide-line !py-1">
            {data.submissions.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-0">
                  <Link href={`/manage/submissions/${s.id}`} className="font-semibold text-plum hover:text-brand-dark">{s.learner}: {s.lesson}</Link>
                  <p className="text-sm">{s.course} · sent {day(s.sentAt)}{s.number > 1 ? ` · attempt ${s.number}` : ""}</p>
                </div>
                <WorkPill status={s.status} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
