"use client";
import { useParams } from "next/navigation";
import { useRouter } from "@/lib/cohort/nav";
import { useApi } from "@/lib/cohort/api";
import CohortForm, { type Cohort } from "@/components/cohort/CohortForm";
import PageHead from "@/components/cohort/PageHead";
import { Loading } from "@/components/cohort/ui";

export default function CohortSettings() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, error } = useApi<{ cohort: Cohort; facilitators: { id: string; name: string }[] }>(`/manage/cohorts/${id}`);
  if (!data) return <Loading error={error} />;
  return (
    <>
      <PageHead title="Cohort settings" crumbs={[{ href: "/manage", label: "Cohorts" }, { href: `/manage/${id}`, label: data.cohort.name }]} />
      <div className="page">
        <CohortForm initial={{ ...data.cohort, id }} facilitators={data.facilitators} onSaved={() => router.push(`/manage/${id}`)} />
      </div>
    </>
  );
}
