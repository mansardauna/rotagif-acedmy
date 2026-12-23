export type Material = { text: string; transcript: string; resources: { title: string; url: string }[] };

// The written part of a lesson. Learners and the author preview share it, so they match.
export default function LessonMaterial({ content }: { content: Material }) {
  return (
    <>
      <div className="whitespace-pre-wrap break-words text-lg leading-8">{content.text}</div>
      {content.transcript && (
        <details className="card">
          <summary className="font-semibold text-plum">Video transcript</summary>
          <p className="mt-2 whitespace-pre-wrap">{content.transcript}</p>
        </details>
      )}
      {content.resources.length > 0 && (
        <ul className="grid gap-2">
          {content.resources.map((r, i) => <li key={i}><a href={r.url} target="_blank" rel="noreferrer" className="link">{r.title}</a></li>)}
        </ul>
      )}
    </>
  );
}
