"use client";
import { useParams } from "next/navigation";
import { useRouter } from "@/lib/cohort/nav";
import { useAction, useApi } from "@/lib/cohort/api";
import { when } from "@/lib/cohort/format";
import PageHead from "@/components/cohort/PageHead";
import { Loading, Notice, Pill } from "@/components/cohort/ui";

type Sub = { submission: { id: string; learner: string; task: { title: string; instructions: string; maxScore?: number | null; rubric?: Rubric }; status: string; attempts: { text: string; link: string; at: string }[]; reviews: Review[] } };
type Rubric = { criterion: string; points: number }[];
type Review = { outcome: string; feedback: string; at: string; score?: number | null; rubricScores?: number[] };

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
              const rubric = s.task.rubric ?? [];
              const rubricScores = rubric.map((_, n) => Number(f.get(`rubric${n}`) || 0));
              const typed = f.get("score");
              // With a rubric the score is the sum of its rows; otherwise what the reviewer typed, if anything.
              const score = rubric.length ? rubricScores.reduce((a, b) => a + b, 0) : typed === null || typed === "" ? undefined : Number(typed);
              run(`/teach/submissions/${sid}/review`, "POST", { outcome: f.get("outcome"), feedback: f.get("feedback"), ...(s.task.maxScore != null && score !== undefined && { score }), ...(rubric.length > 0 && { rubricScores }) }).then((ok) => ok && router.back());
            }}>
              <h2 className="text-xl">Review</h2>
              <label className="text-sm font-semibold text-plum">Outcome<select name="outcome" className="field"><option value="accepted">Accept</option><option value="returned">Send back for changes</option></select></label>
              {(s.task.rubric?.length ?? 0) > 0 ? (
                <fieldset className="grid gap-2">
                  <legend className="text-sm font-semibold text-plum">Rubric</legend>
                  {s.task.rubric!.map((r, n) => (
                    <label key={n} className="flex items-center justify-between gap-3 text-sm">{r.criterion}<span className="flex items-center gap-1"><input name={`rubric${n}`} type="number" min={0} max={r.points} defaultValue={0} className="field mt-0! w-20" /> / {r.points}</span></label>
                  ))}
                </fieldset>
              ) : s.task.maxScore != null && (
                <label className="text-sm font-semibold text-plum">Score (optional, out of {s.task.maxScore})<input name="score" type="number" min={0} max={s.task.maxScore} className="field w-32" /></label>
              )}
              <label className="text-sm font-semibold text-plum">Feedback (needed when sending back)<textarea name="feedback" className="field min-h-28" /></label>
              {problem && <Notice tone="error">{problem}</Notice>}
              <button className="btn justify-self-start" disabled={busy}>Save review</button>
            </form>
          )}
          {s.reviews.slice().reverse().map((r, i) => <div key={i} className="card"><p className="text-xs font-semibold">{when(r.at)} <Pill state={r.outcome} />{r.score != null && <> · {r.score}{s.task.maxScore != null && ` / ${s.task.maxScore}`}</>}</p><p className="mt-1 whitespace-pre-line">{r.feedback}</p></div>)}
        </div>
      </div>
    </>
  );
}
