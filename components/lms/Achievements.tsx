"use client";
import { useApi } from "@/lib/lms/api";

type Badge = { id: string; title: string; about: string; earned: boolean; progress: string | null };
type Data = {
  streak: { current: number; longest: number; thisWeek: boolean; recent: { week: string; active: boolean }[] };
  badges: Badge[];
};

const weekLabel = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, { day: "numeric", month: "short", timeZone: "UTC" });
// The pathway stages wear their own colours; the rest share the academy pink.
const TONES: Record<string, [string, string]> = {
  "stage-ignite": ["#f59e0b", "#fef3c7"], "stage-blossom": ["#d62d88", "#fde7f2"],
  "stage-blaze": ["#e4572e", "#fde4dc"], "stage-ascend": ["#6d28d9", "#ede9fe"],
};

// Worked out by the server from what the learner actually did, so it cannot be set from the browser.
export default function Achievements() {
  const { data } = useApi<Data>("/learn/achievements");
  if (!data) return null;
  const { streak, badges } = data;
  const earned = badges.filter((b) => b.earned).length;
  return (
    <section aria-labelledby="wins" data-tour="badges">
      <h2 id="wins" className="mb-4 font-sans text-[0.95rem] !font-semibold">Streak and badges</h2>
      <div className="grid gap-4 md:grid-cols-[16rem_minmax(0,1fr)]">
        <div className="card grid content-start gap-4">
          <div className="flex items-center gap-3">
            <Flame lit={streak.current > 0} />
            <div>
              <p className="text-3xl font-semibold leading-none text-plum">{streak.current} <span className="text-base font-medium">week{streak.current === 1 ? "" : "s"}</span></p>
              <p className="mt-1 text-[0.8rem] text-ink/75">Weekly learning streak</p>
            </div>
          </div>
          <ol className="grid grid-cols-8 gap-1.5" aria-label="The last eight weeks">
            {streak.recent.map((w, i) => (
              <li key={w.week} title={`Week of ${weekLabel(w.week)}: ${w.active ? "learned" : "no learning"}`} className={`h-7 rounded-md ${w.active ? "bg-brand" : i === 7 ? "border-2 border-dashed border-brand/40" : "bg-line"}`}>
                <span className="sr-only">Week of {weekLabel(w.week)}: {w.active ? "learned" : "no learning"}</span>
              </li>
            ))}
          </ol>
          <p className="text-[0.8rem] text-ink/80">
            {streak.thisWeek ? "You have learned this week. Come back next week to keep it going." : streak.current ? "Do one lesson this week to keep your streak." : "Do one lesson this week to start a streak."}
            {streak.longest > 1 && <> Best so far: {streak.longest} weeks.</>}
          </p>
        </div>
        <div className="card">
          <p className="mb-4 text-[0.8rem] text-ink/75">{earned} of {badges.length} badges earned</p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
            {badges.map((b) => (
              <li key={b.id} className={`grid justify-items-center gap-1.5 rounded-xl border p-3 text-center ${b.earned ? "border-brand/30 bg-blush/60" : "border-line bg-white"}`}>
                <Medal id={b.id} earned={b.earned} />
                <p className={`text-[0.82rem] font-semibold leading-tight ${b.earned ? "text-plum" : "text-ink/70"}`}>{b.title}</p>
                <p className="text-[0.72rem] leading-snug text-ink/70">{b.about}</p>
                <p className={`text-[0.7rem] font-semibold ${b.earned ? "text-brand-dark" : "text-ink/60"}`}>{b.earned ? "Earned ✓" : b.progress}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Flame({ lit }: { lit: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 48" className="h-12 w-10 shrink-0">
      <path d="M20 2c2 9 14 14 14 28a14 14 0 0 1-28 0c0-7 4-11 7-14 0 5 2 8 5 9-2-8 0-16 2-23Z" fill={lit ? "#d62d88" : "#e7dde3"} />
      <path d="M20 26c1 4 7 6 7 12a7 7 0 0 1-14 0c0-4 3-6 4-8 0 2 1 3 2 3-1-3 0-5 1-7Z" fill={lit ? "#fbbf24" : "#f4eef1"} />
    </svg>
  );
}

const GLYPHS: Record<string, React.ReactNode> = {
  "first-lesson": <path d="M-6 0l4 4 8-9" fill="none" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />,
  "five-lessons": <path d="M-7-5h14M-7 0h14M-7 5h9" fill="none" strokeWidth="2.4" strokeLinecap="round" />,
  "first-quiz": <path d="M0-8l2.4 5 5.5.7-4 3.8 1 5.5L0 4.4-4.9 7l1-5.5-4-3.8 5.5-.7Z" strokeWidth="0" />,
  "streak-3": <path d="M0-9c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 4-1-3 0-6 1-9Z" strokeWidth="0" />,
  "streak-8": <path d="M-3-9l-4 10h6l-2 8 9-12h-6l3-6Z" strokeWidth="0" />,
  "first-certificate": <path d="M-7-6h14v9h-14ZM-4 3l-1 6 5-2 5 2-1-6" fill="none" strokeWidth="2" strokeLinejoin="round" />,
};

function Medal({ id, earned }: { id: string; earned: boolean }) {
  const [main, soft] = TONES[id] ?? ["#d62d88", "#fde7f2"];
  const ink = earned ? main : "#b9aab3";
  const glyph = GLYPHS[id] ?? <text y="5" textAnchor="middle" fontSize="13" fontWeight="700" strokeWidth="0">{id.replace("stage-", "")[0].toUpperCase()}</text>;
  return (
    <svg aria-hidden="true" viewBox="-24 -26 48 52" className={`size-14 ${earned ? "" : "opacity-80 grayscale"}`}>
      <path d="M-10 8l-6 16 6-3 4 5 5-14M10 8l6 16-6-3-4 5-5-14" fill={earned ? main : "#d8cdd3"} opacity="0.85" />
      <circle r="17" fill={earned ? soft : "#f4eef1"} stroke={ink} strokeWidth="2.5" />
      <circle r="12.5" fill="none" stroke={ink} strokeOpacity="0.35" strokeWidth="1" strokeDasharray="2 2" />
      <g fill={ink} stroke={ink}>{glyph}</g>
    </svg>
  );
}
