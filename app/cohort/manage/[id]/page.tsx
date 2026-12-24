"use client";
import Link from "@/components/cohort/Link";
import { useParams, useSearchParams } from "next/navigation";
import { useRouter } from "@/lib/cohort/nav";
import { useState } from "react";
import { useAction, useApi } from "@/lib/cohort/api";
import { day } from "@/lib/cohort/format";
import { useCan } from "@/lib/cohort/staff";
import PageHead from "@/components/cohort/PageHead";
import { Field, Loading, Notice, Pill } from "@/components/cohort/ui";
import { Applications, Certificates, Community, Content, Learners, Projects, Sessions, Tasks } from "@/components/cohort/CohortTabs";

type Data = { cohort: { name: string; programme: string; status: string; startsOn: string; endsOn: string; capacity: number; slug: string; communityEnabled?: boolean }; placesTaken: number };

export default function CohortWorkspace() {
  const { id } = useParams<{ id: string }>();
  const can = useCan();
  const router = useRouter();
  const search = useSearchParams();
  const { data, error } = useApi<Data>(`/manage/cohorts/${id}`);
  const [copying, setCopying] = useState(false);
  const copy = useAction();
  const tabs = [
    can.manage && ["applications", "Applications"],
    can.teach && ["sessions", "Sessions and attendance"],
    can.teach && ["learners", "Learners"],
    can.teach && ["tasks", "Tasks"],
    can.teach && ["projects", "Projects"],
    can.edit && ["content", "Resources and announcements"],
    can.manage && ["certificates", "Certificates"],
    can.teach && data?.cohort.communityEnabled && ["community", "Community"],
  ].filter(Boolean) as [string, string][];
  const tab = search.get("tab") ?? tabs[0]?.[0];
  if (!data) return <Loading error={error} />;
  const c = data.cohort;
  return (
    <>
      <PageHead title={c.name} crumbs={[{ href: "/manage", label: "Cohorts" }]} note={<>{c.programme} · {day(c.startsOn)} to {day(c.endsOn)} · {data.placesTaken} of {c.capacity} places held · <Pill state={c.status === "open" ? "offered" : "pending"}>{c.status}</Pill></>}>
        {can.manage && <Link href={`/manage/${id}/settings`} className="btn-quiet">Settings</Link>}
        {can.manage && <button className="btn-quiet" onClick={() => setCopying(!copying)}>Copy as a new cohort</button>}
        {c.status === "open" && <Link href={`/cohorts/${c.slug}`} className="btn-quiet">Public page</Link>}
      </PageHead>
      {copying && (
        // Reuse this cohort as a template (PRD AD-02): settings, sessions, tasks and resources, moved to the new dates.
        <form className="page !pb-0" onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const r = await copy.run<{ id: string }>(`/manage/cohorts/${id}/copy`, "POST", { name: f.get("name"), slug: f.get("slug"), startsOn: f.get("startsOn") });
          if (r) router.push(`/manage/${r.id}/settings`);
        }}>
          <div className="panel grid gap-4 sm:grid-cols-3">
            <p className="text-sm sm:col-span-3">Makes a draft cohort with the same settings, sessions, tasks and resources, moved to the new start date. No applicants, learners or announcements are copied. Tasks start hidden.</p>
            <Field label="Name" name="name" defaultValue={`${c.name} (copy)`} required />
            <Field label="Web address" name="slug" defaultValue={`${c.slug}-2`} pattern="[a-z0-9-]{3,60}" required />
            <Field label="Starts on" name="startsOn" type="date" required />
            {copy.problem && <div className="sm:col-span-3"><Notice tone="error">{copy.problem}</Notice></div>}
            <div className="flex gap-2"><button className="btn" disabled={copy.busy}>Make the copy</button><button type="button" className="btn-quiet" onClick={() => setCopying(false)}>Cancel</button></div>
          </div>
        </form>
      )}
      <nav aria-label="Cohort sections" className="page !pb-0 !pt-5">
        <div className="flex gap-1 overflow-x-auto border-b border-line">
          {tabs.map(([key, text]) => (
            <button key={key} onClick={() => router.replace(`/manage/${id}?tab=${key}`)} aria-current={tab === key ? "page" : undefined}
              className="-mb-px whitespace-nowrap border-b-2 border-transparent px-3 py-2.5 text-[13.5px] font-semibold text-ink hover:text-plum aria-[current=page]:border-brand aria-[current=page]:text-brand-dark">{text}</button>
          ))}
        </div>
      </nav>
      <div className="page !pt-6">
        {tabs.length === 0 && <p>Your role does not use the cohort tools. Reports and your Today list are in the menu.</p>}
        {tab === "applications" && <Applications id={id} />}
        {tab === "sessions" && <Sessions id={id} />}
        {tab === "learners" && <Learners id={id} />}
        {tab === "tasks" && <Tasks id={id} />}
        {tab === "projects" && <Projects id={id} />}
        {tab === "content" && <Content id={id} />}
        {tab === "certificates" && <Certificates id={id} />}
        {tab === "community" && <Community id={id} />}
      </div>
    </>
  );
}
