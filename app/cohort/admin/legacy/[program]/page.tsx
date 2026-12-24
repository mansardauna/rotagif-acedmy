"use client";
import { useParams } from "next/navigation";
import PageHead from "@/components/cohort/PageHead";
import LegacyGate from "@/components/cohort/LegacyGate";
import CohortProgramEditor from "@/components/admin/CohortProgramEditor";
import { COHORT_PROGRAMS } from "@/lib/services/cohort.service";
import { to } from "@/lib/cohort/paths";

export default function LegacyProgram() {
  const { program } = useParams<{ program: string }>();
  const title = COHORT_PROGRAMS.find((p) => p.slug === program)?.title ?? "Programme";
  return (
    <>
      <PageHead title={title} crumbs={[{ href: "/admin/legacy", label: "Earlier cohort portals" }]} />
      <div className="page legacy-cms"><LegacyGate><CohortProgramEditor program={program} backHref={to("/admin/legacy")} compact /></LegacyGate></div>
    </>
  );
}
