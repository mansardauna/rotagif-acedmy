"use client";
import { useState } from "react";
import { api, useApi } from "@/lib/cohort/api";
import PageHead from "@/components/cohort/PageHead";
import Icon from "@/components/cohort/Icon";
import { Loading, Notice } from "@/components/cohort/ui";

type Article = { id: string; cohortId: string | null; section: string; question: string; answer: string; order: number; published: boolean; updatedAt: string };
type Cohort = { id: string; name: string };

const SECTIONS = ["Getting started", "Sessions and attendance", "Tasks and your project", "Fees and payments", "Certificates", "Getting help"];

// The answers learners search on their Help page (PRD CM-02). Admins, programme managers and content editors write them.
export default function HelpArticles() {
  const { data, error, reload } = useApi<{ articles: Article[] }>("/content/help-articles");
  const cohorts = useApi<{ cohorts: Cohort[] }>("/manage/cohorts");
  const [editing, setEditing] = useState<Article | "new" | null>(null);
  const [say, setSay] = useState<{ text: string; bad?: boolean } | null>(null);
  if (!data) return <Loading error={error} />;

  const sections = [...new Set([...SECTIONS, ...data.articles.map((a) => a.section)])];
  const cohortName = (id: string | null) => (id ? cohorts.data?.cohorts.find((c) => c.id === id)?.name ?? "One cohort" : "Every cohort");

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = {
      section: String(f.get("section")), question: String(f.get("question")), answer: String(f.get("answer")),
      order: Number(f.get("order") || 0), published: f.get("published") === "on", cohortId: f.get("cohortId") || null,
    };
    try {
      if (editing === "new") await api("/content/help-articles", "POST", body);
      else if (editing) await api(`/content/help-articles/${editing.id}`, "PUT", body);
      setEditing(null); setSay({ text: "Saved. Learners see it straight away." }); reload();
    } catch (err) { setSay({ text: (err as Error).message, bad: true }); }
  }
  async function remove(a: Article) {
    if (!confirm(`Delete "${a.question}"?`)) return;
    try { await api(`/content/help-articles/${a.id}`, "DELETE"); reload(); } catch (err) { setSay({ text: (err as Error).message, bad: true }); }
  }

  return (
    <>
      <PageHead title="Help articles" kicker="Programme" note="The questions and answers learners can search on their Help page.">
        <button className="btn" onClick={() => setEditing("new")}>New article</button>
      </PageHead>
      <div className="page grid gap-6">
        {say && <Notice tone={say.bad ? "error" : "info"}>{say.text}</Notice>}
        {editing && (
          <form onSubmit={save} className="panel grid gap-4" key={editing === "new" ? "new" : editing.id}>
            <h2 className="text-base font-semibold">{editing === "new" ? "New article" : "Edit article"}</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="text-sm font-semibold text-plum">Section
                <input name="section" list="sections" className="field" defaultValue={editing === "new" ? SECTIONS[0] : editing.section} required />
                <datalist id="sections">{sections.map((s) => <option key={s} value={s} />)}</datalist>
              </label>
              <label className="text-sm font-semibold text-plum">Shown in
                <select name="cohortId" className="field" defaultValue={editing === "new" ? "" : editing.cohortId ?? ""}>
                  <option value="">Every cohort</option>
                  {cohorts.data?.cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label className="text-sm font-semibold text-plum">Order in section<input name="order" type="number" className="field" defaultValue={editing === "new" ? 0 : editing.order} /></label>
            </div>
            <label className="text-sm font-semibold text-plum">Question<input name="question" className="field" defaultValue={editing === "new" ? "" : editing.question} minLength={5} required /></label>
            <label className="text-sm font-semibold text-plum">Answer<textarea name="answer" className="field min-h-32" defaultValue={editing === "new" ? "" : editing.answer} minLength={5} required /></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="published" defaultChecked={editing === "new" ? true : editing.published} /> Show to learners</label>
            <div className="flex gap-2"><button className="btn">Save</button><button type="button" className="btn-quiet" onClick={() => setEditing(null)}>Cancel</button></div>
          </form>
        )}
        {sections.filter((s) => data.articles.some((a) => a.section === s)).map((s) => (
          <section key={s} className="grid gap-2">
            <h2 className="text-base font-semibold">{s}</h2>
            <div className="faq">
              {data.articles.filter((a) => a.section === s).sort((a, b) => a.order - b.order).map((a) => (
                <details key={a.id}>
                  <summary>
                    <span>{a.question}{!a.published && <span className="ml-2 text-xs font-normal text-ink/70">(hidden)</span>}<span className="ml-2 text-xs font-normal text-ink/70">· {cohortName(a.cohortId)}</span></span>
                    <Icon name="chevron" size={16} />
                  </summary>
                  <div>
                    {a.answer}
                    <p className="mt-3 flex gap-2"><button className="btn-quiet !min-h-8 !py-1 text-sm" onClick={() => setEditing(a)}>Edit</button><button className="btn-quiet !min-h-8 !py-1 text-sm" onClick={() => remove(a)}>Delete</button></p>
                  </div>
                </details>
              ))}
            </div>
          </section>
        ))}
        {data.articles.length === 0 && <p>No articles yet.</p>}
      </div>
    </>
  );
}
