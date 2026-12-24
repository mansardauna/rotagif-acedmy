"use client";
import { useState } from "react";
import { DEMO_DATA, demoDownload } from "@/lib/demo";
import type { Task } from "@/lib/lms/studio";
import { useAction } from "@/lib/lms/studio";
import { fileSize, type WorkStatus } from "@/lib/lms/work";
import { Notice } from "./ui";
import WorkPill from "./WorkPill";

export type Submission = { id: string; number: number; status: WorkStatus; text: string; file: { name: string; size: number } | null; feedback: string | null; sentAt: string };

const MAX = 5 * 1024 * 1024;
const asBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
const when = (value: string) => new Date(value).toLocaleDateString("en-GB", { dateStyle: "medium" });

export default function Assignment({ lessonId, task, submissions, accepted, onDone }: { lessonId: string; task: Task; submissions: Submission[]; accepted: boolean; onDone: () => void }) {
  const last = submissions.at(-1);
  // Work sent back starts from what was written before, so nothing has to be retyped.
  const [text, setText] = useState(last?.status === "returned" ? last.text : "");
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const { run, problem, busy } = useAction();
  const waiting = last?.status === "submitted";

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setNote("");
    if (file && file.size > MAX) return setNote("That file is larger than 5 MB.");
    if (!file && !text.trim()) return setNote("Add your work before sending it.");
    const upload = file ? { name: file.name, data: await asBase64(file) } : null;
    if (await run(`/learn/lessons/${lessonId}/assignment`, "POST", { text, file: upload })) onDone();
  }

  return (
    <section className="grid gap-4 border-t-2 border-line pt-6" aria-labelledby="assignment">
      <p className="kicker">Your assignment</p>
      <h2 id="assignment" className="sr-only">Assignment</h2>
      <p className="whitespace-pre-wrap break-words">{task.instructions}</p>

      {submissions.length > 0 && (
        <ol className="grid gap-3">
          {submissions.map((s) => (
            <li key={s.id} className="card grid gap-2">
              <p className="flex flex-wrap items-center justify-between gap-2"><b className="text-plum">Sent {when(s.sentAt)}</b><WorkPill status={s.status} /></p>
              {s.text && <p className="whitespace-pre-wrap break-words text-sm">{s.text}</p>}
              {s.file && <a className="link justify-self-start break-all text-sm" href={`/lms-api/learn/submissions/${s.id}/file`} onClick={DEMO_DATA ? (e) => { e.preventDefault(); demoDownload("lms", `/learn/submissions/${s.id}/file`); } : undefined}>{s.file.name} ({fileSize(s.file.size)})</a>}
              {s.feedback && <p className="whitespace-pre-wrap break-words rounded-lg bg-white p-3"><b className="block text-sm text-plum">Instructor&apos;s feedback</b>{s.feedback}</p>}
            </li>
          ))}
        </ol>
      )}

      {accepted ? <Notice>Your instructor accepted your work.</Notice>
        : waiting ? <Notice>Your work has been sent. This lesson completes when your instructor accepts it.</Notice>
        : (
          <form onSubmit={send} className="grid gap-4">
            {(note || problem) && <Notice tone="error">{note || problem}</Notice>}
            {task.allowText && (
              <label className="block text-sm font-semibold text-plum">Your answer
                <textarea className="field" rows={7} maxLength={10000} value={text} onChange={(e) => setText(e.target.value)} />
              </label>
            )}
            {task.allowFile && (
              <label className="block text-sm font-semibold text-plum">Attach a file (PDF, JPG or PNG, up to 5 MB)
                <input type="file" className="field" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              </label>
            )}
            <p className="text-sm">Do not include phone numbers, home addresses or passwords.</p>
            <button className="btn justify-self-start" disabled={busy}>{last ? "Send again" : "Send to your instructor"} →</button>
          </form>
        )}
    </section>
  );
}
