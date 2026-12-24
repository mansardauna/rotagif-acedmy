"use client";
import Link from "@/components/lms/Link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api, type ApiError } from "@/lib/lms/api";
import { day } from "@/lib/lms/progress-view";
import { useAction } from "@/lib/lms/studio";
import { Field, Loading, Notice } from "@/components/lms/ui";
import PageHead from "@/components/lms/PageHead";
import RegisterForm, { type EntryFields, type EntryStatus, EntryPill, KINDS, VISIBILITY, editableFields } from "@/components/lms/RegisterForm";

type Entry = EntryFields & { id: string; status: EntryStatus; revision: number; updatedAt: string; createdBy: string | null; mine: boolean };
type Use = { lessonId: string; title: string; course: string | null; live: boolean };
type Step = { type: string; note: string | null; by: string | null; at: string };
type Data = { entry: Entry; usedIn: Use[]; history: Step[]; canReview: boolean };

const STEPS: Record<string, string> = { proposed: "Recorded", edited: "Changed", approved: "Approved", retired: "Retired", reopened: "Reopened" };

export default function EntryPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState("");
  const load = useCallback(() => api<Data>(`/register/${id}`).then(setData).catch(setError), [id]);
  useEffect(() => { load(); }, [load]);
  const { run, problem, busy } = useAction();
  if (!data) return <Loading error={error} />;
  const { entry } = data;
  const done = (message: string) => { setNote(message); setEditing(false); load(); };

  async function save(fields: EntryFields) {
    const r = await run<{ status: EntryStatus }>(`/register/${id}`, "PUT", { ...editableFields(fields), revision: entry.revision });
    if (r) done(entry.status === "approved" ? "Saved. Because it changed after approval, it needs approving again." : "Saved.");
  }
  async function act(e: React.FormEvent<HTMLFormElement>, path: string, message: (r: { stillLiveIn?: number }) => string) {
    e.preventDefault();
    const reason = new FormData(e.currentTarget).get("reason");
    const r = await run<{ stillLiveIn?: number }>(`/register/${id}/${path}`, "POST", { revision: entry.revision, ...(reason !== null && { reason }) });
    if (r) done(message(r));
  }
  const live = data.usedIn.filter((u) => u.live).length;

  return (
    <>
      <PageHead title={entry.title} crumbs={[{ href: "/manage/register", label: "Content register" }]}
        note={<>{KINDS[entry.kind]}{entry.programme && ` · ${entry.programme}`} · recorded by {entry.createdBy ?? "unknown"}</>}>
        <EntryPill status={entry.status} />
      </PageHead>
      <div className="page grid max-w-4xl gap-5">
        {note && <Notice>{note}</Notice>}
        {problem && !editing && <Notice tone="error">{problem}</Notice>}
        {editing ? (
          <section className="panel grid gap-3">
            <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">Change entry</h2><button className="btn-quiet" onClick={() => setEditing(false)}>Cancel</button></div>
            {entry.status === "approved" && <Notice>Saving a change sends this back for approval. Lessons already live keep showing it.</Notice>}
            <RegisterForm start={entry} submit={save} busy={busy} problem={problem} label="Save changes" />
          </section>
        ) : (
          <section className="panel grid gap-2 text-sm">
            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[14rem_1fr]">
              {entry.kind === "video" && <>
                <dt className="font-semibold text-plum">YouTube video</dt>
                <dd><a className="link" href={`https://www.youtube.com/watch?v=${entry.youtubeId}`} target="_blank" rel="noreferrer">{entry.youtubeId}</a> · {VISIBILITY[entry.visibility]}</dd>
                <dt className="font-semibold text-plum">Captions and transcript</dt>
                <dd>{entry.captions ? "Captions checked" : "No checked captions"} · {entry.transcriptReady ? "transcript ready" : "no transcript"}</dd>
              </>}
              <dt className="font-semibold text-plum">Original kept at</dt><dd className="break-words">{entry.sourceLocation}</dd>
              <dt className="font-semibold text-plum">Controlled by</dt><dd className="break-words">{entry.owner}</dd>
              <dt className="font-semibold text-plum">Rights</dt><dd className="break-words">{entry.rights}</dd>
              {entry.notes && <><dt className="font-semibold text-plum">Notes</dt><dd className="whitespace-pre-wrap break-words">{entry.notes}</dd></>}
              <dt className="font-semibold text-plum">Last changed</dt><dd>{day(entry.updatedAt)}</dd>
            </dl>
            {entry.status !== "retired" && <button className="btn-quiet mt-2 justify-self-start" onClick={() => setEditing(true)}>Change entry</button>}
          </section>
        )}

        {entry.kind === "video" && (
          <section className="panel">
            <h2 className="text-lg font-semibold">Used in lessons</h2>
            {!data.usedIn.length ? <p className="mt-2 text-sm">No lesson uses this video.</p> : (
              <ul className="mt-2 divide-y divide-line text-sm">
                {data.usedIn.map((u) => (
                  <li key={u.lessonId} className="py-2"><Link className="link" href={`/manage/lessons/${u.lessonId}`}>{u.title}</Link>{u.course && ` · ${u.course}`} · {u.live ? "live for learners" : "draft only"}</li>
                ))}
              </ul>
            )}
          </section>
        )}

        {data.canReview && entry.status === "proposed" && (
          <form onSubmit={(e) => act(e, "approve", () => "Approved. Lessons using it can now be released.")} className="panel grid gap-3">
            <h2 className="text-lg font-semibold">Approve</h2>
            <p className="text-sm">Check the rights, where the original is kept and, for a video, its visibility, captions or transcript, advertising and child safety settings.</p>
            <button className="btn justify-self-start" disabled={busy}>Approve for use</button>
          </form>
        )}
        {data.canReview && entry.status !== "retired" && (
          <form onSubmit={(e) => act(e, "retire", (r) => `Retired. ${r.stillLiveIn ? `${r.stillLiveIn} live lesson${r.stillLiveIn === 1 ? " still shows" : "s still show"} it until changed.` : ""}`)} className="panel grid gap-3">
            <h2 className="text-lg font-semibold">Retire</h2>
            <p className="text-sm">Stops new releases using it.{live > 0 && ` ${live} live lesson${live === 1 ? " keeps" : "s keep"} showing it until changed.`}</p>
            <Field label="Reason (kept on the record)" name="reason" minLength={3} maxLength={500} required />
            <button className="btn-quiet justify-self-start" disabled={busy}>Retire</button>
          </form>
        )}
        {data.canReview && entry.status === "retired" && (
          <form onSubmit={(e) => act(e, "reopen", () => "Reopened. It needs approving again.")} className="panel grid gap-3">
            <h2 className="text-lg font-semibold">Reopen</h2>
            <Field label="Reason (kept on the record)" name="reason" minLength={3} maxLength={500} required />
            <button className="btn-quiet justify-self-start" disabled={busy}>Reopen</button>
          </form>
        )}
        {!data.canReview && entry.status === "proposed" && <Notice>{entry.mine ? "A Course Approver other than you approves this entry." : "A Course Approver approves this entry."}</Notice>}

        <section className="panel">
          <h2 className="text-lg font-semibold">History</h2>
          <ol className="mt-2 divide-y divide-line">
            {data.history.map((h, i) => (
              <li key={i} className="py-3 text-sm">
                <p className="font-semibold text-plum">{STEPS[h.type] ?? h.type}</p>
                <p>{day(h.at)}{h.by ? ` · by ${h.by}` : ""}</p>
                {h.note && <p className="break-words">{h.note}</p>}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
