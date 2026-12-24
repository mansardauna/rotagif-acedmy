"use client";
import Link from "@/components/lms/Link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { DEMO_DATA, demoDownload } from "@/lib/demo";
import { useApi } from "@/lib/lms/api";
import { day } from "@/lib/lms/progress-view";
import { useAction } from "@/lib/lms/studio";
import { fileSize, type WorkStatus } from "@/lib/lms/work";
import { Loading, Notice } from "@/components/lms/ui";
import PageHead from "@/components/lms/PageHead";
import WorkPill from "@/components/lms/WorkPill";

type Data = {
  id: string; course: { id: string; title: string }; learner: string; lesson: string; instructions: string; number: number; status: WorkStatus;
  text: string; file: { name: string; size: number } | null; feedback: string | null; sentAt: string; reviewedAt: string | null; reviewedBy: string | null;
  earlier: { id: string; number: number; status: WorkStatus; feedback: string | null; sentAt: string }[];
};

export default function Review() {
  const { id } = useParams<{ id: string }>();
  const { data, error, reload } = useApi<Data>(`/author/submissions/${id}`);
  const [feedback, setFeedback] = useState("");
  const [note, setNote] = useState("");
  const { run, problem, busy } = useAction();
  if (!data) return <Loading error={error} />;

  async function decide(decision: "accept" | "return") {
    setNote("");
    if (decision === "return" && feedback.trim().length < 3) return setNote("Say what the learner should change.");
    if (decision === "accept" && !confirm("Accept this work? This cannot be undone.")) return;
    if (await run(`/author/submissions/${id}/review`, "POST", { decision, feedback })) reload();
  }

  return (
    <>
      <PageHead title={data.lesson} crumbs={[{ href: "/manage/submissions", label: "Assignments to review" }]} note={`${data.learner} · ${data.course.title} · sent ${day(data.sentAt)}`}>
        <WorkPill status={data.status} />
      </PageHead>
      <div className="page grid max-w-4xl gap-5">
        <section className="panel grid gap-2">
          <h2 className="kicker">The task</h2>
          <p className="whitespace-pre-wrap break-words">{data.instructions}</p>
        </section>
        <section className="panel grid gap-3">
          <h2 className="text-lg font-semibold">Learner&apos;s work{data.number > 1 ? ` (attempt ${data.number})` : ""}</h2>
          {data.text && <p className="whitespace-pre-wrap break-words">{data.text}</p>}
          {data.file && (
            <>
              <a className="btn-quiet justify-self-start break-all" href={`/lms-api/author/submissions/${data.id}/file`} onClick={DEMO_DATA ? (e) => { e.preventDefault(); demoDownload("lms", `/author/submissions/${data.id}/file`); } : undefined}>Download {data.file.name} ({fileSize(data.file.size)})</a>
              <p className="text-sm">Files are not yet scanned for viruses. Open only what you expect.</p>
            </>
          )}
        </section>
        {data.status === "submitted" ? (
          <section className="panel grid gap-4">
            {(note || problem) && <Notice tone="error">{note || problem}</Notice>}
            <label className="block text-sm font-semibold text-plum">Feedback for the learner
              <textarea className="field" rows={5} maxLength={4000} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
            </label>
            <div className="flex flex-wrap gap-3">
              <button className="btn" disabled={busy} onClick={() => decide("accept")}>Accept work</button>
              <button className="btn-quiet" disabled={busy} onClick={() => decide("return")}>Send back for changes</button>
            </div>
          </section>
        ) : (
          <section className="panel grid gap-2">
            <p className="text-sm">Reviewed by {data.reviewedBy ?? "unknown"} on {day(data.reviewedAt)}.</p>
            {data.feedback && <p className="whitespace-pre-wrap break-words">{data.feedback}</p>}
            <Link href="/manage/submissions" className="link justify-self-start">Back to the list</Link>
          </section>
        )}
        {data.earlier.length > 0 && (
          <section className="panel">
            <h2 className="text-lg font-semibold">Earlier attempts</h2>
            <ul className="mt-2 divide-y divide-line">
              {data.earlier.map((s) => (
                <li key={s.id} className="py-3">
                  <Link href={`/manage/submissions/${s.id}`} className="link">Attempt {s.number}, {day(s.sentAt)}</Link>
                  {s.feedback && <p className="mt-1 whitespace-pre-wrap break-words text-sm">{s.feedback}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
