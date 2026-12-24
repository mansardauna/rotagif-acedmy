"use client";
import Link from "@/components/cohort/Link";
import { useParams, useSearchParams } from "next/navigation";
import { useRouter } from "@/lib/cohort/nav";
import { useApi } from "@/lib/cohort/api";
import { day } from "@/lib/cohort/format";
import { useCan } from "@/lib/cohort/staff";
import PageHead from "@/components/cohort/PageHead";
import { Loading, Pill } from "@/components/cohort/ui";
import { Applications, Certificates, Content, Learners, Projects, Sessions, Tasks } from "@/components/cohort/CohortTabs";

type Data = { cohort: { name: string; programme: string; status: string; startsOn: string; endsOn: string; capacity: number; slug: string }; placesTaken: number };

export default function CohortWorkspace() {
  const { id } = useParams<{ id: string }>();
  const can = useCan();
  const router = useRouter();
  const search = useSearchParams();
  const { data, error } = useApi<Data>(`/manage/cohorts/${id}`);
  const tabs = [
    can.manage && ["applications", "Applications"],
    can.teach && ["sessions", "Sessions and attendance"],
    can.teach && ["learners", "Learners"],
    can.teach && ["tasks", "Tasks"],
    can.teach && ["projects", "Projects"],
    can.edit && ["content", "Resources and announcements"],
    can.manage && ["certificates", "Certificates"],
  ].filter(Boolean) as [string, string][];
  const tab = search.get("tab") ?? tabs[0]?.[0];
  if (!data) return <Loading error={error} />;
  const c = data.cohort;
  return (
    <>
      <PageHead title={c.name} crumbs={[{ href: "/manage", label: "Cohorts" }]} note={<>{c.programme} · {day(c.startsOn)} to {day(c.endsOn)} · {data.placesTaken} of {c.capacity} places held · <Pill state={c.status === "open" ? "offered" : "pending"}>{c.status}</Pill></>}>
        {can.manage && <Link href={`/manage/${id}/settings`} className="btn-quiet">Settings</Link>}
        {c.status === "open" && <Link href={`/cohorts/${c.slug}`} className="btn-quiet">Public page</Link>}
      </PageHead>
      <nav aria-label="Cohort sections" className="border-b border-plum/10 bg-white">
        <div className="page flex gap-1 overflow-x-auto py-0">
          {tabs.map(([key, text]) => (
            <button key={key} onClick={() => router.replace(`/manage/${id}?tab=${key}`)} aria-current={tab === key ? "page" : undefined}
              className="whitespace-nowrap border-b-[3px] border-transparent px-3 py-3 font-semibold text-plum hover:border-pale aria-[current=page]:border-brand">{text}</button>
          ))}
        </div>
      </nav>
      <div className="page">
        {tabs.length === 0 && <p>Your role does not use the cohort tools. Reports and your Today list are in the menu.</p>}
        {tab === "applications" && <Applications id={id} />}
        {tab === "sessions" && <Sessions id={id} />}
        {tab === "learners" && <Learners id={id} />}
        {tab === "tasks" && <Tasks id={id} />}
        {tab === "projects" && <Projects id={id} />}
        {tab === "content" && <Content id={id} />}
        {tab === "certificates" && <Certificates id={id} />}
      </div>
    </>
  );
}
