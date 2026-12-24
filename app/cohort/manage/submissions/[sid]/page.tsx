"use client";
import { useParams } from "next/navigation";
import { useRouter } from "@/lib/cohort/nav";
import { useAction, useApi } from "@/lib/cohort/api";
import { when } from "@/lib/cohort/format";
import PageHead from "@/components/cohort/PageHead";
import { Loading, Notice, Pill } from "@/components/cohort/ui";

type Sub = { submission: { id: string; learner: string; task: { title: string; instructions: string }; status: string; attempts: { text: string; link: string; at: string }[]; reviews: { outcome: string; feedback: string; at: string }[] } };

export default function Submission() {
  const { sid } = useParams<{ sid: string }>();
  const router = useRouter();
  const { data, error } = useApi<Sub>(`/teach/submissions/${sid}`);
  const { run, problem, busy } = useAction();
  if (!data) return <Loading error={error} />;
  const s = data.submission;
  return (
    <>
      <PageHead title={s.task.title} note={<>{s.learner} · <Pill state={s.status} /></>} />
      <div className="page grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="grid content-start gap-4">
          {s.attempts.slice().reverse().map((a, i) => (
            <section key={i} className="panel">
              <p className="kicker">Attempt {s.attempts.length - i} · {when(a.at)}</p>
              {a.text && <p className="mt-2 whitespace-pre-line">{a.text}</p>}
              {a.link && <a href={a.link} className="link mt-2 block break-all" target="_blank" rel="noopener noreferrer">{a.link}</a>}
            </section>
          ))}
        </div>
        <div className="grid content-start gap-4">
          <details className="panel"><summary className="cursor-pointer font-semibold text-plum">Task instructions</summary><p className="mt-2 whitespace-pre-line">{s.task.instructions}</p></details>
          {s.status === "submitted" && (
            <form className="panel grid gap-3" onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              run(`/teach/submissions/${sid}/review`, "POST", { outcome: f.get("outcome"), feedback: f.get("feedback") }).then((ok) => ok && router.back());
            }}>
              <h2 className="text-xl">Review</h2>
              <label className="text-sm font-semibold text-plum">Outcome<select name="outcome" className="field"><option value="accepted">Accept</option><option value="returned">Send back for changes</option></select></label>
              <label className="text-sm font-semibold text-plum">Feedback (needed when sending back)<textarea name="feedback" className="field min-h-28" /></label>
              {problem && <Notice tone="error">{problem}</Notice>}
              <button className="btn justify-self-start" disabled={busy}>Save review</button>
            </form>
          )}
          {s.reviews.slice().reverse().map((r, i) => <div key={i} className="card"><p className="text-xs font-semibold">{when(r.at)} <Pill state={r.outcome} /></p><p className="mt-1 whitespace-pre-line">{r.feedback}</p></div>)}
        </div>
      </div>
    </>
  );
}
