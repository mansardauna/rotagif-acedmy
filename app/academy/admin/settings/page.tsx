"use client";
import Link from "@/components/lms/Link";
import { useState } from "react";
import { api, useApi } from "@/lib/lms/api";
import { youtubeId } from "@/lib/lms/studio";
import { Field, Loading, Notice } from "@/components/lms/ui";
import PageHead from "@/components/lms/PageHead";
import { type Welcome, WelcomePlayer } from "@/components/lms/WelcomeVideo";

// Academy settings: for now, the welcome video shown on the academy landing page and at the start of the tour.
export default function Settings() {
  const { data, error, reload } = useApi<{ welcomeVideo: Welcome | null }>("/settings");
  return (
    <>
      <PageHead title="Academy settings" note="Things every visitor and learner sees. Each change is recorded in the audit log." />
      <div className="page grid max-w-3xl gap-6">
        {!data ? <Loading error={error} /> : <WelcomeForm key={data.welcomeVideo?.youtubeId ?? "none"} current={data.welcomeVideo} onSaved={reload} />}
      </div>
    </>
  );
}

function WelcomeForm({ current, onSaved }: { current: Welcome | null; onSaved: () => void }) {
  const [link, setLink] = useState(current ? `https://youtu.be/${current.youtubeId}` : "");
  const [title, setTitle] = useState(current?.title ?? "Welcome to ROTAGI Academy");
  const [note, setNote] = useState<{ text: string; tone: "info" | "error" } | null>(null);
  const [busy, setBusy] = useState(false);
  const id = youtubeId(link);
  const valid = Boolean(id && /^[A-Za-z0-9_-]{11}$/.test(id));

  async function save(remove = false) {
    setBusy(true); setNote(null);
    try {
      await api("/settings/welcome-video", "PUT", remove ? { youtubeId: null } : { youtubeId: id, title });
      setNote({ text: remove ? "The welcome video has been removed." : "Saved. The video now shows on the academy landing page and at the start of the tour.", tone: "info" });
      onSaved();
    } catch (e) { setNote({ text: (e as Error).message, tone: "error" }); }
    setBusy(false);
  }

  return (
    <section className="grid gap-5 rounded-xl border border-line p-5 sm:p-6">
      <div>
        <h2 className="text-xl">Welcome video</h2>
        <p className="mt-1 text-[0.88rem]">A short video (60–90 seconds is best) on how the academy works: joining a course, watching, the quiz and getting a certificate. It shows on the academy landing page and as the first step of the tour for new learners. Until you set one here, the academy shows its own two-minute onboarding video.</p>
      </div>
      <Notice>Like lesson videos, it must be recorded and approved in the <Link href="/manage/register" className="link">content register</Link> first, with captions or a transcript. If its register entry is retired, it stops showing.</Notice>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="YouTube video (paste the link)" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://youtu.be/…" required />
        <Field label="Title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
        {valid && <WelcomePlayer video={{ youtubeId: id!, title }} />}
        {link && !valid && <p className="text-[0.85rem] text-brand-dark">That does not look like a YouTube link.</p>}
        <div className="flex flex-wrap gap-3">
          <button className="btn" disabled={busy || !valid}>Save welcome video</button>
          {current && <button type="button" className="btn-quiet" disabled={busy} onClick={() => save(true)}>Remove it</button>}
        </div>
      </form>
    </section>
  );
}
