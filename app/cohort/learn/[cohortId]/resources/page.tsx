"use client";
import { useCohortApi } from "@/lib/cohort/learn";
import { day, label } from "@/lib/cohort/format";
import PageHead from "@/components/cohort/PageHead";
import { Loading } from "@/components/cohort/ui";

type Data = {
  resources: { id: string; title: string; kind: string; url: string; note: string }[];
  announcements: { id: string; title: string; body: string; urgent: boolean; publishedAt: string }[];
};

export default function Resources() {
  const { data, error } = useCohortApi<Data>("/resources");
  if (!data) return <Loading error={error} />;
  return (
    <>
      <PageHead title="Resources" />
      <div className="page grid gap-6 lg:grid-cols-[3fr_2fr]">
        <section>
          <ul className="grid gap-3 sm:grid-cols-2">
            {data.resources.map((r) => (
              <li key={r.id} className="panel grid content-start gap-1">
                <p className="kicker">{label(r.kind)}</p>
                <a href={r.url} className="text-lg text-plum hover:underline" target="_blank" rel="noopener noreferrer">{r.title}</a>
                {r.note && <p className="text-sm">{r.note}</p>}
              </li>
            ))}
            {data.resources.length === 0 && <li>Nothing shared yet.</li>}
          </ul>
        </section>
        <section className="panel">
          <h2 className="text-xl">All announcements</h2>
          <ul className="mt-3 grid gap-4">
            {data.announcements.map((n) => <li key={n.id}><p className="font-semibold text-plum">{n.urgent && "Urgent: "}{n.title}</p><p className="text-xs">{day(n.publishedAt)}</p><p className="mt-1 whitespace-pre-line">{n.body}</p></li>)}
            {data.announcements.length === 0 && <li>None yet.</li>}
          </ul>
        </section>
      </div>
    </>
  );
}
