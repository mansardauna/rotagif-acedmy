"use client";
import { useParams } from "next/navigation";
import { useApi } from "@/lib/lms/api";
import { ClosedPill, day, HelpPill, type State, StatePill } from "@/lib/lms/progress-view";
import { Loading, Notice } from "@/components/lms/ui";
import PageHead from "@/components/lms/PageHead";
import Progress from "@/components/lms/Progress";
import GrantAttempts from "@/components/lms/GrantAttempts";
import WorkPill from "@/components/lms/WorkPill";
import Link from "@/components/lms/Link";
import type { WorkStatus } from "@/lib/lms/work";

type Lesson = {
  id: string; title: string; module: string; completedAt: string | null; started: boolean;
  assignment: { status: WorkStatus | null; submissionId: string | null; times: number } | null;
  quiz: { passed: boolean; passPercent: number; attemptsUsed: number; maxAttempts: number; scores: { percent: number; at: string }[]; outOfAttempts: boolean; grants: { extra: number; reason: string; by: string | null; at: string }[] } | null;
};
type Data = {
  course: { id: string; title: string };
  learner: { name: string; active: boolean; joinedAt: string; lastActiveAt: string | null; completed: number; total: number; state: State; needsHelp: boolean; certificateIssuedAt: string | null; lessons: Lesson[] };
};

export default function LearnerRecord() {
  const { id, userId } = useParams<{ id: string; userId: string }>();
  const { data, error, reload } = useApi<Data>(`/author/courses/${id}/learners/${userId}`);
  if (!data) return <Loading error={error} />;
  const { course, learner } = data;

  return (
    <>
      <PageHead title={learner.name} crumbs={[{ href: `/manage/courses/${id}`, label: course.title }, { href: `/manage/courses/${id}/learners`, label: "Learner progress" }]}
        note={`Joined ${day(learner.joinedAt)}. Last active: ${day(learner.lastActiveAt)}.`}>
        <div className="flex flex-wrap gap-2"><StatePill state={learner.state} />{learner.needsHelp && <HelpPill />}{!learner.active && <ClosedPill />}</div>
      </PageHead>
      <div className="page grid max-w-4xl gap-5">
        <section className="panel grid gap-3">
          <Progress done={learner.completed} total={learner.total} />
          {learner.certificateIssuedAt && <p className="text-sm">Certificate issued {day(learner.certificateIssuedAt)}.</p>}
        </section>
        {learner.needsHelp && <Notice>This learner has used every quiz attempt on a lesson and cannot move on.</Notice>}
        <section className="panel" aria-labelledby="lessons">
          <h2 id="lessons" className="text-lg font-semibold">Lessons</h2>
          <ol className="mt-2 divide-y divide-line">
            {learner.lessons.map((l) => (
              <li key={l.id} className="grid gap-2 py-4 sm:grid-cols-[minmax(0,1fr)_auto]">
                <div className="min-w-0">
                  <p className="kicker">{l.module}</p>
                  <p className="break-words font-semibold text-plum">{l.title}</p>
                  {l.quiz && (
                    <p className="mt-1 text-sm">
                      Quiz {l.quiz.passed ? "passed" : "not passed"} · pass mark {l.quiz.passPercent}% · {l.quiz.attemptsUsed} of {l.quiz.maxAttempts} attempts used
                      {l.quiz.scores.length > 0 && <span className="block">Scores: {l.quiz.scores.map((s) => `${s.percent}% (${day(s.at)})`).join(", ")}</span>}
                    </p>
                  )}
                  {l.assignment && (
                    <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                      Assignment {l.assignment.status ? <><WorkPill status={l.assignment.status} /><Link className="link" href={`/manage/submissions/${l.assignment.submissionId}`}>Open work</Link></> : "not handed in"}
                    </p>
                  )}
                </div>
                <p className="text-sm font-semibold text-plum sm:text-right">
                  {l.completedAt ? `Completed ${day(l.completedAt)}` : l.quiz?.outOfAttempts ? <HelpPill /> : l.started ? "Started" : "Not started"}
                </p>
                {l.quiz && (l.quiz.grants.length > 0 || l.quiz.outOfAttempts) && (
                  <div className="grid gap-2 sm:col-span-2">
                    {l.quiz.grants.map((g) => (
                      <p key={g.at} className="break-words text-sm">{g.extra} extra attempt{g.extra === 1 ? "" : "s"} given by {g.by ?? "unknown"} on {day(g.at)}: {g.reason}</p>
                    ))}
                    {l.quiz.outOfAttempts && <GrantAttempts path={`/author/courses/${id}/learners/${userId}/lessons/${l.id}/attempts`} onDone={reload} />}
                  </div>
                )}
              </li>
            ))}
          </ol>
          {!learner.lessons.length && <p>No lessons are released yet.</p>}
        </section>
      </div>
    </>
  );
}
