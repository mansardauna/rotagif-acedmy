import type { Content } from "@/lib/lms/studio";
import LessonMaterial from "./LessonMaterial";
import Video from "./Video";

export default function LessonPreview({ content }: { content: Content }) {
  const id = content.youtubeId;
  return (
    <div className="mx-auto grid w-full max-w-[420px] gap-6 border-x-[10px] border-plum bg-white px-5 py-8">
      <p className="kicker">Preview at phone width</p>
      <h2 className="break-words text-3xl font-semibold">{content.title || "Untitled lesson"}</h2>
      {id && (/^[A-Za-z0-9_-]{11}$/.test(id) ? <Video key={id} youtubeId={id} start={0} onPosition={() => {}} /> : <p className="card">That video link is not recognised.</p>)}
      <LessonMaterial content={content} />
      {content.quiz?.questions.map((q, i) => (
        <div key={i}>
          <p className="font-display text-xl font-semibold text-plum">{q.prompt || "(no question yet)"}</p>
          <ul className="mt-2 grid gap-2">
            {q.options.map((o, j) => (
              <li key={j} className={`flex gap-3 border-2 p-3 ${q.correct.includes(j) ? "border-brand bg-pale" : "border-line"}`}>
                <b>{String.fromCharCode(65 + j)}</b><span className="min-w-0 break-words">{o}</span>{q.correct.includes(j) && <span className="ml-auto text-sm font-semibold">Correct</span>}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {content.assignment && (
        <div className="card">
          <p className="kicker">Assignment</p>
          <p className="mt-2 whitespace-pre-wrap break-words">{content.assignment.instructions || "(no instructions yet)"}</p>
          <p className="mt-2 text-sm">Hand in: {[content.assignment.allowText && "written answer", content.assignment.allowFile && "file"].filter(Boolean).join(" or ") || "nothing chosen yet"}</p>
        </div>
      )}
    </div>
  );
}
