"use client";
import { useRouter } from "@/lib/cohort/nav";
import { useApi } from "@/lib/cohort/api";
import CohortForm, { BLANK } from "@/components/cohort/CohortForm";
import PageHead from "@/components/cohort/PageHead";

export default function NewCohort() {
  const router = useRouter();
  const { data } = useApi<{ facilitators: { id: string; name: string }[] }>("/manage/facilitators");
  return (
    <>
      <PageHead title="New cohort" crumbs={[{ href: "/manage", label: "Cohorts" }]} note="It stays hidden as a draft until you open it for applications." />
      <div className="page">
        <CohortForm initial={BLANK} facilitators={data?.facilitators ?? []} onSaved={(id) => router.push(`/manage/${id}`)} />
      </div>
    </>
  );
}
