"use client";
import Link from "@/components/cohort/Link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { api, useApi } from "@/lib/cohort/api";
import { when } from "@/lib/cohort/format";
import PageHead from "@/components/cohort/PageHead";
import { Loading, Notice, Pill } from "@/components/cohort/ui";

type Task = {
  task: { id: string; title: string; instructions: string; dueAt: string | null; answerType: "text" | "link" | "text_or_link"; required: boolean; maxScore?: number | null; rubric?: { criterion: string; points: number }[] };
  submission: { status: string; attempts: { text: string; link: string; at: string }[]; reviews: { outcome: string; feedback: string; at: string; score?: number | null; rubricScores?: number[] }[] } | null;
};

export default function TaskPage() {
  const { cohortId, taskId } = useParams<{ cohortId: string; taskId: string }>();
  const { data, error, reload } = useApi<Task>(`/learn/${cohortId}/tasks/${taskId}`);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  if (!data) return <Loading error={error} />;
  const { task, submission: sub } = data;
  const canHandIn = !sub || sub.status === "returned";
  const last = sub?.attempts.at(-1);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setProblem("");
    try { await api(`/learn/${cohortId}/tasks/${taskId}`, "POST", { text: f.get("text") ?? "", link: f.get("link") ?? "" }); reload(); }
    catch (err) { setProblem((err as Error).message); }
    setBusy(false);
  }

  return (
    <>
      <PageHead title={task.title} crumbs={[{ href: `/learn/${cohortId}/progress`, label: "Learning tasks" }]} note={<>{task.dueAt ? `Due ${when(task.dueAt)}` : "No deadline"}{!task.required && " · optional"} {sub && <Pill state={sub.status} />}</>} />
      <div className="page grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="grid content-start gap-6">
          <section className="panel"><h2 className="text-xl">Instructions</h2><p className="mt-2 whitespace-pre-line">{task.instructions}</p>
            {(task.rubric?.length ?? 0) > 0 && (
              <div className="mt-4"><p className="text-sm font-semibold text-plum">Rubric</p>
                <ul className="mt-1 grid gap-1 text-sm">{task.rubric!.map((r, n) => <li key={n} className="flex justify-between gap-3"><span>{r.criterion}</span><span>{r.points} points</span></li>)}</ul>
              </div>
            )}
          </section>
          {canHandIn ? (
            <form onSubmit={submit} className="panel grid gap-4">
              <h2 className="text-xl">{sub ? "Submit again" : "Your submission"}</h2>
              {task.answerType !== "link" && <label className="text-sm font-semibold text-plum">Your answer<textarea name="text" className="field min-h-40" defaultValue={last?.text} required={task.answerType === "text"} /></label>}
              {task.answerType !== "text" && <label className="text-sm font-semibold text-plum">Link to your work (https://…)<input name="link" type="url" className="field" defaultValue={last?.link} required={task.answerType === "link"} /></label>}
              {problem && <Notice tone="error">{problem}</Notice>}
              <button className="btn justify-self-start" disabled={busy}>Submit task</button>
            </form>
          ) : <Notice>{sub?.status === "accepted" ? "Accepted. Well done." : "Submitted. Your facilitator will review it against the rubric."}</Notice>}
        </div>
        <section className="panel grid content-start gap-3">
          <h2 className="text-xl">Feedback</h2>
          {!sub?.reviews.length ? <p>No feedback yet.</p> : sub.reviews.slice().reverse().map((r, i) => (
            <div key={i} className="card"><p className="text-xs font-semibold">{when(r.at)} <Pill state={r.outcome} />{r.score != null && <> · Score {r.score}{task.maxScore != null && ` / ${task.maxScore}`}</>}</p>
              {r.rubricScores && task.rubric && r.rubricScores.length === task.rubric.length && <ul className="mt-1 grid gap-0.5 text-xs">{task.rubric.map((c, n) => <li key={n} className="flex justify-between gap-3"><span>{c.criterion}</span><span>{r.rubricScores![n]} / {c.points}</span></li>)}</ul>}
              <p className="mt-1 whitespace-pre-line">{r.feedback}</p></div>
          ))}
          <Link href={`/learn/${cohortId}/help`} className="link">Stuck? Ask for help</Link>
        </section>
      </div>
    </>
  );
}
