"use client";
import { useEffect } from "react";
import { api } from "@/lib/cohort/api";
import { useCohortApi } from "@/lib/cohort/learn";
import { day, when } from "@/lib/cohort/format";
import PageHead from "@/components/cohort/PageHead";
import { Loading } from "@/components/cohort/ui";

type Training = {
  cohort: { name: string; programme: string; outline: string; expectations: string; startsOn: string; endsOn: string; rules: { minAttendancePercent: number; lateCountsAsPresent: boolean; projectRequired: boolean } };
  checkpoints: { kind: "session" | "task"; title: string; at: string; required?: boolean }[];
};

export default function Training() {
  const { cohortId, data, error } = useCohortApi<Training>("/training");
  // Opening this page is how a learner reads what is expected of them (the "Get ready" step).
  useEffect(() => { if (data) api(`/learn/${cohortId}/ready/expectations`, "POST", {}).catch(() => {}); }, [data, cohortId]);
  if (!data) return <Loading error={error} />;
  const c = data.cohort;
  const now = Date.now();
  return (
    <>
      <PageHead title="My training" note={`${c.name} · ${day(c.startsOn)} to ${day(c.endsOn)}`} />
      <div className="page grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="grid content-start gap-6">
          <section className="panel"><h2 className="text-xl">What you will learn</h2><p className="mt-2 whitespace-pre-line">{c.outline || "The outline will be shared soon."}</p></section>
          <section className="panel">
            <h2 className="text-xl">What is expected of you</h2>
            <p className="mt-2 whitespace-pre-line">{c.expectations}</p>
            <ul className="mt-3 list-disc pl-5">
              <li>Attend at least {c.rules.minAttendancePercent}% of live sessions{c.rules.lateCountsAsPresent ? " (arriving late still counts)" : ""}.</li>
              <li>Hand in every required task and get it accepted.</li>
              {c.rules.projectRequired && <li>Complete a final project that is approved by your facilitator.</li>}
            </ul>
          </section>
        </div>
        <section className="panel">
          <h2 className="text-xl">Timeline</h2>
          <ol className="route mt-3">
            {data.checkpoints.map((p, i) => (
              <li key={i} className="stop">
                <span className="knot" data-state={new Date(p.at).getTime() < now ? "done" : undefined}>{p.kind === "session" ? "S" : "T"}</span>
                <div><p className="font-semibold text-plum">{p.title}</p><p className="text-sm">{when(p.at)}</p></div>
                <span className="text-xs">{p.kind === "task" ? (p.required ? "Task" : "Optional") : "Live"}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
