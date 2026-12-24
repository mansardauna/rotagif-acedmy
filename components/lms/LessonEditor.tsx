"use client";
import { to } from "@/lib/lms/nav";
import Link from "@/components/lms/Link";
import { useEffect, useState } from "react";
import type { LessonData } from "@/app/academy/manage/lessons/[id]/page";
import { type Content, useAction, youtubeId } from "@/lib/lms/studio";
import { Field, Notice } from "./ui";
import LessonPreview from "./LessonPreview";
import QuizEditor from "./QuizEditor";
import AssignmentEditor from "./AssignmentEditor";
import StatusTag from "./StatusTag";
import RegisterNote from "./RegisterNote";

const complete = (c: Partial<Content>): Content => ({ title: "", youtubeId: null, text: "", transcript: "", resources: [], quiz: null, assignment: null, ...c });

export default function LessonEditor({ lesson, reload }: { lesson: LessonData; reload: () => void }) {
  const [saved] = useState(() => complete(lesson.draft));
  const [content, setContent] = useState(saved);
  const [video, setVideo] = useState(saved.youtubeId ?? "");
  const { write: canWrite, release: canRelease } = lesson.can;
  const [tab, setTab] = useState<"write" | "preview" | "history">(canWrite ? "write" : "preview");
  const { run, problem, busy } = useAction();

  const current: Content = { ...content, youtubeId: youtubeId(video) };
  const dirty = JSON.stringify(current) !== JSON.stringify(saved);
  const set = (patch: Partial<Content>) => setContent((c) => ({ ...c, ...patch }));
  const base = `/author/lessons/${lesson.id}`;
  const courseHref = `/manage/courses/${lesson.courseId}`;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const then = async (path: string, method: string, body: unknown) => { if (await run(path, method, body)) reload(); };
  const unreleased = !lesson.version || lesson.unpublishedChanges;

  return (
    <div className="page">
      <Link href={courseHref} className="link text-sm" onClick={(e) => { if (dirty && !confirm("Leave without saving your changes?")) e.preventDefault(); }}>← Back to course</Link>
      <p className="kicker mt-4">{lesson.moduleTitle}</p>
      <h1 className="title mt-2 break-words">{current.title || "Untitled lesson"}</h1>
      <div className="mt-3"><StatusTag version={lesson.version} changed={lesson.unpublishedChanges} /></div>

      <div className="sticky top-14 z-10 mt-5 flex flex-wrap items-center gap-4 rounded-xl border border-line bg-white px-4 py-3 shadow-sm lg:top-0">
        <div className="mr-auto flex gap-5" role="group" aria-label="View">
          {(["write", "preview", "history"] as const).filter((t) => canWrite || t !== "write").map((t) => (
            <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className="border-b-[3px] border-transparent py-1 font-semibold text-plum aria-pressed:border-brand">{{ write: "Write", preview: "Preview", history: "History" }[t]}</button>
          ))}
        </div>
        {canWrite && <span role="status" className="text-sm">{dirty ? "Unsaved changes" : "All changes saved"}</span>}
        {canWrite && <button type="button" className="btn" disabled={busy || !dirty} onClick={() => then(`${base}/draft`, "PUT", { revision: lesson.revision, content: current })}>Save draft</button>}
        {canRelease && (
          <button type="button" className="btn" disabled={busy || dirty || !unreleased}
            onClick={() => confirm("Release this lesson? Learners will see it straight away.") && then(`${base}/publish`, "POST", { revision: lesson.revision })}>Release to learners →</button>
        )}
      </div>
      {problem && <div className="mt-4"><Notice tone="error">{problem}</Notice></div>}
      {!canRelease && unreleased && <div className="mt-4"><Notice>When the draft is saved and ready, ask a Course Approver to check and release it.</Notice></div>}

      {tab === "write" && (
        <div className="panel mt-5 grid max-w-3xl gap-6">
          <Field label="Lesson title" value={content.title} onChange={(e) => set({ title: e.target.value })} maxLength={150} />
          <Field label="YouTube video (paste the link)" value={video} onChange={(e) => setVideo(e.target.value)} placeholder="https://youtu.be/…" />
          <RegisterNote id={current.youtubeId} />
          <label className="block text-sm font-semibold text-plum">Lesson text
            <textarea className="field text-lg leading-8" rows={10} maxLength={20000} value={content.text} onChange={(e) => set({ text: e.target.value })} />
          </label>
          <label className="block text-sm font-semibold text-plum">Video transcript (for learners who cannot hear or stream it)
            <textarea className="field" rows={5} maxLength={60000} value={content.transcript} onChange={(e) => set({ transcript: e.target.value })} />
          </label>
          <fieldset className="grid gap-3">
            <legend className="kicker">Links and downloads</legend>
            {content.resources.map((r, i) => {
              const update = (patch: Partial<typeof r>) => set({ resources: content.resources.map((x, n) => (n === i ? { ...x, ...patch } : x)) });
              return (
                <div key={i} className="flex flex-wrap items-end gap-3">
                  <div className="min-w-40 flex-1"><Field label="Name" value={r.title} onChange={(e) => update({ title: e.target.value })} /></div>
                  <div className="min-w-56 flex-[2]"><Field label="Link (https://)" type="url" value={r.url} onChange={(e) => update({ url: e.target.value })} /></div>
                  <button type="button" className="size-11 font-semibold text-plum" aria-label={`Remove link ${i + 1}`} onClick={() => set({ resources: content.resources.filter((_, n) => n !== i) })}>✕</button>
                </div>
              );
            })}
            {content.resources.length < 20 && <button type="button" className="btn-quiet justify-self-start" onClick={() => set({ resources: [...content.resources, { title: "", url: "" }] })}>Add a link +</button>}
          </fieldset>
          <QuizEditor quiz={content.quiz} onChange={(quiz) => set({ quiz })} />
          <AssignmentEditor task={content.assignment} onChange={(assignment) => set({ assignment })} />
        </div>
      )}

      {tab === "preview" && <div className="mt-5 rounded-xl bg-pale py-8"><LessonPreview content={current} /></div>}

      {lesson.can.archive && (
        <button type="button" className="link mt-8 block" disabled={busy}
          onClick={async () => { if (confirm("Archive this lesson? Learners will no longer see it. Their records are kept.") && (await run(`${base}/archive`, "POST", {}))) location.assign(to(courseHref)); }}>
          Archive this lesson
        </button>
      )}

      {tab === "history" && (
        <ol className="panel mt-5 max-w-3xl divide-y divide-line !py-1">
          {lesson.versions.map((v) => (
            <li key={v.version} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <span>
                <b className="font-display text-xl text-plum">Version {v.version}</b>{v.version === lesson.version && <span className="ml-2 text-sm font-semibold text-brand-dark">Live now</span>}
                <span className="block text-sm">{v.title} · {v.publishedBy} · {new Date(v.publishedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</span>
              </span>
              {canWrite && <button type="button" className="btn-quiet" disabled={busy}
                onClick={() => confirm(`Replace the current draft with version ${v.version}?`) && then(`${base}/restore`, "POST", { revision: lesson.revision, version: v.version })}>Use as draft</button>}
            </li>
          ))}
          {!lesson.versions.length && <li className="py-6">Nothing has been released yet.</li>}
        </ol>
      )}
    </div>
  );
}
