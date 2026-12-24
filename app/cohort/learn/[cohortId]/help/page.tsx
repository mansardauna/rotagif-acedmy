"use client";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { api } from "@/lib/cohort/api";
import HelpDesk from "@/components/cohort/HelpDesk";
import PageHead from "@/components/cohort/PageHead";

export default function Help() {
  const { cohortId } = useParams<{ cohortId: string }>();
  // Seeing this page is the "know where to get help" step of getting ready.
  useEffect(() => { api(`/learn/${cohortId}/ready/help`, "POST", {}).catch(() => {}); }, [cohortId]);
  return (
    <>
      <PageHead title="Help" note="Ask the programme team anything about the cohort, your account or your work." />
      <HelpDesk cohortId={cohortId} />
    </>
  );
}
