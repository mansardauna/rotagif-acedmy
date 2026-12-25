"use client";
import { useState } from "react";
import { api } from "@/lib/cohort/api";
import { DEMO_DATA, demoDownload } from "@/lib/demo";
import { useCohortApi, type Session } from "@/lib/cohort/learn";
import { when } from "@/lib/cohort/format";
import Icon from "@/components/cohort/Icon";
import PageHead from "@/components/cohort/PageHead";
import { Loading, Notice, Pill } from "@/components/cohort/ui";

const OPENS = 15 * 60 * 1000;

export default function Sessions() {
  const { cohortId, data, error, reload } = useCohortApi<{ timezone: string; sessions: Session[] }>("/sessions");
  const [said, setSaid] = useState<{ id: string; text: string; bad?: boolean } | null>(null);
  if (!data) return <Loading error={error} />;
  const now = Date.now();
  const upcoming = data.sessions.filter((s) => new Date(s.endsAt).getTime() > now);
  const past = data.sessions.filter((s) => new Date(s.endsAt).getTime() <= now).reverse();

  const checkIn = (s: Session) =>
    api(`/learn/${cohortId}/sessions/${s.id}/check-in`, "POST", {})
      .then(() => { setSaid({ id: s.id, text: "Checked in. Your facilitator confirms attendance after the session." }); reload(); })
      .catch((e) => setSaid({ id: s.id, text: e.message, bad: true }));

  const card = (s: Session) => {
    const start = new Date(s.startsAt).getTime();
    const live = s.status === "scheduled" && now >= start - OPENS && now <= new Date(s.endsAt).getTime();
    return (
      <li key={s.id} className="panel grid gap-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-lg">{s.title}</h3>
            <p className="text-sm">{when(s.startsAt, data.timezone)}{s.facilitators.length > 0 && ` · ${s.facilitators.join(", ")}`}</p>
          </div>
          {s.status === "cancelled" ? <Pill state="cancelled" /> : s.attendance && <Pill state={s.attendance.status}>{s.attendance.status === "pending" ? "checked in, waiting" : undefined}</Pill>}
        </div>
        {s.description && <p>{s.description}</p>}
        {s.changes.length > 0 && <Notice>Changed: {s.changes.at(-1)!.note}</Notice>}
        <div className="flex flex-wrap gap-2">
          {live && s.joinUrl && <a href={s.joinUrl} target="_blank" rel="noopener noreferrer" className="btn"><Icon name="play" />Join now</a>}
          {!live && s.joinUrl && start > now && <a href={s.joinUrl} target="_blank" rel="noopener noreferrer" className="btn-quiet">Join link</a>}
          {live && s.attendanceRequired && !s.attendance && <button className="btn-quiet" onClick={() => checkIn(s)}><Icon name="check" />Check in</button>}
          {s.recordingUrl && <a href={s.recordingUrl} target="_blank" rel="noopener noreferrer" className="btn-quiet"><Icon name="play" />Recording</a>}
          {s.materials.map((m) => <a key={m.url} href={m.url} target="_blank" rel="noopener noreferrer" className="btn-quiet">{m.label}</a>)}
        </div>
        {said?.id === s.id && <Notice tone={said.bad ? "error" : "info"}>{said.text}</Notice>}
      </li>
    );
  };

  return (
    <>
      <PageHead title="Live sessions" note={`Times are shown in ${data.timezone.replace("_", " ")} time.`}>
        {DEMO_DATA
          ? <button className="btn-quiet" onClick={() => demoDownload("cohort", `/learn/${cohortId}/sessions.ics`)}><Icon name="calendar" />Add all to my calendar</button>
          : <a href={`/cohort-api/learn/${cohortId}/sessions.ics`} className="btn-quiet" download><Icon name="calendar" />Add all to my calendar</a>}
      </PageHead>
      <div className="page grid gap-8">
        <section><h2 className="text-xl">Coming up</h2>{upcoming.length ? <ul className="mt-3 grid gap-4">{upcoming.map(card)}</ul> : <p className="mt-2">No more sessions are scheduled.</p>}</section>
        {past.length > 0 && <section><h2 className="text-xl">Past sessions</h2><ul className="mt-3 grid gap-4">{past.map(card)}</ul></section>}
      </div>
    </>
  );
}
