"use client";
import { useState } from "react";
import Link from "@/components/cohort/Link";
import { api } from "@/lib/cohort/api";
import { useCohortApi } from "@/lib/cohort/learn";
import { when } from "@/lib/cohort/format";
import { Loading, Notice } from "@/components/cohort/ui";

type Post = { id: string; author: string; staff: boolean; text: string; at: string; mine: boolean; status: string; replies: Post[] };

// The moderated cohort community (PRD CM-01): questions and answers inside the cohort only.
// There are no private messages. Posts by learners under 18 wait for staff before others see them.
export default function Community() {
  const { cohortId, data, error, reload } = useCohortApi<{ posts: Post[] }>("/community");
  const [say, setSay] = useState<{ text: string; bad?: boolean } | null>(null);
  if (!data) return <Loading error={error} />;
  const base = `/learn/${cohortId}/community`;

  async function post(e: React.FormEvent<HTMLFormElement>, parentId?: string) {
    e.preventDefault();
    const form = e.currentTarget;
    const text = String(new FormData(form).get("text") ?? "");
    try {
      const r = await api<{ post: Post }>(base, "POST", { text, ...(parentId && { parentId }) });
      form.reset();
      setSay({ text: r.post.status === "pending" ? "Sent. A member of staff checks it before others can see it." : "Posted." });
      reload();
    } catch (err) { setSay({ text: (err as Error).message, bad: true }); }
  }
  async function report(id: string) {
    const reason = prompt("What is wrong with this post?");
    if (!reason) return;
    try { await api(`${base}/${id}/report`, "POST", { reason }); setSay({ text: "Thank you. Staff will look at it." }); }
    catch (err) { setSay({ text: (err as Error).message, bad: true }); }
  }

  const Item = ({ p }: { p: Post }) => (
    <div>
      <p className="flex flex-wrap items-center gap-2 text-xs">
        <b className="text-[13px] font-semibold text-plum">{p.author}</b>
        {p.staff && <span className="rounded bg-pale px-1.5 py-px text-[11px] font-medium text-brand-dark">ROTAGI team</span>}
        <span className="text-ink/70">{when(p.at)}</span>
        {p.status === "pending" && <span className="text-brand-dark">Waiting for a staff check</span>}
      </p>
      <p className="mt-1 whitespace-pre-line">{p.text}</p>
      {!p.mine && <button className="mt-1 text-xs text-ink/70 hover:text-brand-dark hover:underline" onClick={() => report(p.id)}>Report</button>}
    </div>
  );

  return (
    <div className="page grid max-w-[46rem]! gap-6">
      <header>
        <p className="kicker">Community</p>
        <h1 className="title mt-2">Learning community</h1>
        <p className="mt-1.5 text-sm">Questions and tips for everyone in your cohort. Staff read every post. Be kind, and never share your phone number, address or school. There are no private messages here. If someone makes you uncomfortable, <Link href="/concern" className="link">report a concern</Link>.</p>
      </header>
      {say && <Notice tone={say.bad ? "error" : "info"}>{say.text}</Notice>}
      <h2 className="text-xl">Cohort discussion</h2>
      <form onSubmit={(e) => post(e)} className="panel grid gap-3">
        <label className="text-sm font-semibold text-plum">Start a question or share a tip<textarea name="text" className="field min-h-24" minLength={1} maxLength={2000} required /></label>
        <button className="btn justify-self-start">Post</button>
      </form>
      {data.posts.length === 0 && <p className="text-sm">Nobody has posted yet. Be the first.</p>}
      {data.posts.map((p) => (
        <article key={p.id} className="panel grid gap-4">
          <Item p={p} />
          {p.replies.length > 0 && <ul className="grid gap-4 border-l-2 border-pale pl-4">{p.replies.map((r) => <li key={r.id}><Item p={r} /></li>)}</ul>}
          <form onSubmit={(e) => post(e, p.id)} className="flex gap-2">
            <input name="text" className="field mt-0!" placeholder="Reply" aria-label="Reply" maxLength={2000} required />
            <button className="btn-quiet">Reply</button>
          </form>
        </article>
      ))}
    </div>
  );
}
