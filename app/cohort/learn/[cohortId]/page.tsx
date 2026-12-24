"use client";
import Link from "@/components/cohort/Link";
import { useCohortApi, type Figures, type Session } from "@/lib/cohort/learn";
import { day, when } from "@/lib/cohort/format";
import Icon from "@/components/cohort/Icon";
import { Loading, Notice, Pill, Stat } from "@/components/cohort/ui";
import { useEffect, useState } from "react";
import GetReady from "@/components/cohort/GetReady";
import { useViewer } from "@/components/cohort/Shell";
import { tourSeen } from "@/components/lms/Tour";
import { TOUR_DONE, tourWho } from "@/components/cohort/tour";

type Overview = {
  firstName: string;
  cohort: { id: string; name: string; programme: string; summary: string; startsOn: string; endsOn: string; timezone: string };
  nextSession: Session | null;
  nextAction: { label: string; href: string };
  ready: { key: string; label: string; done: boolean; href?: string }[];
  notices: { id: string; title: string; body: string; urgent: boolean; publishedAt: string }[];
  progress: { overall: number; attendance: Figures; tasks: { required: number; accepted: number; overdue: number }; project: string };
  missedUnexplained: number;
  feedback: { task: string; taskId: string; outcome: string; text: string; at: string }[];
};

// The overview answers: what is next, what must I do, how am I doing, did I miss anything, where is help.
export default function Overview() {
  const { cohortId, data, error } = useCohortApi<Overview>("/overview");
  const viewer = useViewer();
  const [readyOpen, setReadyOpen] = useState(false);
  const left = data?.ready.filter((r) => !r.done).length ?? 0;
  // Opens by itself while steps are left: once per browser session, and never on top of the first-visit tour.
  useEffect(() => {
    if (!viewer || left === 0) return;
    const key = `cohort-ready-shown:${cohortId}`;
    const show = () => { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "1"); setReadyOpen(true); };
    const t = tourSeen(tourWho(viewer, "learner")) ? setTimeout(show, 600) : undefined;
    window.addEventListener(TOUR_DONE, show);
    return () => { clearTimeout(t); window.removeEventListener(TOUR_DONE, show); };
  }, [viewer, left, cohortId]);
  if (!data) return <Loading error={error} />;
  const { cohort, nextSession: next, progress } = data;
  const readyLeft = data.ready.filter((r) => !r.done);
  const tz = cohort.timezone;
  return (
    <div className="page grid gap-6">
      <header>
        <p className="kicker">{cohort.programme}</p>
        <h1 className="title">Hello, {data.firstName}</h1>
        <p className="mt-1 text-sm">{cohort.name} · {day(cohort.startsOn, tz)} to {day(cohort.endsOn, tz)}</p>
      </header>

      {data.notices.filter((n) => n.urgent).map((n) => <Notice key={n.id} tone="error"><b>{n.title}.</b> {n.body}</Notice>)}

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <section className="rounded-2xl bg-brand p-6 text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-pale">Your next step</p>
          <p className="mt-2 font-display text-2xl">{data.nextAction.label}</p>
          <Link href={data.nextAction.href} className="btn mt-5">Go <span aria-hidden="true">→</span></Link>
        </section>

        <section className="panel grid content-start gap-2">
          <p className="kicker">Next live session</p>
          {next ? (
            <>
              <h2 className="text-xl">{next.title}</h2>
              <p className="text-sm">{when(next.startsAt, tz)}{next.facilitators.length > 0 && ` · with ${next.facilitators.join(", ")}`}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {next.joinUrl && <a href={next.joinUrl} className="btn-quiet" target="_blank" rel="noopener noreferrer"><Icon name="play" />Join link</a>}
                <Link href={`/learn/${cohortId}/sessions`} className="btn-quiet">All sessions</Link>
              </div>
            </>
          ) : <p>No more sessions are scheduled.</p>}
        </section>
      </div>

      {readyLeft.length > 0 && (
        <button type="button" onClick={() => setReadyOpen(true)} className="panel flex w-full flex-wrap items-center gap-4 text-left hover:border-brand/40">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-pale text-brand-dark"><Icon name="rocket" size={20} /></span>
          <span className="min-w-0 flex-1">
            <b className="block font-semibold text-plum">Get ready: {data.ready.length - readyLeft.length} of {data.ready.length} done</b>
            <span className="mt-1.5 block h-1.5 max-w-xs rounded-full bg-pale"><span className="block h-1.5 rounded-full bg-brand" style={{ width: `${((data.ready.length - readyLeft.length) / data.ready.length) * 100}%` }} /></span>
          </span>
          <span className="btn-quiet !min-h-9 !py-1 text-sm">Continue →</span>
        </button>
      )}
      <GetReady cohort={cohort.name} steps={data.ready} open={readyOpen} onClose={() => setReadyOpen(false)} />

      <section aria-labelledby="how" className="grid gap-4">
        <h2 id="how" className="text-xl">How you are doing</h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Stat label="Overall" value={`${progress.overall}%`} note={<Link href={`/learn/${cohortId}/progress`} className="link">How this is worked out</Link>} />
          <Stat label="Attendance" value={progress.attendance.rate == null ? "—" : `${progress.attendance.rate}%`} note={`${progress.attendance.attended} of ${progress.attendance.denominator} confirmed sessions`} />
          <Stat label="Tasks accepted" value={`${progress.tasks.accepted}/${progress.tasks.required}`} note={progress.tasks.overdue ? `${progress.tasks.overdue} overdue` : "Nothing overdue"} />
          <Stat label="Project" value={<Pill state={progress.project} />} />
        </div>
      </section>

      {data.missedUnexplained > 0 && (
        <Notice>You were marked absent from {data.missedUnexplained} session{data.missedUnexplained > 1 ? "s" : ""}. Watch the recording on the <Link href={`/learn/${cohortId}/sessions`} className="link">sessions page</Link>, or <Link href={`/learn/${cohortId}/attendance`} className="link">explain an absence</Link>.</Notice>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="panel">
          <h2 className="text-xl">Announcements</h2>
          {data.notices.length === 0 ? <p className="mt-2">Nothing yet.</p> : (
            <ul className="mt-3 grid gap-4">
              {data.notices.map((n) => <li key={n.id}><p className="font-semibold text-plum">{n.title}</p><p className="text-xs">{day(n.publishedAt, tz)}</p><p className="mt-1 whitespace-pre-line">{n.body}</p></li>)}
            </ul>
          )}
        </section>
        <section className="panel">
          <h2 className="text-xl">Latest feedback</h2>
          {data.feedback.length === 0 ? <p className="mt-2">Feedback on your tasks will show here.</p> : (
            <ul className="mt-3 grid gap-4">
              {data.feedback.map((f) => (
                <li key={f.taskId + f.at}>
                  <Link href={`/learn/${cohortId}/tasks/${f.taskId}`} className="font-semibold text-plum hover:underline">{f.task}</Link> <Pill state={f.outcome} />
                  <p className="mt-1">{f.text}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
