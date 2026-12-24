"use client";
import { useState } from "react";
import { api } from "@/lib/lms/api";
import { Notice } from "./ui";
import Icon from "./Icon";

export type QuizData = { passPercent: number; maxAttempts: number; questions: { prompt: string; options: string[]; multiple: boolean }[] };

type Result = { scorePercent: number; passed: boolean };

// The lesson quiz. The server marks it (the right answers never reach the browser), checks the attempt limit the
// instructor set, and records a pass. Here the learner sees the pass mark, their attempts, their score and can retake.
export default function Quiz({ lessonId, quiz, passed, attemptsUsed, onDone }: { lessonId: string; quiz: QuizData; passed: boolean; attemptsUsed: number; onDone: () => void }) {
  const blank = () => quiz.questions.map(() => [] as number[]);
  const [answers, setAnswers] = useState<number[][]>(blank);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const left = Math.max(0, quiz.maxAttempts - attemptsUsed);
  const answered = answers.filter((a) => a.length).length;

  const pick = (q: number, option: number, multiple: boolean) =>
    setAnswers((all) => all.map((a, i) => (i !== q ? a : !multiple ? [option] : a.includes(option) ? a.filter((x) => x !== option) : [...a, option])));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      setResult(await api<Result>(`/learn/lessons/${lessonId}/quiz`, "POST", { answers }));
      onDone();
    } catch (err) { setError((err as Error).message); }
    setBusy(false);
  }

  const retake = () => { setAnswers(blank()); setResult(null); document.getElementById(`quiz-${lessonId}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); };

  const header = (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <p className="kicker">Check yourself</p>
        <h2 className="mt-1 text-2xl">Lesson quiz</h2>
        <p className="mt-1 text-[0.85rem] text-ink/80">{quiz.questions.length} question{quiz.questions.length === 1 ? "" : "s"} · marked automatically · pass mark {quiz.passPercent}%</p>
      </div>
      <Attempts used={attemptsUsed} max={quiz.maxAttempts} />
    </div>
  );

  // Passed: show the result, nothing more to do.
  if (passed) {
    return (
      <section id={`quiz-${lessonId}`} className="grid gap-5 rounded-xl border border-line p-5 sm:p-6">
        {header}
        <Score result={result ?? { scorePercent: -1, passed: true }} pass={quiz.passPercent} />
      </section>
    );
  }

  // Just failed: show the score and offer a retake while attempts remain.
  if (result && !result.passed) {
    return (
      <section id={`quiz-${lessonId}`} className="grid gap-5 rounded-xl border border-line p-5 sm:p-6">
        {header}
        <Score result={result} pass={quiz.passPercent} />
        {left > 0
          ? <button type="button" className="btn justify-self-start" onClick={retake}>Try again ({left} attempt{left === 1 ? "" : "s"} left) <Icon name="arrow" size={15} /></button>
          : <Notice tone="error">No attempts left. Your instructor can give you another attempt; you will see it here when they do.</Notice>}
      </section>
    );
  }

  return (
    <form id={`quiz-${lessonId}`} onSubmit={submit} className="grid gap-6 rounded-xl border border-line p-5 sm:p-6">
      {header}
      {quiz.questions.map((q, i) => (
        <fieldset key={q.prompt} className="grid gap-2">
          <legend className="mb-3 text-[0.95rem] font-semibold text-plum"><span className="mr-2 text-brand">{i + 1}.</span>{q.prompt}{q.multiple && <span className="ml-1 font-normal text-ink/70">(choose all that apply)</span>}</legend>
          {q.options.map((o, j) => (
            <label key={o} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-line pr-4 transition-colors hover:border-brand/40 has-checked:border-brand has-checked:bg-pale has-focus-visible:outline-2 has-focus-visible:outline-plum">
              <span aria-hidden="true" className="ml-2 grid size-8 shrink-0 place-items-center rounded-md bg-blush text-[0.8rem] font-semibold text-plum">{String.fromCharCode(65 + j)}</span>
              <input className="sr-only" type={q.multiple ? "checkbox" : "radio"} name={`q${i}`} checked={answers[i].includes(j)} onChange={() => pick(i, j, q.multiple)} />
              <span className="text-[0.9rem]">{o}</span>
            </label>
          ))}
        </fieldset>
      ))}
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        <p className="text-[0.85rem] text-ink/80">{answered} of {quiz.questions.length} answered</p>
        {left > 0
          ? <button className="btn" disabled={busy || answered < quiz.questions.length}>{busy ? "Marking…" : "Submit answers"}</button>
          : <p className="text-[0.85rem] font-semibold text-brand-dark">No attempts left. Ask your instructor for another.</p>}
      </div>
    </form>
  );
}

function Attempts({ used, max }: { used: number; max: number }) {
  return (
    <div className="grid justify-items-end gap-1.5" aria-label={`${used} of ${max} attempts used`}>
      <span className="text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-ink/60">Attempts</span>
      <span className="flex gap-1.5" aria-hidden="true">
        {Array.from({ length: max }, (_, i) => <span key={i} className={`size-3 rounded-full ${i < used ? "bg-brand" : "border border-brand/40 bg-white"}`} />)}
      </span>
      <span className="text-[0.75rem] text-ink/70">{used} of {max} used</span>
    </div>
  );
}

function Score({ result, pass }: { result: Result; pass: number }) {
  const known = result.scorePercent >= 0;
  return (
    <div role="status" className={`flex flex-wrap items-center gap-5 rounded-xl p-5 ${result.passed ? "bg-blush" : "bg-mist"}`}>
      {known && (
        <span className="relative grid size-20 shrink-0 place-items-center">
          <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90" aria-hidden="true">
            <circle cx="40" cy="40" r="34" fill="none" stroke="var(--color-pale)" strokeWidth="8" />
            <circle cx="40" cy="40" r="34" fill="none" stroke={result.passed ? "var(--color-brand)" : "var(--color-plum)"} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(result.scorePercent / 100) * 213.6} 213.6`} />
          </svg>
          <b className="font-display text-xl text-plum">{result.scorePercent}%</b>
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="font-display text-xl text-plum">{result.passed ? "Quiz passed ✓" : "Not quite there yet"}</p>
        <p className="mt-1 text-[0.88rem]">
          {result.passed
            ? known ? `You scored ${result.scorePercent}%. The pass mark is ${pass}%.` : "You have passed this quiz."
            : `You scored ${result.scorePercent}%. You need ${pass}% to pass. Look back over the lesson, then try again.`}
        </p>
      </div>
    </div>
  );
}
