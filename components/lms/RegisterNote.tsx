"use client";
import Link from "@/components/lms/Link";
import { useEffect, useState } from "react";
import { api } from "@/lib/lms/api";

type Entry = { id: string; title: string; status: "proposed" | "approved" | "retired" } | null;

// Beside the video field: whether this video is approved in the content register, since release depends on it.
export default function RegisterNote({ id }: { id: string | null }) {
  const [entry, setEntry] = useState<Entry | undefined>(undefined);
  useEffect(() => {
    setEntry(undefined);
    if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id)) return;
    const timer = setTimeout(() => api<{ entry: Entry }>(`/register/video/${id}`).then((r) => setEntry(r.entry)).catch(() => setEntry(undefined)), 400);
    return () => clearTimeout(timer);
  }, [id]);
  if (!id || entry === undefined) return null;
  const text = !entry ? "Not in the content register yet. It must be recorded and approved before this lesson can be released."
    : entry.status === "approved" ? `Approved in the content register as “${entry.title}”.`
    : entry.status === "proposed" ? `In the content register as “${entry.title}”, waiting for approval. The lesson cannot be released until it is approved.`
    : `Retired in the content register (“${entry.title}”). Choose another video.`;
  return (
    <p role="status" className={`-mt-2 text-sm ${entry?.status === "approved" ? "" : "font-semibold text-brand-dark"}`}>
      {text} <Link className="link" href={entry ? `/manage/register/${entry.id}` : `/manage/register?add=video&youtubeId=${id}`}>{entry ? "Open entry" : "Record it"}</Link>
    </p>
  );
}
