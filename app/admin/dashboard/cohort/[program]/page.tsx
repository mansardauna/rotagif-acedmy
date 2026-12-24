"use client";

import { useParams } from "next/navigation";
import CohortProgramEditor from "@/components/admin/CohortProgramEditor";

export default function AdminCohortProgramPage() {
  const params = useParams();
  return <CohortProgramEditor program={String(params?.program || "")} />;
}
