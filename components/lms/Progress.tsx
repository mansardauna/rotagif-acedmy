export default function Progress({ done, total }: { done: number; total: number }) {
  const percent = total ? Math.round((done / total) * 100) : 0;
  return (
    <div>
      <div className="h-1.5 overflow-hidden rounded-full bg-mist ring-1 ring-inset ring-line" role="progressbar" aria-label="Course progress" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-brand" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-1.5 flex justify-between text-xs text-ink/80"><span>{done} of {total} lessons</span><b className="font-semibold text-plum">{percent}%</b></p>
    </div>
  );
}

// A large progress ring for the "continue your journey" card.
export function ProgressRing({ done, total, size = 168 }: { done: number; total: number; size?: number }) {
  const percent = total ? Math.round((done / total) * 100) : 0;
  const r = 42;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${percent}% complete`}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-line)" strokeWidth="7" />
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-brand)" strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - percent / 100)} />
      </svg>
      <span className="font-display text-plum" style={{ fontSize: size / 4.6 }} aria-hidden="true">{percent}%</span>
    </div>
  );
}
