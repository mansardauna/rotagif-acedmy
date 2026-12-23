export type Material = { text: string; transcript: string; resources: { title: string; url: string }[] };

const isAudio = (url: string) => /\.(mp3|m4a|aac|ogg|oga|opus|wav)(\?|#|$)/i.test(url);

// The written part of a lesson. Learners and the author preview share it, so they match.
// Audio files listed as resources play right here, a light way to follow a lesson on a slow connection.
export default function LessonMaterial({ content, transcriptOpen = false }: { content: Material; transcriptOpen?: boolean }) {
  const audio = content.resources.filter((r) => isAudio(r.url));
  const links = content.resources.filter((r) => !isAudio(r.url));
  return (
    <>
      <div className="whitespace-pre-wrap break-words text-lg leading-8">{content.text}</div>
      {content.transcript && (
        <details className="card" open={transcriptOpen || undefined}>
          <summary className="font-semibold text-plum">Video transcript</summary>
          <p className="mt-2 whitespace-pre-wrap">{content.transcript}</p>
        </details>
      )}
      {audio.map((r, i) => (
        <figure key={i} className="card grid gap-2">
          <figcaption className="font-semibold text-plum">Listen: {r.title}</figcaption>
          {/* preload="none": nothing downloads until the learner presses play */}
          <audio controls preload="none" src={r.url} className="w-full" />
        </figure>
      ))}
      {links.length > 0 && (
        <ul className="grid gap-2">
          {links.map((r, i) => <li key={i}><a href={r.url} target="_blank" rel="noreferrer" className="link">{r.title}</a></li>)}
        </ul>
      )}
    </>
  );
}
