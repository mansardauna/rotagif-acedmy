"use client";
import { useState } from "react";
import { youtubeId } from "@/lib/lms/studio";
import { Field, Notice } from "./ui";

export type Kind = "video" | "guide" | "file";
export type Visibility = "public" | "unlisted" | "private" | "not_applicable";
export type EntryFields = {
  kind: Kind; title: string; programme: string; youtubeId: string | null; visibility: Visibility; captions: boolean; transcriptReady: boolean;
  sourceLocation: string; owner: string; rights: string; notes: string;
};

export type EntryStatus = "proposed" | "approved" | "retired";
const STATUS: Record<EntryStatus, [string, string]> = {
  proposed: ["Waiting for approval", "bg-amber-200 text-plum"],
  approved: ["Approved", "bg-pale text-plum"],
  retired: ["Retired", "border border-dashed border-ink/50"],
};
export const EntryPill = ({ status }: { status: EntryStatus }) => (
  <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS[status][1]}`}>{STATUS[status][0]}</span>
);

export const KINDS: Record<Kind, string> = { video: "YouTube video", guide: "Guide", file: "Other file" };
export const VISIBILITY: Record<Visibility, string> = { public: "Public", unlisted: "Unlisted", private: "Private", not_applicable: "Not a video" };

// The server refuses fields it does not know, so only the editable fields are ever sent back.
// A saved entry also carries id, status, revision and so on: never pass it on whole.
export const editableFields = (e: EntryFields): EntryFields => ({
  kind: e.kind, title: e.title, programme: e.programme, youtubeId: e.youtubeId, visibility: e.visibility, captions: e.captions, transcriptReady: e.transcriptReady,
  sourceLocation: e.sourceLocation, owner: e.owner, rights: e.rights, notes: e.notes,
});

const blank: EntryFields = { kind: "video", title: "", programme: "", youtubeId: null, visibility: "unlisted", captions: false, transcriptReady: false, sourceLocation: "", owner: "", rights: "", notes: "" };

// One form for recording and changing an entry. The parent sends it and shows the outcome.
export default function RegisterForm({ start, submit, busy, problem, label }: {
  start?: Partial<EntryFields>; submit: (fields: EntryFields) => void; busy: boolean; problem: string; label: string;
}) {
  const [f, setF] = useState<EntryFields>({ ...blank, ...(start && editableFields({ ...blank, ...start })) });
  const [video, setVideo] = useState(start?.youtubeId ?? "");
  const set = (change: Partial<EntryFields>) => setF((v) => ({ ...v, ...change }));
  const isVideo = f.kind === "video";
  const box = "mt-1 size-5 shrink-0 accent-[#d62d88]";

  return (
    <form className="grid gap-3" onSubmit={(e) => {
      e.preventDefault();
      submit({ ...editableFields(f), youtubeId: isVideo ? youtubeId(video) : null, visibility: isVideo ? f.visibility : "not_applicable" });
    }}>
      {problem && <Notice tone="error">{problem}</Notice>}
      <label className="text-sm font-semibold text-plum">Type
        <select className="field" value={f.kind} onChange={(e) => set({ kind: e.target.value as Kind, visibility: e.target.value === "video" ? "unlisted" : "not_applicable" })}>
          {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <Field label="Title" value={f.title} onChange={(e) => set({ title: e.target.value })} required minLength={2} maxLength={200} />
      <Field label="Programme (for example Ignite, Blossom, Blaze)" value={f.programme} onChange={(e) => set({ programme: e.target.value })} maxLength={100} />
      {isVideo && (
        <>
          <Field label="YouTube video (paste the link)" value={video} onChange={(e) => setVideo(e.target.value)} required placeholder="https://youtu.be/…" />
          <label className="text-sm font-semibold text-plum">Visibility on YouTube
            <select className="field" value={f.visibility} onChange={(e) => set({ visibility: e.target.value as Visibility })}>
              {(["public", "unlisted", "private"] as const).map((v) => <option key={v} value={v}>{VISIBILITY[v]}</option>)}
            </select>
          </label>
          <p className="-mt-1 text-sm">Unlisted does not mean private: anyone with the link can watch it.</p>
          <label className="flex items-start gap-3 text-sm"><input type="checkbox" className={box} checked={f.captions} onChange={(e) => set({ captions: e.target.checked })} /><span><b className="text-plum">Has checked captions</b></span></label>
          <label className="flex items-start gap-3 text-sm"><input type="checkbox" className={box} checked={f.transcriptReady} onChange={(e) => set({ transcriptReady: e.target.checked })} /><span><b className="text-plum">Has a transcript</b> for the lesson page</span></label>
        </>
      )}
      <Field label={isVideo ? "Where the original video file is kept, outside YouTube" : "Where the approved master is kept"} value={f.sourceLocation} onChange={(e) => set({ sourceLocation: e.target.value })} required minLength={2} maxLength={500} placeholder="For example: SharePoint › Curriculum › Ignite › Originals" />
      <Field label={isVideo ? "Who controls the YouTube channel and this file" : "Who controls it"} value={f.owner} onChange={(e) => set({ owner: e.target.value })} required minLength={2} maxLength={200} />
      <Field label="Rights: who owns it, or what permission ROTAGI has" value={f.rights} onChange={(e) => set({ rights: e.target.value })} required minLength={2} maxLength={500} />
      <label className="text-sm font-semibold text-plum">Notes
        <textarea className="field" rows={3} maxLength={2000} value={f.notes} onChange={(e) => set({ notes: e.target.value })} />
      </label>
      <button className="btn justify-self-start" disabled={busy}>{label}</button>
    </form>
  );
}
