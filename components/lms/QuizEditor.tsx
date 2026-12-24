import type { Content, Question } from "@/lib/lms/studio";
import { Field } from "./ui";

type QuizValue = Content["quiz"];
const blank = (): Question => ({ prompt: "", options: ["", ""], correct: [] });

export default function QuizEditor({ quiz, onChange }: { quiz: QuizValue; onChange: (quiz: QuizValue) => void }) {
  if (!quiz) {
    return <button type="button" className="btn-quiet justify-self-start" onClick={() => onChange({ passPercent: 70, maxAttempts: 3, questions: [blank()] })}>Add a quiz to this lesson +</button>;
  }
  const setQuestion = (i: number, next: Question) => onChange({ ...quiz, questions: quiz.questions.map((q, n) => (n === i ? next : q)) });

  return (
    <fieldset className="grid gap-6">
      <legend className="kicker">Quiz</legend>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Pass mark (%)" type="number" min={1} max={100} value={quiz.passPercent || ""} onChange={(e) => onChange({ ...quiz, passPercent: Number(e.target.value) })} />
        <Field label="Attempts allowed" type="number" min={1} max={20} value={quiz.maxAttempts || ""} onChange={(e) => onChange({ ...quiz, maxAttempts: Number(e.target.value) })} />
      </div>
      {quiz.questions.map((q, i) => (
        <div key={i} className="card grid gap-3">
          <Field label={`Question ${i + 1}`} value={q.prompt} onChange={(e) => setQuestion(i, { ...q, prompt: e.target.value })} />
          <p className="text-sm">Tick every correct answer.</p>
          {q.options.map((option, j) => (
            <div key={j} className="flex items-center gap-3">
              <input type="checkbox" className="size-6 accent-[#d62d88]" aria-label={`Answer ${j + 1} is correct`} checked={q.correct.includes(j)}
                onChange={(e) => setQuestion(i, { ...q, correct: e.target.checked ? [...q.correct, j] : q.correct.filter((c) => c !== j) })} />
              <input className="field mt-0 bg-white" aria-label={`Answer ${j + 1}`} placeholder={`Answer ${String.fromCharCode(65 + j)}`} value={option}
                onChange={(e) => setQuestion(i, { ...q, options: q.options.map((o, n) => (n === j ? e.target.value : o)) })} />
              {q.options.length > 2 && (
                <button type="button" className="size-11 shrink-0 font-semibold text-plum" aria-label={`Remove answer ${j + 1}`}
                  onClick={() => setQuestion(i, { ...q, options: q.options.filter((_, n) => n !== j), correct: q.correct.filter((c) => c !== j).map((c) => (c > j ? c - 1 : c)) })}>✕</button>
              )}
            </div>
          ))}
          <div className="flex flex-wrap gap-5">
            {q.options.length < 8 && <button type="button" className="link" onClick={() => setQuestion(i, { ...q, options: [...q.options, ""] })}>Add answer</button>}
            {quiz.questions.length > 1 && <button type="button" className="link" onClick={() => onChange({ ...quiz, questions: quiz.questions.filter((_, n) => n !== i) })}>Remove question</button>}
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-5">
        <button type="button" className="btn-quiet" onClick={() => onChange({ ...quiz, questions: [...quiz.questions, blank()] })}>Add question +</button>
        <button type="button" className="link" onClick={() => confirm("Remove the whole quiz from this draft?") && onChange(null)}>Remove quiz</button>
      </div>
    </fieldset>
  );
}
